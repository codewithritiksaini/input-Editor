import { useCallback, useEffect, useState } from 'react';

const useEditorLayout = ({
    value,
    onChange,
    editorRef,
    editorFrameRef,
    containerRef,
    resizeOverlayRef,
    closeAllPopups,
    updateActiveStyles,
    updateStats,
}) => {
    const [showTableTools, setShowTableTools] = useState(false);
    const [selectedElement, setSelectedElement] = useState(null);
    const [selectionBox, setSelectionBox] = useState(null);
    const [activeTableCell, setActiveTableCell] = useState(null);
    const [tableCellBox, setTableCellBox] = useState(null);
    const [alignmentGuides, setAlignmentGuides] = useState([]);
    const [resizing, setResizing] = useState(false);
    const [moving, setMoving] = useState(false);

    const structuralResizableTags = new Set(['TABLE', 'IMG', 'IFRAME', 'VIDEO', 'PRE', 'BLOCKQUOTE']);
    const layoutResizableTags = new Set(['DIV', 'SECTION', 'ARTICLE', 'ASIDE']);
    const widthOnlyResizeTags = new Set(['PRE', 'BLOCKQUOTE', 'DIV', 'SECTION', 'ARTICLE', 'ASIDE']);
    const proportionalResizeTags = new Set(['IMG', 'IFRAME', 'VIDEO']);
    const RESIZABLE_GROUP_ATTR = 'data-resizable-group';
    const RESIZABLE_GROUP_CONTENT_ATTR = 'data-resizable-group-content';
    const IMAGE_CROP_FRAME_ATTR = 'data-image-crop-frame';
    const ALIGNMENT_SNAP_THRESHOLD = 10;

    const isTransparentColor = (color) => (
        !color ||
        color === 'transparent' ||
        color === 'rgba(0, 0, 0, 0)' ||
        color === 'rgba(0,0,0,0)'
    );

    const isMeaningfulNode = (node) => {
        if (!node) return false;
        if (node.nodeType === Node.ELEMENT_NODE) return true;
        if (node.nodeType === Node.TEXT_NODE) return Boolean(node.textContent?.trim());
        return false;
    };

    const isResizableGroup = useCallback((node) => (
        node instanceof HTMLElement && node.getAttribute(RESIZABLE_GROUP_ATTR) === 'true'
    ), []);

    const isImageCropFrame = useCallback((node) => (
        node instanceof HTMLElement && node.getAttribute(IMAGE_CROP_FRAME_ATTR) === 'true'
    ), []);

    const getResizableGroupContent = useCallback((node) => {
        if (!isResizableGroup(node)) return null;
        return Array.from(node.children).find((child) => child.getAttribute?.(RESIZABLE_GROUP_CONTENT_ATTR) === 'true') || null;
    }, [isResizableGroup]);

    const createResizableGroup = useCallback((nodes) => {
        const group = document.createElement('div');
        group.setAttribute(RESIZABLE_GROUP_ATTR, 'true');
        group.className = 'editor-resizable-group';
        group.style.position = 'relative';
        group.style.display = 'block';
        group.style.maxWidth = '100%';
        group.style.minWidth = '160px';
        group.style.overflow = 'hidden';

        const content = document.createElement('div');
        content.setAttribute(RESIZABLE_GROUP_CONTENT_ATTR, 'true');
        content.className = 'editor-resizable-group-content';
        content.style.display = 'flow-root';
        content.style.transformOrigin = 'top left';

        nodes.forEach((node) => {
            if (node) content.appendChild(node);
        });

        group.appendChild(content);
        return group;
    }, []);

    const getStandaloneTableElement = useCallback((node, depth = 0) => {
        if (!(node instanceof HTMLElement) || depth > 3) return null;
        if (node.tagName === 'TABLE') return node;

        const meaningfulChildren = Array.from(node.childNodes).filter(isMeaningfulNode);
        if (meaningfulChildren.length !== 1) return null;

        const onlyChild = meaningfulChildren[0];
        if (!(onlyChild instanceof HTMLElement)) return null;

        return getStandaloneTableElement(onlyChild, depth + 1);
    }, [isMeaningfulNode]);

    const shouldWrapNodeInResizableGroup = useCallback((node) => {
        if (
            !(node instanceof HTMLElement) ||
            isResizableGroup(node) ||
            isImageCropFrame(node) ||
            structuralResizableTags.has(node.tagName) ||
            Boolean(getStandaloneTableElement(node))
        ) {
            return false;
        }

        const hasComplexChildren = node.children.length > 1;
        const hasNestedRichContent = Boolean(node.querySelector('table, img, iframe, video, pre, blockquote, div, section, article, aside'));
        const inlineWidth = parseFloat(node.style.width || node.getAttribute('width') || '0');

        if (hasComplexChildren || hasNestedRichContent || inlineWidth) {
            return true;
        }

        const styles = window.getComputedStyle(node);
        return ['flex', 'grid', 'inline-flex', 'inline-grid'].includes(styles.display);
    }, [getStandaloneTableElement, isImageCropFrame, isResizableGroup]);

    const cleanupEmptyResizableGroups = useCallback((node) => {
        let current = node instanceof HTMLElement ? node : node?.parentElement || null;

        while (current && current !== editorRef.current) {
            const nextParent = current.parentElement;

            if (isResizableGroup(current)) {
                const content = getResizableGroupContent(current);
                const hasElements = Boolean(content?.children.length);
                const hasText = Boolean(content?.textContent?.trim());

                if (!hasElements && !hasText) {
                    current.remove();
                }
            }

            current = nextParent;
        }
    }, [getResizableGroupContent, isResizableGroup]);

    const ensureResizableGroup = useCallback((node) => {
        if (!(node instanceof HTMLElement)) return node;
        if (isResizableGroup(node) || !shouldWrapNodeInResizableGroup(node) || !node.parentNode) return node;

        const originalParent = node.parentNode;
        const originalNextSibling = node.nextSibling;
        const group = createResizableGroup([node]);
        originalParent.insertBefore(group, originalNextSibling);
        return group;
    }, [createResizableGroup, isResizableGroup, shouldWrapNodeInResizableGroup]);

    const syncResizableGroupScale = useCallback((group, nextWidth = null) => {
        if (!isResizableGroup(group)) return group;

        const content = getResizableGroupContent(group);
        if (!(content instanceof HTMLElement)) return group;

        const editorWidth = editorRef.current?.clientWidth || content.getBoundingClientRect().width || 1;
        const previousTransform = content.style.transform;
        const previousWidth = content.style.width;

        content.style.transform = 'none';

        const measuredBaseWidth = Math.max(
            parseFloat(group.dataset.baseWidth || '0'),
            content.scrollWidth,
            content.getBoundingClientRect().width,
            1
        );

        content.style.width = `${measuredBaseWidth}px`;

        const measuredBaseHeight = Math.max(
            parseFloat(group.dataset.baseHeight || '0'),
            content.scrollHeight,
            content.getBoundingClientRect().height,
            1
        );

        group.dataset.baseWidth = String(measuredBaseWidth);
        group.dataset.baseHeight = String(measuredBaseHeight);

        const minWidth = Math.min(160, editorWidth);
        const targetWidth = Math.max(
            minWidth,
            Math.min(nextWidth || parseFloat(group.style.width || '0') || Math.min(measuredBaseWidth, editorWidth), editorWidth)
        );
        const scale = targetWidth / measuredBaseWidth;

        group.dataset.scale = String(scale);
        group.style.width = `${targetWidth}px`;
        group.style.height = `${Math.max(60, measuredBaseHeight * scale)}px`;
        content.style.width = `${measuredBaseWidth}px`;
        content.style.transform = `scale(${scale})`;
        content.style.transformOrigin = 'top left';

        if (!previousTransform && !previousWidth && !group.style.maxWidth) {
            group.style.maxWidth = '100%';
        }

        return group;
    }, [getResizableGroupContent, isResizableGroup]);

    const syncAncestorResizableGroups = useCallback((node) => {
        let current = node instanceof HTMLElement ? node : node?.parentElement || null;

        while (current && current !== editorRef.current) {
            if (isResizableGroup(current)) {
                syncResizableGroupScale(current, current.getBoundingClientRect().width);
            }
            current = current.parentElement;
        }
    }, [isResizableGroup, syncResizableGroupScale]);

    const isResizableElement = useCallback((node) => {
        if (!(node instanceof HTMLElement) || node === editorRef.current) return false;

        if (isImageCropFrame(node)) {
            return true;
        }

        if (isResizableGroup(node)) {
            return true;
        }

        if (structuralResizableTags.has(node.tagName)) {
            return true;
        }

        if (!layoutResizableTags.has(node.tagName)) {
            return false;
        }

        const styles = window.getComputedStyle(node);
        const hasVisualShell =
            styles.borderStyle !== 'none' ||
            styles.boxShadow !== 'none' ||
            styles.backgroundImage !== 'none' ||
            !isTransparentColor(styles.backgroundColor);
        const hasLayout = ['flex', 'grid', 'inline-flex', 'inline-grid'].includes(styles.display);
        const hasExplicitWidth = Boolean(node.style.width || node.style.maxWidth || node.getAttribute('width'));
        const hasMultipleChildren = node.children.length > 1;

        return hasVisualShell || hasLayout || hasExplicitWidth || hasMultipleChildren;
    }, [isImageCropFrame, isResizableGroup]);

    const normalizeResizableElement = useCallback((element) => {
        if (!(element instanceof HTMLElement)) return;

        const standaloneTable = getStandaloneTableElement(element);
        if (standaloneTable && standaloneTable !== element) {
            return normalizeResizableElement(standaloneTable);
        }

        if (isImageCropFrame(element)) {
            element.style.boxSizing = 'border-box';
            element.style.maxWidth = '100%';
            if (!element.style.minWidth) element.style.minWidth = '120px';
            if (!element.style.minHeight) element.style.minHeight = '120px';
            return element;
        }

        const groupedElement = ensureResizableGroup(element);
        if (isResizableGroup(groupedElement)) {
            return syncResizableGroupScale(groupedElement);
        }

        const editorWidth = editorRef.current?.clientWidth || groupedElement.offsetWidth || 0;
        const tag = groupedElement.tagName;

        groupedElement.style.boxSizing = 'border-box';
        if (!groupedElement.style.maxWidth) {
            groupedElement.style.maxWidth = '100%';
        }

        if (tag === 'TABLE') {
            groupedElement.style.display = 'table';
            groupedElement.style.tableLayout = groupedElement.style.tableLayout || 'auto';
            groupedElement.style.overflowX = '';
        }

        if ((groupedElement.offsetWidth > editorWidth || structuralResizableTags.has(tag)) && !groupedElement.style.width && groupedElement.offsetWidth) {
            groupedElement.style.width = `${Math.min(groupedElement.offsetWidth, editorWidth)}px`;
        }

        if (tag === 'IMG') {
            groupedElement.style.height = 'auto';
        }

        if (layoutResizableTags.has(tag) || tag === 'PRE' || tag === 'BLOCKQUOTE') {
            if (!groupedElement.style.minWidth) {
                groupedElement.style.minWidth = '160px';
            }
            if (groupedElement.scrollWidth > editorWidth && !groupedElement.style.width) {
                groupedElement.style.width = `${editorWidth}px`;
            }
        }
        return groupedElement;
    }, [ensureResizableGroup, getStandaloneTableElement, isImageCropFrame, isResizableGroup, syncResizableGroupScale]);

    const findResizableElement = useCallback((target) => {
        let node = target?.nodeType === Node.TEXT_NODE ? target.parentElement : target;

        while (node && node !== editorRef.current) {
            if (!(node instanceof HTMLElement)) {
                node = node.parentElement;
                continue;
            }

            const standaloneTable = getStandaloneTableElement(node);
            if (standaloneTable) {
                return standaloneTable;
            }

            if (isImageCropFrame(node)) {
                return node;
            }

            if (['TD', 'TH', 'TR', 'TBODY', 'THEAD', 'TFOOT', 'CAPTION'].includes(node.tagName)) {
                return node.closest('table');
            }

            if (!isResizableGroup(node) && isResizableElement(node)) {
                return node;
            }

            if (isResizableGroup(node)) {
                return node;
            }

            node = node.parentElement;
        }

        return null;
    }, [getStandaloneTableElement, isImageCropFrame, isResizableElement, isResizableGroup]);

    const getMovableBoundaryParent = useCallback((node) => {
        if (!(node instanceof HTMLElement)) return editorRef.current;

        let current = node;
        while (current && current !== editorRef.current) {
            if (current.getAttribute?.(RESIZABLE_GROUP_CONTENT_ATTR) === 'true') {
                return current;
            }
            current = current.parentElement;
        }

        return editorRef.current;
    }, []);

    const findMovableElement = useCallback((target) => {
        let node = target?.nodeType === Node.TEXT_NODE ? target.parentElement : target;
        if (!(node instanceof HTMLElement)) return null;

        const boundaryParent = getMovableBoundaryParent(node);
        if (!(boundaryParent instanceof HTMLElement)) return null;

        while (node && node !== boundaryParent) {
            if (!(node instanceof HTMLElement)) {
                node = node.parentElement;
                continue;
            }

            if (['BR'].includes(node.tagName)) {
                node = node.parentElement;
                continue;
            }

            if (node.parentElement === boundaryParent) {
                return node;
            }

            node = node.parentElement;
        }

        return null;
    }, [getMovableBoundaryParent]);

    const syncSelectedElementBox = useCallback((element = selectedElement) => {
        if (!(element instanceof HTMLElement) || !editorFrameRef.current) {
            setSelectionBox(null);
            return;
        }

        const frameRect = editorFrameRef.current.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();

        if (!elementRect.width || !elementRect.height) {
            setSelectionBox(null);
            return;
        }

        setSelectionBox({
            left: elementRect.left - frameRect.left,
            top: elementRect.top - frameRect.top,
            width: elementRect.width,
            height: elementRect.height,
        });
    }, [selectedElement]);

    const getTableCellFromTarget = useCallback((target = null) => {
        let node = target?.nodeType === Node.TEXT_NODE ? target.parentElement : target;

        if (!node) {
            const selection = window.getSelection();
            if (!selection?.rangeCount) return null;
            node = selection.getRangeAt(0).startContainer;
            node = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
        }

        while (node && node !== editorRef.current) {
            if (node instanceof HTMLTableCellElement) {
                return node;
            }
            node = node.parentElement;
        }

        return null;
    }, []);

    const syncActiveTableCellBox = useCallback((cell = activeTableCell) => {
        if (!(cell instanceof HTMLTableCellElement) || !editorFrameRef.current || !editorRef.current?.contains(cell)) {
            setTableCellBox(null);
            return;
        }

        const frameRect = editorFrameRef.current.getBoundingClientRect();
        const cellRect = cell.getBoundingClientRect();

        if (!cellRect.width || !cellRect.height) {
            setTableCellBox(null);
            return;
        }

        setTableCellBox({
            left: cellRect.left - frameRect.left,
            top: cellRect.top - frameRect.top,
            width: cellRect.width,
            height: cellRect.height,
        });
    }, [activeTableCell]);

    const clearAlignmentGuides = useCallback(() => {
        setAlignmentGuides([]);
    }, []);

    const getFrameRelativeMetrics = useCallback((element) => {
        if (!(element instanceof HTMLElement) || !editorFrameRef.current) return null;

        const frameRect = editorFrameRef.current.getBoundingClientRect();
        const rect = element.getBoundingClientRect();

        if (!rect.width || !rect.height) return null;

        const left = rect.left - frameRect.left;
        const top = rect.top - frameRect.top;
        const width = rect.width;
        const height = rect.height;

        return {
            left,
            top,
            width,
            height,
            right: left + width,
            bottom: top + height,
            centerX: left + (width / 2),
            centerY: top + (height / 2),
        };
    }, []);

    const getAlignmentCandidates = useCallback((targetElement) => {
        if (!editorRef.current || !editorFrameRef.current) {
            return { vertical: [], horizontal: [] };
        }

        const frameRect = editorFrameRef.current.getBoundingClientRect();
        const vertical = [
            { position: 0, label: 'Left' },
            { position: frameRect.width / 2, label: 'Center' },
            { position: frameRect.width, label: 'Right' },
        ];
        const horizontal = [
            { position: 0, label: 'Top' },
            { position: frameRect.height / 2, label: 'Middle' },
            { position: frameRect.height, label: 'Bottom' },
        ];

        const selector = 'table, img, iframe, video, pre, blockquote, div, section, article, aside, p, ul, ol, h1, h2, h3, h4, h5, h6';
        const elements = Array.from(editorRef.current.querySelectorAll(selector));

        elements.forEach((element) => {
            if (!(element instanceof HTMLElement) || element === targetElement) return;
            if (targetElement instanceof HTMLElement && (targetElement.contains(element) || element.contains(targetElement))) return;

            const metrics = getFrameRelativeMetrics(element);
            if (!metrics || metrics.width < 24 || metrics.height < 12) return;

            vertical.push({ position: metrics.left, label: 'Align' });
            vertical.push({ position: metrics.centerX, label: 'Center' });
            vertical.push({ position: metrics.right, label: 'Align' });

            horizontal.push({ position: metrics.top, label: 'Align' });
            horizontal.push({ position: metrics.centerY, label: 'Middle' });
            horizontal.push({ position: metrics.bottom, label: 'Align' });
        });

        return { vertical, horizontal };
    }, [getFrameRelativeMetrics]);

    const getClosestGuide = useCallback((position, guides) => {
        let closest = null;

        guides.forEach((guide) => {
            const diff = Math.abs(position - guide.position);
            if (diff > ALIGNMENT_SNAP_THRESHOLD) return;

            if (!closest || diff < closest.diff) {
                closest = { ...guide, diff };
            }
        });

        return closest;
    }, [ALIGNMENT_SNAP_THRESHOLD]);

    const dedupeGuides = useCallback((guides) => {
        const seen = new Set();

        return guides.filter((guide) => {
            const key = `${guide.orientation}:${Math.round(guide.position)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }, []);

    const getAlignmentSuggestions = useCallback((targetElement, draftRect, options = {}) => {
        const {
            allowWidth = false,
            allowHeight = false,
            minWidth = 0,
            maxWidth = Number.POSITIVE_INFINITY,
            minHeight = 0,
        } = options;

        const { vertical, horizontal } = getAlignmentCandidates(targetElement);
        const guides = [];
        let snappedWidth = null;
        let snappedHeight = null;

        const leftGuide = getClosestGuide(draftRect.left, vertical);
        if (leftGuide) {
            guides.push({ orientation: 'vertical', position: leftGuide.position, label: leftGuide.label });
        }

        const topGuide = getClosestGuide(draftRect.top, horizontal);
        if (topGuide) {
            guides.push({ orientation: 'horizontal', position: topGuide.position, label: topGuide.label });
        }

        if (allowWidth) {
            const widthCandidates = [];
            const rightGuide = getClosestGuide(draftRect.right, vertical);
            const centerGuide = getClosestGuide(draftRect.centerX, vertical);

            if (rightGuide) {
                widthCandidates.push({
                    diff: rightGuide.diff,
                    width: rightGuide.position - draftRect.left,
                    guide: { orientation: 'vertical', position: rightGuide.position, label: rightGuide.label },
                });
            }

            if (centerGuide) {
                widthCandidates.push({
                    diff: centerGuide.diff,
                    width: (centerGuide.position - draftRect.left) * 2,
                    guide: { orientation: 'vertical', position: centerGuide.position, label: centerGuide.label },
                });
            }

            const bestWidthGuide = widthCandidates
                .filter((candidate) => candidate.width >= minWidth && candidate.width <= maxWidth)
                .sort((a, b) => a.diff - b.diff)[0];

            if (bestWidthGuide) {
                snappedWidth = bestWidthGuide.width;
                guides.push(bestWidthGuide.guide);
            }
        } else {
            const centerGuide = getClosestGuide(draftRect.centerX, vertical);
            const rightGuide = getClosestGuide(draftRect.right, vertical);

            if (centerGuide) guides.push({ orientation: 'vertical', position: centerGuide.position, label: centerGuide.label });
            if (rightGuide) guides.push({ orientation: 'vertical', position: rightGuide.position, label: rightGuide.label });
        }

        if (allowHeight) {
            const heightCandidates = [];
            const bottomGuide = getClosestGuide(draftRect.bottom, horizontal);
            const middleGuide = getClosestGuide(draftRect.centerY, horizontal);

            if (bottomGuide) {
                heightCandidates.push({
                    diff: bottomGuide.diff,
                    height: bottomGuide.position - draftRect.top,
                    guide: { orientation: 'horizontal', position: bottomGuide.position, label: bottomGuide.label },
                });
            }

            if (middleGuide) {
                heightCandidates.push({
                    diff: middleGuide.diff,
                    height: (middleGuide.position - draftRect.top) * 2,
                    guide: { orientation: 'horizontal', position: middleGuide.position, label: middleGuide.label },
                });
            }

            const bestHeightGuide = heightCandidates
                .filter((candidate) => candidate.height >= minHeight)
                .sort((a, b) => a.diff - b.diff)[0];

            if (bestHeightGuide) {
                snappedHeight = bestHeightGuide.height;
                guides.push(bestHeightGuide.guide);
            }
        } else {
            const middleGuide = getClosestGuide(draftRect.centerY, horizontal);
            const bottomGuide = getClosestGuide(draftRect.bottom, horizontal);

            if (middleGuide) guides.push({ orientation: 'horizontal', position: middleGuide.position, label: middleGuide.label });
            if (bottomGuide) guides.push({ orientation: 'horizontal', position: bottomGuide.position, label: bottomGuide.label });
        }

        return {
            guides: dedupeGuides(guides),
            snappedWidth,
            snappedHeight,
        };
    }, [dedupeGuides, getAlignmentCandidates, getClosestGuide]);

    // Selection/Resizer logic & Click-Outside popups
    useEffect(() => {
        const handleDocClick = (e) => {
            if (editorRef.current?.contains(e.target)) {
                const clickedCell = getTableCellFromTarget(e.target);
                setActiveTableCell(clickedCell);
                clearAlignmentGuides();
                const nextSelectedElement = findResizableElement(e.target);
                if (nextSelectedElement) {
                    setSelectedElement(nextSelectedElement);
                } else {
                    const nextMovableElement = findMovableElement(e.target);
                    if (nextMovableElement) {
                        setSelectedElement(nextMovableElement);
                    } else if (selectedElement && !resizeOverlayRef.current?.contains(e.target)) {
                        setSelectedElement(null);
                    }
                }
            } else {
                setActiveTableCell(null);
            }

            if (!editorRef.current?.contains(e.target) && selectedElement && !resizeOverlayRef.current?.contains(e.target)) {
                setSelectedElement(null);
            }

            if (containerRef.current && !containerRef.current.contains(e.target)) {
                closeAllPopups();
            }
        };

        const handleWindowResize = () => {
            setSelectedElement(null);
            setActiveTableCell(null);
            clearAlignmentGuides();
            closeAllPopups();
        };

        document.addEventListener('mousedown', handleDocClick);
        window.addEventListener('resize', handleWindowResize);
        return () => {
            document.removeEventListener('mousedown', handleDocClick);
            window.removeEventListener('resize', handleWindowResize);
        };
    }, [clearAlignmentGuides, closeAllPopups, findMovableElement, findResizableElement, getTableCellFromTarget, selectedElement]);

    useEffect(() => {
        if (!(selectedElement instanceof HTMLElement) || !editorRef.current?.contains(selectedElement)) {
            setSelectionBox(null);
            clearAlignmentGuides();
            return;
        }

        const syncOverlay = () => syncSelectedElementBox(selectedElement);
        syncOverlay();

        const editorNode = editorRef.current;
        const resizeObserver = new ResizeObserver(syncOverlay);

        resizeObserver.observe(selectedElement);
        if (editorNode) resizeObserver.observe(editorNode);
        if (editorFrameRef.current) resizeObserver.observe(editorFrameRef.current);

        editorNode?.addEventListener('scroll', syncOverlay, { passive: true });
        window.addEventListener('resize', syncOverlay);

        return () => {
            editorNode?.removeEventListener('scroll', syncOverlay);
            window.removeEventListener('resize', syncOverlay);
            resizeObserver.disconnect();
        };
    }, [clearAlignmentGuides, selectedElement, syncSelectedElementBox]);

    useEffect(() => {
        if (!(activeTableCell instanceof HTMLTableCellElement) || !editorRef.current?.contains(activeTableCell)) {
            setTableCellBox(null);
            return;
        }

        const syncOverlay = () => syncActiveTableCellBox(activeTableCell);
        syncOverlay();

        const editorNode = editorRef.current;
        const resizeObserver = new ResizeObserver(syncOverlay);

        resizeObserver.observe(activeTableCell);
        if (activeTableCell.parentElement) resizeObserver.observe(activeTableCell.parentElement);
        if (activeTableCell.closest('table')) resizeObserver.observe(activeTableCell.closest('table'));
        if (editorNode) resizeObserver.observe(editorNode);
        if (editorFrameRef.current) resizeObserver.observe(editorFrameRef.current);

        editorNode?.addEventListener('scroll', syncOverlay, { passive: true });
        window.addEventListener('resize', syncOverlay);

        return () => {
            editorNode?.removeEventListener('scroll', syncOverlay);
            window.removeEventListener('resize', syncOverlay);
            resizeObserver.disconnect();
        };
    }, [activeTableCell, syncActiveTableCellBox]);

    // Sync editor content
    const handleInput = useCallback(() => {
        if (editorRef.current) {
            const currentHtml = editorRef.current.innerHTML;
            if (onChange && currentHtml !== value) {
                onChange(currentHtml);
            }
            updateActiveStyles();
            updateStats();
            detectTable();
        }
    }, [onChange, value]);

    const deleteSelectedElement = useCallback(() => {
        if (!(selectedElement instanceof HTMLElement)) return;

        const parentNode = selectedElement.parentElement;
        selectedElement.remove();
        cleanupEmptyResizableGroups(parentNode);
        syncAncestorResizableGroups(parentNode);
        setSelectedElement(null);
        setSelectionBox(null);
        handleInput();
    }, [cleanupEmptyResizableGroups, handleInput, selectedElement, syncAncestorResizableGroups]);

    const cropSelectedImage = useCallback(() => {
        if (!(selectedElement instanceof HTMLImageElement)) return;

        const frame = document.createElement('div');
        frame.setAttribute(IMAGE_CROP_FRAME_ATTR, 'true');
        frame.className = 'editor-image-crop-frame';
        frame.style.position = 'relative';
        frame.style.display = 'block';
        frame.style.overflow = 'hidden';
        frame.style.width = `${selectedElement.getBoundingClientRect().width}px`;
        frame.style.height = `${selectedElement.getBoundingClientRect().height}px`;
        frame.style.maxWidth = '100%';
        frame.style.minWidth = '120px';
        frame.style.minHeight = '120px';
        frame.style.borderRadius = selectedElement.style.borderRadius || '1rem';

        selectedElement.parentNode?.insertBefore(frame, selectedElement);
        frame.appendChild(selectedElement);

        selectedElement.style.width = '100%';
        selectedElement.style.height = '100%';
        selectedElement.style.maxWidth = 'none';
        selectedElement.style.objectFit = 'cover';
        selectedElement.style.objectPosition = 'center center';
        selectedElement.style.margin = '0';
        selectedElement.style.borderRadius = '0';

        syncAncestorResizableGroups(frame);
        setSelectedElement(frame);
        handleInput();
    }, [handleInput, selectedElement, syncAncestorResizableGroups]);

    const detectTable = useCallback(() => {
        const activeCell = getTableCellFromTarget();
        if (activeCell) {
            setActiveTableCell(activeCell);
            setShowTableTools(true);
            return;
        }

        const selection = window.getSelection();
        if (!selection?.rangeCount) {
            setShowTableTools(false);
            setActiveTableCell(null);
            return;
        }

        let node = selection.getRangeAt(0).startContainer;
        while (node && node !== editorRef.current) {
            if (node.nodeName === 'TABLE') {
                setShowTableTools(true);
                return;
            }
            node = node.parentNode;
        }
        setShowTableTools(false);
        setActiveTableCell(null);
    }, [getTableCellFromTarget]);

    // --- Resizing Logic ---
    const startResize = (e, direction) => {
        if (!(selectedElement instanceof HTMLElement)) return;

        e.preventDefault();
        e.stopPropagation();
        setResizing(true);

        const targetElement = normalizeResizableElement(selectedElement) || selectedElement;
        if (targetElement !== selectedElement) {
            setSelectedElement(targetElement);
        }

        const startX = e.clientX;
        const startY = e.clientY;
        const startMetrics = getFrameRelativeMetrics(targetElement);
        const startWidth = targetElement.getBoundingClientRect().width;
        const startHeight = targetElement.getBoundingClientRect().height;
        const editorWidth = editorRef.current?.clientWidth || startWidth;
        const tag = targetElement.tagName;
        const maxResizableWidth = tag === 'TABLE' ? Math.max(editorWidth * 3, startWidth * 2, 640) : editorWidth;
        const tableMinWidth = Math.min(Math.max(startWidth * 0.45, 220), editorWidth || Number.POSITIVE_INFINITY);
        const minWidth = tag === 'TABLE' ? tableMinWidth : Math.min(160, editorWidth);
        const minHeight = tag === 'TABLE' ? Math.max(120, startHeight * 0.6) : 80;
        const isGroupedResize = isResizableGroup(targetElement);
        const isCropFrameElement = isImageCropFrame(targetElement);
        const keepAspectRatio = !isCropFrameElement && proportionalResizeTags.has(tag);
        const widthOnlyResize = !isCropFrameElement && widthOnlyResizeTags.has(tag);
        const aspectRatio = startWidth / Math.max(startHeight, 1);
        const baseWidth = parseFloat(targetElement.dataset.baseWidth || '0') || startWidth;
        const baseHeight = parseFloat(targetElement.dataset.baseHeight || '0') || startHeight;

        const onMouseMove = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            let nextWidth = startWidth;
            let nextHeight = startHeight;

            if (direction.includes('e')) nextWidth = startWidth + deltaX;
            if (direction.includes('w')) nextWidth = startWidth - deltaX;
            if (direction.includes('s')) nextHeight = startHeight + deltaY;
            if (direction.includes('n')) nextHeight = startHeight - deltaY;

            if (isGroupedResize) {
                if (!direction.includes('e') && !direction.includes('w') && (direction.includes('s') || direction.includes('n'))) {
                    nextWidth = baseWidth * (nextHeight / Math.max(baseHeight, 1));
                } else if ((direction.includes('s') || direction.includes('n')) && (direction.includes('e') || direction.includes('w'))) {
                    const widthFromHeight = baseWidth * (nextHeight / Math.max(baseHeight, 1));
                    nextWidth = Math.max(nextWidth, widthFromHeight);
                }

                nextWidth = Math.max(minWidth, Math.min(nextWidth, maxResizableWidth));
                if (startMetrics) {
                    const scaleHeight = Math.max(60, baseHeight * (nextWidth / Math.max(baseWidth, 1)));
                    const draftRect = {
                        left: startMetrics.left,
                        top: startMetrics.top,
                        width: nextWidth,
                        height: scaleHeight,
                        right: startMetrics.left + nextWidth,
                        bottom: startMetrics.top + scaleHeight,
                        centerX: startMetrics.left + (nextWidth / 2),
                        centerY: startMetrics.top + (scaleHeight / 2),
                    };
                    const { guides, snappedWidth } = getAlignmentSuggestions(targetElement, draftRect, {
                        allowWidth: true,
                        allowHeight: false,
                        minWidth,
                        maxWidth: maxResizableWidth,
                    });
                    if (snappedWidth) {
                        nextWidth = Math.max(minWidth, Math.min(snappedWidth, maxResizableWidth));
                    }
                    setAlignmentGuides(guides);
                }
                syncResizableGroupScale(targetElement, nextWidth);
                syncAncestorResizableGroups(targetElement.parentElement);
                syncSelectedElementBox(targetElement);
                return;
            }

            nextWidth = Math.max(minWidth, Math.min(nextWidth, maxResizableWidth));
            nextHeight = Math.max(minHeight, nextHeight);

            const canResizeWidth = direction.includes('e') || direction.includes('w');
            const canResizeHeight = (direction.includes('s') || direction.includes('n')) && !keepAspectRatio && !widthOnlyResize;
            if (startMetrics) {
                const draftHeight = keepAspectRatio
                    ? Math.max(minHeight, nextWidth / aspectRatio)
                    : widthOnlyResize
                        ? startMetrics.height
                        : nextHeight;
                const draftRect = {
                    left: startMetrics.left,
                    top: startMetrics.top,
                    width: nextWidth,
                    height: draftHeight,
                    right: startMetrics.left + nextWidth,
                    bottom: startMetrics.top + draftHeight,
                    centerX: startMetrics.left + (nextWidth / 2),
                    centerY: startMetrics.top + (draftHeight / 2),
                };
                const allowTableWidthSnap = tag !== 'TABLE';
                const { guides, snappedWidth, snappedHeight } = getAlignmentSuggestions(targetElement, draftRect, {
                    allowWidth: canResizeWidth && allowTableWidthSnap,
                    allowHeight: canResizeHeight,
                    minWidth,
                    maxWidth: maxResizableWidth,
                    minHeight,
                });
                if (snappedWidth && canResizeWidth && allowTableWidthSnap) {
                    nextWidth = Math.max(minWidth, Math.min(snappedWidth, maxResizableWidth));
                }
                if (snappedHeight && canResizeHeight) {
                    nextHeight = Math.max(minHeight, snappedHeight);
                }
                setAlignmentGuides(allowTableWidthSnap ? guides : guides.filter((guide) => guide.orientation !== 'vertical'));
            }

            targetElement.style.width = `${nextWidth}px`;

            if (keepAspectRatio) {
                targetElement.style.height = `${Math.max(minHeight, nextWidth / aspectRatio)}px`;
                if (tag === 'IMG') {
                    targetElement.style.height = 'auto';
                }
            } else if (widthOnlyResize) {
                targetElement.style.height = 'auto';
            } else if (direction.includes('s') || direction.includes('n')) {
                targetElement.style.height = `${nextHeight}px`;
                if (tag === 'TABLE') {
                    targetElement.style.minHeight = `${minHeight}px`;
                }
            }

            syncAncestorResizableGroups(targetElement.parentElement);
            syncSelectedElementBox(targetElement);
        };

        const onMouseUp = () => {
            setResizing(false);
            clearAlignmentGuides();
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            syncAncestorResizableGroups(targetElement.parentElement);
            syncSelectedElementBox(targetElement);
            handleInput();
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    };

    const ensureTableColumnGroup = useCallback((table) => {
        if (!(table instanceof HTMLTableElement)) return [];

        table.style.tableLayout = 'fixed';
        table.style.display = 'table';
        table.style.maxWidth = 'none';

        const columnCount = Array.from(table.rows).reduce((max, row) => Math.max(max, row.cells.length), 0);
        if (columnCount === 0) return [];

        let colgroup = table.querySelector(':scope > colgroup[data-editor-colgroup="true"]');
        if (!colgroup) {
            colgroup = document.createElement('colgroup');
            colgroup.setAttribute('data-editor-colgroup', 'true');
            table.insertBefore(colgroup, table.firstChild);
        }

        while (colgroup.children.length < columnCount) {
            colgroup.appendChild(document.createElement('col'));
        }
        while (colgroup.children.length > columnCount) {
            colgroup.lastChild.remove();
        }

        const colElements = Array.from(colgroup.children);
        colElements.forEach((colElement, index) => {
            if (!colElement.style.width) {
                const sampleCell = Array.from(table.rows).map((row) => row.cells[index]).find(Boolean);
                const measuredWidth = sampleCell?.getBoundingClientRect().width || 120;
                colElement.style.width = `${Math.max(60, measuredWidth)}px`;
            }
        });

        const totalWidth = colElements.reduce((sum, colElement) => sum + parseFloat(colElement.style.width || '0'), 0);
        table.style.width = `${Math.max(totalWidth, 180)}px`;

        return colElements;
    }, []);

    const startTableAxisResize = useCallback((e, axis) => {
        const cell = activeTableCell instanceof HTMLTableCellElement ? activeTableCell : getTableCellFromTarget();
        if (!(cell instanceof HTMLTableCellElement)) return;

        const table = cell.closest('table');
        const row = cell.parentElement;
        if (!(table instanceof HTMLTableElement) || !(row instanceof HTMLTableRowElement)) return;

        e.preventDefault();
        e.stopPropagation();
        setResizing(true);
        setSelectedElement(table);

        const startX = e.clientX;
        const startY = e.clientY;
        const startHeight = row.getBoundingClientRect().height;
        const editorWidth = editorRef.current?.clientWidth || table.getBoundingClientRect().width;
        const maxTableWidth = Math.max(editorWidth * 3, table.getBoundingClientRect().width * 2, 640);
        const minColumnWidth = 120;
        const minRowHeight = 36;
        const tableMetrics = getFrameRelativeMetrics(table);
        const rowMetrics = getFrameRelativeMetrics(row);

        const colElements = ensureTableColumnGroup(table);
        const colIdx = cell.cellIndex;
        const initialColWidths = colElements.map((colElement) => parseFloat(colElement.style.width || '0'));

        const onMouseMove = (moveEvent) => {
            if (axis === 'col' && colElements[colIdx]) {
                const deltaX = moveEvent.clientX - startX;
                const measuredCellWidth = Math.max(cell.getBoundingClientRect().width, cell.scrollWidth, minColumnWidth);
                const safeMinColumnWidth = Math.max(minColumnWidth, Math.min(measuredCellWidth * 0.65, 220));
                const nextColWidth = Math.max(safeMinColumnWidth, initialColWidths[colIdx] + deltaX);
                let totalWidth = colElements.reduce((sum, colElement, index) => {
                    const width = index === colIdx ? nextColWidth : parseFloat(colElement.style.width || '0');
                    return sum + width;
                }, 0);
                let finalColWidth = nextColWidth;

                if (tableMetrics) {
                    const draftRect = {
                        left: tableMetrics.left,
                        top: tableMetrics.top,
                        width: totalWidth,
                        height: tableMetrics.height,
                        right: tableMetrics.left + totalWidth,
                        bottom: tableMetrics.top + tableMetrics.height,
                        centerX: tableMetrics.left + (totalWidth / 2),
                        centerY: tableMetrics.top + (tableMetrics.height / 2),
                    };
                    const { guides, snappedWidth } = getAlignmentSuggestions(table, draftRect, {
                        allowWidth: false,
                        allowHeight: false,
                        minWidth: safeMinColumnWidth,
                        maxWidth: maxTableWidth,
                    });
                    setAlignmentGuides(guides.filter((guide) => guide.orientation !== 'vertical'));
                }

                colElements[colIdx].style.width = `${finalColWidth}px`;
                table.style.width = `${Math.min(Math.max(totalWidth, 240), maxTableWidth)}px`;
            }

            if (axis === 'row') {
                const deltaY = moveEvent.clientY - startY;
                let nextRowHeight = Math.max(minRowHeight, startHeight + deltaY);

                if (rowMetrics) {
                    const draftRect = {
                        left: rowMetrics.left,
                        top: rowMetrics.top,
                        width: rowMetrics.width,
                        height: nextRowHeight,
                        right: rowMetrics.left + rowMetrics.width,
                        bottom: rowMetrics.top + nextRowHeight,
                        centerX: rowMetrics.left + (rowMetrics.width / 2),
                        centerY: rowMetrics.top + (nextRowHeight / 2),
                    };
                    const { guides, snappedHeight } = getAlignmentSuggestions(row, draftRect, {
                        allowWidth: false,
                        allowHeight: true,
                        minHeight: minRowHeight,
                    });
                    if (snappedHeight) {
                        nextRowHeight = Math.max(minRowHeight, snappedHeight);
                    }
                    setAlignmentGuides(guides);
                }

                row.style.height = `${nextRowHeight}px`;
                Array.from(row.cells).forEach((tableCell) => {
                    tableCell.style.height = `${nextRowHeight}px`;
                });
            }

            syncAncestorResizableGroups(table.parentElement);
            syncSelectedElementBox(table);
            syncActiveTableCellBox(cell);
        };

        const onMouseUp = () => {
            setResizing(false);
            clearAlignmentGuides();
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            syncAncestorResizableGroups(table.parentElement);
            syncSelectedElementBox(table);
            syncActiveTableCellBox(cell);
            handleInput();
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }, [activeTableCell, clearAlignmentGuides, ensureTableColumnGroup, getAlignmentSuggestions, getFrameRelativeMetrics, getTableCellFromTarget, handleInput, syncActiveTableCellBox, syncAncestorResizableGroups, syncSelectedElementBox]);

    const startMove = useCallback((e) => {
        if (!(selectedElement instanceof HTMLElement) || !editorRef.current?.contains(selectedElement)) return;

        const boundaryParent = getMovableBoundaryParent(selectedElement) || editorRef.current;
        if (!(boundaryParent instanceof HTMLElement)) return;

        let elementToMove = selectedElement;
        while (elementToMove.parentElement && elementToMove.parentElement !== boundaryParent) {
            elementToMove = elementToMove.parentElement;
        }

        if (!(elementToMove instanceof HTMLElement) || elementToMove === boundaryParent) return;

        const parent = boundaryParent;

        if (elementToMove !== selectedElement) {
            setSelectedElement(elementToMove);
            syncSelectedElementBox(elementToMove);
        }

        e.preventDefault();
        e.stopPropagation();
        setMoving(true);
        clearAlignmentGuides();

        elementToMove.style.opacity = '0.75';
        elementToMove.style.outline = '1px dashed rgba(59, 130, 246, 0.8)';

        const onMouseMove = (moveEvent) => {
            const blocks = Array.from(parent.children).filter((child) => child instanceof HTMLElement);
            const siblings = blocks.filter((child) => child !== elementToMove);

            if (!siblings.length) {
                syncSelectedElementBox(elementToMove);
                return;
            }

            const cursorY = moveEvent.clientY;
            let beforeNode = null;

            for (const sibling of siblings) {
                const rect = sibling.getBoundingClientRect();
                const midpoint = rect.top + (rect.height / 2);
                if (cursorY < midpoint) {
                    beforeNode = sibling;
                    break;
                }
            }

            if (beforeNode) {
                parent.insertBefore(elementToMove, beforeNode);
            } else {
                parent.appendChild(elementToMove);
            }

            syncSelectedElementBox(elementToMove);
        };

        const onMouseUp = () => {
            setMoving(false);
            elementToMove.style.opacity = '';
            elementToMove.style.outline = '';
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            syncSelectedElementBox(elementToMove);
            handleInput();
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }, [clearAlignmentGuides, getMovableBoundaryParent, handleInput, selectedElement, syncSelectedElementBox]);

    // --- Table Management Powers ---
    const getActiveTable = () => {
        if (activeTableCell?.closest) {
            const tableFromCell = activeTableCell.closest('table');
            if (tableFromCell) return tableFromCell;
        }
        const selection = window.getSelection();
        if (!selection.rangeCount) return null;
        let node = selection.getRangeAt(0).startContainer;
        while (node && node !== editorRef.current) {
            if (node.nodeName === 'TABLE') return node;
            node = node.parentNode;
        }
        return null;
    };

    const getActiveCell = () => {
        return activeTableCell instanceof HTMLTableCellElement ? activeTableCell : getTableCellFromTarget();
    };

    const addRow = (where = 'after') => {
        const cell = getActiveCell();
        if (!cell) return;
        const table = getActiveTable();
        const row = cell.parentNode;
        const newRow = row.cloneNode(true);
        Array.from(newRow.cells).forEach(c => c.innerHTML = '&nbsp;');
        if (where === 'after') row.after(newRow);
        else row.before(newRow);
        ensureTableColumnGroup(table);
        handleInput();
    };

    const addCol = (where = 'after') => {
        const cell = getActiveCell();
        if (!cell) return;
        const table = getActiveTable();
        const colIdx = cell.cellIndex;
        Array.from(table.rows).forEach(row => {
            const newCell = row.cells[colIdx].cloneNode(true);
            newCell.innerHTML = '&nbsp;';
            if (where === 'after') row.cells[colIdx].after(newCell);
            else row.cells[colIdx].before(newCell);
        });
        ensureTableColumnGroup(table);
        handleInput();
    };

    const deleteRow = () => {
        const cell = getActiveCell();
        if (!cell) return;
        const row = cell.parentNode;
        const table = getActiveTable();
        if (table.rows.length > 1) row.remove();
        else table.remove();
        if (table.isConnected) ensureTableColumnGroup(table);
        handleInput();
    };

    const deleteCol = () => {
        const cell = getActiveCell();
        if (!cell) return;
        const table = getActiveTable();
        const colIdx = cell.cellIndex;
        if (table.rows[0].cells.length > 1) {
            Array.from(table.rows).forEach(row => row.cells[colIdx].remove());
        } else {
            table.remove();
        }
        if (table.isConnected) ensureTableColumnGroup(table);
        handleInput();
    };

    const mergeCells = () => {
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const range = selection.getRangeAt(0);
        const startCell = range.startContainer.nodeType === 3 ? range.startContainer.parentNode : range.startContainer;
        const endCell = range.endContainer.nodeType === 3 ? range.endContainer.parentNode : range.endContainer;
        if (startCell.nodeName !== 'TD' || endCell.nodeName !== 'TD') return;
        const startRow = startCell.parentNode;
        const endRow = endCell.parentNode;
        const startIdx = startCell.cellIndex;
        const endIdx = endCell.cellIndex;
        const startRowIdx = startRow.rowIndex;
        const endRowIdx = endRow.rowIndex;

        if (startRowIdx === endRowIdx && startIdx === endIdx) return;

        let mergedContent = '';
        const cellsToRemove = [];
        for (let r = startRowIdx; r <= endRowIdx; r++) {
            const row = startRow.parentNode.rows[r];
            for (let c = startIdx; c <= endIdx; c++) {
                if (r === startRowIdx && c === startIdx) continue;
                cellsToRemove.push(row.cells[c]);
                mergedContent += row.cells[c].innerHTML + ' ';
            }
        }
        startCell.innerHTML += ' ' + mergedContent;
        startCell.colSpan = (endIdx - startIdx + 1);
        startCell.rowSpan = (endRowIdx - startRowIdx + 1);
        cellsToRemove.forEach(cell => cell.remove());
        handleInput();
    };

    return {
        handleInput,
        showTableTools,
        selectedElement,
        selectionBox,
        activeTableCell,
        tableCellBox,
        alignmentGuides,
        resizing,
        moving,
        canResizeSelectedElement: selectedElement instanceof HTMLElement && isResizableElement(selectedElement),
        deleteSelectedElement,
        cropSelectedImage,
        detectTable,
        startResize,
        startMove,
        startTableAxisResize,
        addRow,
        addCol,
        deleteRow,
        deleteCol,
        mergeCells,
        createResizableGroup,
        getStandaloneTableElement,
        isMeaningfulNode,
        isResizableElement,
        isResizableGroup,
        normalizeResizableElement,
        shouldWrapNodeInResizableGroup,
    };
};

export default useEditorLayout;
