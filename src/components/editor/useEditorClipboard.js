import { useCallback } from 'react';

const useEditorClipboard = ({
    editorRef,
    handleInput,
    createResizableGroup,
    getStandaloneTableElement,
    isMeaningfulNode,
    isResizableElement,
    isResizableGroup,
    normalizeResizableElement,
    shouldWrapNodeInResizableGroup,
}) => {
    const isSelectionInsideEditor = useCallback(() => {
        if (!editorRef.current) return false;

        const selection = window.getSelection();
        if (!selection || !selection.rangeCount) return false;

        const range = selection.getRangeAt(0);
        const commonNode = range.commonAncestorContainer.nodeType === Node.TEXT_NODE
            ? range.commonAncestorContainer.parentNode
            : range.commonAncestorContainer;

        return editorRef.current.contains(commonNode);
    }, [editorRef]);

    const getSelectionClipboardPayload = useCallback(() => {
        const selection = window.getSelection();
        if (!selection || !selection.rangeCount || selection.isCollapsed || !isSelectionInsideEditor()) {
            return null;
        }

        const range = selection.getRangeAt(0).cloneRange();
        const wrapper = document.createElement('div');
        wrapper.appendChild(range.cloneContents());

        return {
            html: wrapper.innerHTML,
            text: selection.toString(),
            range,
        };
    }, [isSelectionInsideEditor]);

    const sanitizeInlineStyle = useCallback((styleText = '') => {
        const allowedProps = new Set([
            'color', 'background', 'background-color', 'font-size', 'font-style', 'font-weight',
            'font-family', 'text-decoration', 'text-align', 'vertical-align', 'letter-spacing',
            'line-height', 'white-space', 'list-style', 'list-style-type', 'margin', 'margin-top',
            'margin-right', 'margin-bottom', 'margin-left', 'padding', 'padding-top', 'padding-right',
            'padding-bottom', 'padding-left', 'border', 'border-top', 'border-right', 'border-bottom',
            'border-left', 'border-color', 'border-style', 'border-width', 'border-collapse',
            'border-spacing', 'border-radius', 'width', 'min-width', 'max-width', 'height',
            'min-height', 'max-height'
        ]);

        return styleText
            .split(';')
            .map((rule) => rule.trim())
            .filter(Boolean)
            .map((rule) => {
                const separatorIndex = rule.indexOf(':');
                if (separatorIndex === -1) return null;

                const prop = rule.slice(0, separatorIndex).trim().toLowerCase();
                const value = rule.slice(separatorIndex + 1).trim();

                if (!allowedProps.has(prop)) return null;
                if (!value || /expression\s*\(|javascript:|vbscript:/i.test(value)) return null;

                return `${prop}: ${value}`;
            })
            .filter(Boolean)
            .join('; ');
    }, []);

    const sanitizeClipboardHtml = useCallback((html) => {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            doc.querySelectorAll('script, noscript, meta, style, link, iframe, object, embed, applet, base, form, input, button, select, textarea').forEach((node) => {
                node.remove();
            });

            const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
            const comments = [];
            while (walker.nextNode()) comments.push(walker.currentNode);
            comments.forEach((comment) => comment.remove());

            Array.from(doc.body.querySelectorAll('*')).forEach((element) => {
                Array.from(element.attributes).forEach((attr) => {
                    const attrName = attr.name.toLowerCase();
                    const attrValue = attr.value;

                    if (attrName.startsWith('on')) {
                        element.removeAttribute(attr.name);
                        return;
                    }

                    if (attrName === 'style') {
                        const safeStyle = sanitizeInlineStyle(attrValue);
                        if (safeStyle) element.setAttribute('style', safeStyle);
                        else element.removeAttribute('style');
                        return;
                    }

                    if (attrName === 'href') {
                        if (/^(javascript|vbscript|data):/i.test(attrValue)) {
                            element.removeAttribute(attr.name);
                        } else {
                            element.setAttribute('target', '_blank');
                            element.setAttribute('rel', 'noopener noreferrer');
                        }
                        return;
                    }

                    if (attrName === 'src') {
                        const isSafeImageSrc = /^(https?:|data:image\/|blob:|\/)/i.test(attrValue);
                        if (!isSafeImageSrc) {
                            element.removeAttribute(attr.name);
                        }
                    }
                });
            });

            return doc.body.innerHTML;
        } catch {
            return '';
        }
    }, [sanitizeInlineStyle]);

    const insertHtmlAtSelection = useCallback((html, rangeOverride = null) => {
        if (!editorRef.current || !html) return;

        editorRef.current.focus();

        const selection = window.getSelection();
        const range = rangeOverride
            ? rangeOverride.cloneRange()
            : selection && selection.rangeCount
                ? selection.getRangeAt(0).cloneRange()
                : document.createRange();

        if (!rangeOverride && (!selection || !selection.rangeCount)) {
            range.selectNodeContents(editorRef.current);
            range.collapse(false);
        }

        range.deleteContents();

        const template = document.createElement('template');
        template.innerHTML = html;
        const fragment = template.content.cloneNode(true);
        const topLevelNodes = Array.from(fragment.childNodes).filter(isMeaningfulNode);
        const hasStandaloneTableContent = topLevelNodes.some((node) => (
            node instanceof HTMLElement && Boolean(getStandaloneTableElement(node))
        ));

        if (topLevelNodes.length > 1 && !hasStandaloneTableContent) {
            const groupedFragment = document.createDocumentFragment();
            groupedFragment.appendChild(createResizableGroup(topLevelNodes));
            while (fragment.firstChild) fragment.removeChild(fragment.firstChild);
            fragment.appendChild(groupedFragment);
        } else if (
            topLevelNodes.length === 1 &&
            topLevelNodes[0] instanceof HTMLElement &&
            !hasStandaloneTableContent &&
            shouldWrapNodeInResizableGroup(topLevelNodes[0])
        ) {
            const groupedFragment = document.createDocumentFragment();
            groupedFragment.appendChild(createResizableGroup([topLevelNodes[0]]));
            while (fragment.firstChild) fragment.removeChild(fragment.firstChild);
            fragment.appendChild(groupedFragment);
        }

        const insertedNodes = Array.from(fragment.childNodes).filter(isMeaningfulNode);
        const lastNode = fragment.lastChild;

        range.insertNode(fragment);

        insertedNodes.forEach((node) => {
            if (!(node instanceof HTMLElement)) return;

            const normalizedRoot = normalizeResizableElement(node);
            if (normalizedRoot instanceof HTMLElement && isResizableGroup(normalizedRoot)) {
                return;
            }

            node.querySelectorAll('*').forEach((child) => {
                if (isResizableElement(child)) {
                    normalizeResizableElement(child);
                }
            });
        });

        if (selection) {
            const nextRange = document.createRange();
            if (lastNode && lastNode.parentNode) {
                nextRange.setStartAfter(lastNode);
            } else {
                nextRange.selectNodeContents(editorRef.current);
                nextRange.collapse(false);
            }
            nextRange.collapse(true);
            selection.removeAllRanges();
            selection.addRange(nextRange);
        }

        handleInput();
    }, [createResizableGroup, editorRef, getStandaloneTableElement, handleInput, isMeaningfulNode, isResizableElement, isResizableGroup, normalizeResizableElement, shouldWrapNodeInResizableGroup]);

    const handlePaste = useCallback((e) => {
        const rawHtml = e.clipboardData.getData('text/html');
        if (rawHtml && rawHtml.trim()) {
            const looksUnsafe = /<(script|iframe|object|embed|meta|style|link|base|form|input|button|select|textarea)\b|on\w+\s*=|javascript:|vbscript:/i.test(rawHtml);
            const htmlToInsert = looksUnsafe ? sanitizeClipboardHtml(rawHtml) : rawHtml;

            if (htmlToInsert && htmlToInsert.trim()) {
                e.preventDefault();
                insertHtmlAtSelection(htmlToInsert);
                return;
            }
        }

        const items = Array.from(e.clipboardData.items || []);
        const imageItems = items.filter((item) => item.type.startsWith('image/'));
        if (imageItems.length === 0) return;

        e.preventDefault();
        const selection = window.getSelection();
        const savedRange = selection && selection.rangeCount ? selection.getRangeAt(0).cloneRange() : null;

        Promise.all(imageItems.map((item) => new Promise((resolve) => {
            const file = item.getAsFile();
            if (!file) {
                resolve('');
                return;
            }

            const reader = new FileReader();
            reader.onload = (ev) => {
                resolve(`<img src="${ev.target.result}" alt="pasted image" style="max-width:100%;height:auto;border-radius:1rem;margin:1rem 0;">`);
            };
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
        }))).then((images) => {
            const imageHtml = images.filter(Boolean).join('');
            if (imageHtml) {
                insertHtmlAtSelection(imageHtml, savedRange);
            }
        });
    }, [insertHtmlAtSelection, sanitizeClipboardHtml]);

    const handleCopy = useCallback((e) => {
        const payload = getSelectionClipboardPayload();
        if (!payload || !e.clipboardData) return;

        e.preventDefault();
        e.clipboardData.setData('text/plain', payload.text);
        e.clipboardData.setData('text/html', payload.html);
    }, [getSelectionClipboardPayload]);

    const handleCut = useCallback((e) => {
        const payload = getSelectionClipboardPayload();
        if (!payload || !e.clipboardData) return;

        e.preventDefault();
        e.clipboardData.setData('text/plain', payload.text);
        e.clipboardData.setData('text/html', payload.html);

        const selection = window.getSelection();
        const range = payload.range.cloneRange();
        range.deleteContents();

        if (selection) {
            selection.removeAllRanges();
            selection.addRange(range);
        }

        handleInput();
    }, [getSelectionClipboardPayload, handleInput]);

    return {
        handlePaste,
        handleCopy,
        handleCut,
    };
};

export default useEditorClipboard;
