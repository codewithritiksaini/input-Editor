import React, { useState, useEffect, useRef, useCallback } from 'react';
import EditorToolbar from './editor/EditorToolbar';
import EditorModals from './editor/EditorModals';
import EditorCanvas from './editor/EditorCanvas';
import EditorStatusBar from './editor/EditorStatusBar';
import useEditorClipboard from './editor/useEditorClipboard';
import useEditorLayout from './editor/useEditorLayout';
import { colors, emojis, fontSizes, fonts, shortcuts, specialChars } from './editor/constants';

/**
 * Editor V4.1 - Ultra-advanced rich text editor.
 * Features: version history, media embeds, dark mode, export to PDF, accessibility checker,
 * drag-drop image upload, enhanced table controls, and customizable primary color.
 */
const Editor = ({ 
    value, 
    onChange, 
    placeholder = "Start typing your masterpiece...", 
    className = "",
    primaryColor = "#4b5563" // default slate gray (was blue)
}) => {
    const editorRef = useRef(null);
    const editorFrameRef = useRef(null);
    const containerRef = useRef(null);
    const resizeOverlayRef = useRef(null);
    const fileInputRef = useRef(null);
    
    const [htmlMode, setHtmlMode] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [darkMode, setDarkMode] = useState(false);
    const [activeStyles, setActiveStyles] = useState({});
    const [isFocused, setIsFocused] = useState(false);
    const [stats, setStats] = useState({ words: 0, chars: 0, readingTime: 0 });
    const [activeColor, setActiveColor] = useState('#000000');
    const [activeBg, setActiveBg] = useState('#ffffff');
    const [activeFont, setActiveFont] = useState('Arial');
    const [activeFontSize, setActiveFontSize] = useState('16px');
    
    // Version history
    const [history, setHistory] = useState([]); // each entry: { html, ts }
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [showHistorySlider, setShowHistorySlider] = useState(false);
    const [isUndoingRedoing, setIsUndoingRedoing] = useState(false);

    // Popup visibility states
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [showBgPicker, setShowBgPicker] = useState(false);
    const [showFontPicker, setShowFontPicker] = useState(false);
    const [showFontSizePicker, setShowFontSizePicker] = useState(false);
    const [showSpecialChars, setShowSpecialChars] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showTableCreator, setShowTableCreator] = useState(false);
    const [tableColumnCount, setTableColumnCount] = useState('3');
    const [tableRowCount, setTableRowCount] = useState('3');
    const [showHelp, setShowHelp] = useState(false);
    const [showEmbedModal, setShowEmbedModal] = useState(false);
    const [embedUrl, setEmbedUrl] = useState('');
    const [embedType, setEmbedType] = useState('youtube');
    const [accessibilityWarnings, setAccessibilityWarnings] = useState([]);
    const [showAccessibilityPanel, setShowAccessibilityPanel] = useState(false);
    // Local draft/autosave key
    const DRAFT_KEY = 'editor:local-draft';

    const closeAllPopups = useCallback(() => {
        setShowColorPicker(false);
        setShowBgPicker(false);
        setShowFontPicker(false);
        setShowFontSizePicker(false);
        setShowSpecialChars(false);
        setShowEmojiPicker(false);
        setShowTableCreator(false);
    }, []);

    // Autosave: periodically persist editor HTML to localStorage
    useEffect(() => {
        if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;

        const saveInterval = setInterval(() => {
            if (!editorRef.current) return;
            try {
                const html = editorRef.current.innerHTML;
                if (html && html.length > 0) {
                    localStorage.setItem(DRAFT_KEY, html);
                }
            } catch (e) {
                // ignore storage errors
            }
        }, 5000);

        const onBeforeUnload = () => {
            try {
                if (editorRef.current) localStorage.setItem(DRAFT_KEY, editorRef.current.innerHTML);
            } catch (e) {}
        };

        window.addEventListener('beforeunload', onBeforeUnload);
        return () => {
            clearInterval(saveInterval);
            window.removeEventListener('beforeunload', onBeforeUnload);
        };
    }, []);

    // On mount: restore draft if no external `value` provided
    useEffect(() => {
        if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
        if (value && value.length) return; // don't override provided value

        try {
            const draft = localStorage.getItem(DRAFT_KEY);
            if (draft && draft.length && editorRef.current) {
                editorRef.current.innerHTML = draft;
                handleInput();
                if (typeof onChange === 'function') onChange(draft);
            }
        } catch (e) {}
    }, []);

    // Helpers for drafts
    const clearDraft = () => {
        try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    };

    const restoreDraft = () => {
        try {
            const draft = localStorage.getItem(DRAFT_KEY);
            if (draft && editorRef.current) {
                editorRef.current.innerHTML = draft;
                handleInput();
                if (typeof onChange === 'function') onChange(draft);
            }
        } catch (e) {}
    };
    const getPlainTextFromHtml = useCallback((html = '') => {
        if (!html) return '';

        if (typeof document === 'undefined') {
            return html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
        }

        const temp = document.createElement('div');
        temp.innerHTML = html;
        return (temp.textContent || temp.innerText || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    }, []);

    const hasRenderableContent = useCallback((html = '') => {
        if (!html) return false;

        if (typeof document === 'undefined') {
            return getPlainTextFromHtml(html).length > 0;
        }

        const temp = document.createElement('div');
        temp.innerHTML = html;
        if (temp.querySelector('img, table, iframe, hr, pre, ul, ol, blockquote')) {
            return true;
        }

        return getPlainTextFromHtml(html).length > 0;
    }, [getPlainTextFromHtml]);

    const isEditorEmpty = !hasRenderableContent(value);
    const updateActiveStyles = useCallback(() => {
        const styles = {
            bold: document.queryCommandState('bold'),
            italic: document.queryCommandState('italic'),
            underline: document.queryCommandState('underline'),
            strikethrough: document.queryCommandState('strikethrough'),
            justifyLeft: document.queryCommandState('justifyLeft'),
            justifyCenter: document.queryCommandState('justifyCenter'),
            justifyRight: document.queryCommandState('justifyRight'),
            insertUnorderedList: document.queryCommandState('insertUnorderedList'),
            insertOrderedList: document.queryCommandState('insertOrderedList'),
            subscript: document.queryCommandState('subscript'),
            superscript: document.queryCommandState('superscript'),
        };
        setActiveStyles(styles);
    }, []);

    // Initial value setup
    useEffect(() => {
        if (editorRef.current) {
            const initialHtml = value || '';
            editorRef.current.innerHTML = initialHtml;
            // Save initial state to history with timestamp
            setHistory([{ html: initialHtml, ts: Date.now() }]);
            setHistoryIndex(0);
            updateStats();
        }
    }, []);

    useEffect(() => {
        if (!editorRef.current || isUndoingRedoing || htmlMode) return;
        const nextHtml = value || '';
        if (editorRef.current.innerHTML !== nextHtml) {
            editorRef.current.innerHTML = nextHtml;
            updateStats();
            updateActiveStyles();
        }
    }, [value, isUndoingRedoing, htmlMode, updateActiveStyles]);

    // NOTE: history snapshots are created explicitly via `saveToHistory()`
    // to avoid creating entries on every keystroke. This keeps the version
    // stack meaningful and under user control.

    function updateStats() {
        if (!editorRef.current) return;
        const text = editorRef.current.innerText || '';
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const chars = text.length;
        const readingTime = Math.ceil(words / 200);
        setStats({ words, chars, readingTime });
    }

    const {
        handleInput,
        showTableTools,
        selectedElement,
        selectionBox,
        activeTableCell,
        tableCellBox,
        alignmentGuides,
        resizing,
        moving,
        canResizeSelectedElement,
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
    } = useEditorLayout({
        value,
        onChange,
        editorRef,
        editorFrameRef,
        containerRef,
        resizeOverlayRef,
        closeAllPopups,
        updateActiveStyles,
        updateStats,
    });

    const normalizeUrl = useCallback((rawUrl = '') => {
        const trimmedUrl = rawUrl.trim();
        if (!trimmedUrl) return '';
        return /^(https?:)?\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
    }, []);

    const execAction = (command, val = null) => {
        if (command === 'foreColor' || command === 'hiliteColor') {
            document.execCommand('styleWithCSS', false, true);
        }

        document.execCommand(command, false, val);
        handleInput();

        if (editorRef.current) editorRef.current.focus();
    };

    // Custom font size application (using styleWithCSS)
    const setFontSize = (size) => {
        document.execCommand('styleWithCSS', true);
        document.execCommand('fontSize', false, '7'); // dummy to enable style
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        const span = document.createElement('span');
        span.style.fontSize = size;
        span.innerHTML = selection.toString();
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(span);
        handleInput();
        setActiveFontSize(size);
    };

    // Custom font family
    const setFontFamily = (font) => {
        document.execCommand('fontName', false, font);
        setActiveFont(font);
        handleInput();
    };

    const { handlePaste, handleCopy, handleCut } = useEditorClipboard({
        editorRef,
        handleInput,
        createResizableGroup,
        getStandaloneTableElement,
        isMeaningfulNode,
        isResizableElement,
        isResizableGroup,
        normalizeResizableElement,
        shouldWrapNodeInResizableGroup,
    });

    const handleKeyboard = (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key.toLowerCase()) {
                case 'b': e.preventDefault(); execAction('bold'); break;
                case 'i': e.preventDefault(); execAction('italic'); break;
                case 'u': e.preventDefault(); execAction('underline'); break;
                case 'z': 
                    e.preventDefault(); 
                    if (e.shiftKey) redo(); else undo(); 
                    break;
                case 'y': e.preventDefault(); redo(); break;
                case 'k': e.preventDefault(); showLinkPrompt(); break;
                case 's': 
                    if (e.shiftKey) { e.preventDefault(); saveToHistory(); }
                    break;
                default: break;
            }
        }
    };

    const showLinkPrompt = () => {
        const url = prompt('Enter URL:');
        const normalizedUrl = normalizeUrl(url || '');
        if (normalizedUrl) execAction('createLink', normalizedUrl);
    };

    // Version history functions
    const saveToHistory = () => {
        const currentHtml = editorRef.current.innerHTML;
        setHistory(prev => [...prev.slice(0, historyIndex + 1), { html: currentHtml, ts: Date.now() }]);
        setHistoryIndex(prev => prev + 1);
    };

    const undo = () => {
        if (historyIndex > 0) {
            setIsUndoingRedoing(true);
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            editorRef.current.innerHTML = history[newIndex]?.html || '';
            handleInput();
            setIsUndoingRedoing(false);
        }
    };

    const redo = () => {
        if (historyIndex < history.length - 1) {
            setIsUndoingRedoing(true);
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            editorRef.current.innerHTML = history[newIndex]?.html || '';
            handleInput();
            setIsUndoingRedoing(false);
        }
    };

    const jumpToHistory = (index) => {
        if (index >= 0 && index < history.length) {
            setIsUndoingRedoing(true);
            setHistoryIndex(index);
            editorRef.current.innerHTML = history[index]?.html || '';
            handleInput();
            setIsUndoingRedoing(false);
        }
    };

    // Delete a history entry
    const deleteHistoryEntry = (index) => {
        if (index < 0 || index >= history.length) return;
        const newHistory = history.slice(0, index).concat(history.slice(index + 1));
        // adjust index
        let newIndex = historyIndex;
        if (historyIndex >= newHistory.length) newIndex = newHistory.length - 1;
        setHistory(newHistory);
        setHistoryIndex(newIndex);
        if (editorRef.current) {
            editorRef.current.innerHTML = newHistory[newIndex]?.html || '';
            handleInput();
        }
    };

    const previewHistoryEntry = (index) => {
        if (index < 0 || index >= history.length) return;
        // temporarily show preview by setting editor content but do not change historyIndex
        if (editorRef.current) {
            editorRef.current.innerHTML = history[index]?.html || '';
            handleInput();
        }
    };

    // Image upload
    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = `<img src="${event.target.result}" alt="uploaded image" style="max-width:100%;">`;
            execAction('insertHTML', img);
        };
        reader.readAsDataURL(file);
        fileInputRef.current.value = '';
    };

    // Drag and drop image
    const handleDrop = (e) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = `<img src="${event.target.result}" alt="dropped image" style="max-width:100%;">`;
                execAction('insertHTML', img);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    // Insert special character
    const insertSpecialChar = (char) => {
        execAction('insertHTML', char);
        setShowSpecialChars(false);
    };

    // Insert emoji
    const insertEmoji = (emoji) => {
        execAction('insertHTML', emoji);
        setShowEmojiPicker(false);
    };

    // Insert horizontal rule
    const insertHR = () => {
        execAction('insertHorizontalRule');
    };

    // Insert blockquote
    const insertBlockquote = () => {
        execAction('formatBlock', '<blockquote>');
    };

    // Insert code block (pre)
    const insertCodeBlock = () => {
        execAction('formatBlock', '<pre>');
    };

    const insertTable = useCallback(() => {
        const cols = Math.max(1, Number(tableColumnCount) || 1);
        const rows = Math.max(1, Number(tableRowCount) || 1);
        const tableWidth = Math.max(360, cols * 180);

        const rowHtml = Array.from({ length: rows }, () => `
            <tr>
                ${Array.from({ length: cols }, () => '<td style="border: 1px solid #e2e8f0; padding: 12px; min-width: 120px; vertical-align: top;">&nbsp;</td>').join('')}
            </tr>
        `).join('');

        const html = `<table style="width:${tableWidth}px; max-width:none; table-layout:fixed; border-collapse: collapse; border: 1px solid #e2e8f0; margin: 10px 0;"><tbody>${rowHtml}</tbody></table><p>&nbsp;</p>`;

        if (editorRef.current) {
            editorRef.current.focus();

            const selection = window.getSelection();
            const hasEditorSelection = selection?.rangeCount && editorRef.current.contains(selection.anchorNode);

            if (!hasEditorSelection) {
                const range = document.createRange();
                range.selectNodeContents(editorRef.current);
                range.collapse(false);
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }

        document.execCommand('insertHTML', false, html);
        handleInput();
        setShowTableCreator(false);
    }, [editorRef, handleInput, tableColumnCount, tableRowCount]);

    // Insert media embed (YouTube, Twitter)
    const insertEmbed = () => {
        let embedHtml = '';
        if (embedType === 'youtube') {
            const videoId = extractYoutubeId(embedUrl);
            if (videoId) {
                embedHtml = `
                    <div style="margin: 16px 0;">
                        <iframe
                            src="https://www.youtube.com/embed/${videoId}"
                            title="YouTube video player"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowfullscreen
                            style="width: 100%; max-width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 8px; display: block;"
                        ></iframe>
                    </div>
                `;
            }
        } else if (embedType === 'twitter') {
            const normalizedUrl = normalizeUrl(embedUrl);
            if (normalizedUrl) {
                embedHtml = `
                    <div style="margin: 16px 0; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; background: #f8fafc;">
                        <div style="font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 6px;">X Post</div>
                        <a href="${normalizedUrl}" target="_blank" rel="noopener noreferrer" style="color: #2563eb; text-decoration: underline; word-break: break-word;">${normalizedUrl}</a>
                    </div>
                `;
            }
        }
        if (embedHtml) {
            execAction('insertHTML', embedHtml);
        }
        setShowEmbedModal(false);
        setEmbedUrl('');
    };

    const extractYoutubeId = (url) => {
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    // Export to PDF (using print)
    const exportToPDF = () => {
        const content = editorRef.current.innerHTML;
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Export</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 2rem; }
                        ${document.querySelector('style').innerHTML}
                    </style>
                </head>
                <body>${content}</body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    };

    // Accessibility checker
    const checkAccessibility = () => {
        const warnings = [];
        const images = editorRef.current.querySelectorAll('img');
        images.forEach((img, idx) => {
            if (!img.getAttribute('alt')) {
                warnings.push(`Image ${idx+1} missing alt text.`);
            }
        });
        const headings = editorRef.current.querySelectorAll('h1, h2, h3');
        if (headings.length === 0) {
            warnings.push('No headings found. Consider adding headings for structure.');
        }
        setAccessibilityWarnings(warnings);
        setShowAccessibilityPanel(true);
    };

    return (
        <div 
            ref={containerRef}
            className={`flex flex-col border relative transition-colors duration-150 ${darkMode ? 'dark bg-slate-950 text-slate-100 border-slate-800' : 'bg-white text-slate-900 border-slate-300'} ${isFullscreen ? 'fixed inset-0 z-[100] rounded-none shadow-none' : 'rounded-lg shadow-sm'} ${isFocused ? (darkMode ? 'ring-1 ring-slate-700 border-slate-600' : 'ring-1 ring-slate-300 border-slate-400') : ''} ${className}`}
            style={{ 
                height: isFullscreen ? '100vh' : 'auto',
                '--primary-color': primaryColor,
                '--primary-50': `${primaryColor}10`,
                '--primary-100': `${primaryColor}20`,
                '--primary-200': `${primaryColor}30`,
                '--primary-300': `${primaryColor}40`,
                '--primary-400': `${primaryColor}60`,
                '--primary-500': primaryColor,
                '--primary-600': `${primaryColor}dd`,
                '--primary-700': `${primaryColor}cc`,
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
        >
            {/* Hidden file input for image upload */}
            <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />

            <EditorToolbar
                darkMode={darkMode}
                activeStyles={activeStyles}
                execAction={execAction}
                closeAllPopups={closeAllPopups}
                showFontPicker={showFontPicker}
                setShowFontPicker={setShowFontPicker}
                activeFont={activeFont}
                fonts={fonts}
                setFontFamily={setFontFamily}
                showFontSizePicker={showFontSizePicker}
                setShowFontSizePicker={setShowFontSizePicker}
                activeFontSize={activeFontSize}
                fontSizes={fontSizes}
                setFontSize={setFontSize}
                showColorPicker={showColorPicker}
                setShowColorPicker={setShowColorPicker}
                activeColor={activeColor}
                setActiveColor={setActiveColor}
                colors={colors}
                showBgPicker={showBgPicker}
                setShowBgPicker={setShowBgPicker}
                activeBg={activeBg}
                setActiveBg={setActiveBg}
                undo={undo}
                redo={redo}
                showHistorySlider={showHistorySlider}
                setShowHistorySlider={setShowHistorySlider}
                insertBlockquote={insertBlockquote}
                insertCodeBlock={insertCodeBlock}
                insertHR={insertHR}
                showLinkPrompt={showLinkPrompt}
                fileInputRef={fileInputRef}
                setShowEmbedModal={setShowEmbedModal}
                showTableCreator={showTableCreator}
                setShowTableCreator={setShowTableCreator}
                tableColumnCount={tableColumnCount}
                setTableColumnCount={setTableColumnCount}
                tableRowCount={tableRowCount}
                setTableRowCount={setTableRowCount}
                insertTable={insertTable}
                showTableTools={showTableTools}
                selectedElement={selectedElement}
                addRow={addRow}
                addCol={addCol}
                deleteRow={deleteRow}
                deleteCol={deleteCol}
                mergeCells={mergeCells}
                showSpecialChars={showSpecialChars}
                setShowSpecialChars={setShowSpecialChars}
                specialChars={specialChars}
                insertSpecialChar={insertSpecialChar}
                showEmojiPicker={showEmojiPicker}
                setShowEmojiPicker={setShowEmojiPicker}
                emojis={emojis}
                insertEmoji={insertEmoji}
                setShowHelp={setShowHelp}
                checkAccessibility={checkAccessibility}
                exportToPDF={exportToPDF}
                saveToHistory={saveToHistory}
                setDarkMode={setDarkMode}
                htmlMode={htmlMode}
                setHtmlMode={setHtmlMode}
                editorRef={editorRef}
                isFullscreen={isFullscreen}
                setIsFullscreen={setIsFullscreen}
            />

            <EditorModals
                showHistorySlider={showHistorySlider}
                setShowHistorySlider={setShowHistorySlider}
                history={history}
                historyIndex={historyIndex}
                jumpToHistory={jumpToHistory}
                previewHistoryEntry={previewHistoryEntry}
                deleteHistoryEntry={deleteHistoryEntry}
                showAccessibilityPanel={showAccessibilityPanel}
                setShowAccessibilityPanel={setShowAccessibilityPanel}
                accessibilityWarnings={accessibilityWarnings}
                showEmbedModal={showEmbedModal}
                setShowEmbedModal={setShowEmbedModal}
                embedType={embedType}
                setEmbedType={setEmbedType}
                embedUrl={embedUrl}
                setEmbedUrl={setEmbedUrl}
                insertEmbed={insertEmbed}
                showHelp={showHelp}
                setShowHelp={setShowHelp}
                shortcuts={shortcuts}
            />

            <EditorCanvas
                darkMode={darkMode}
                isFullscreen={isFullscreen}
                editorFrameRef={editorFrameRef}
                editorRef={editorRef}
                htmlMode={htmlMode}
                handleInput={handleInput}
                handleCopy={handleCopy}
                handleCut={handleCut}
                handlePaste={handlePaste}
                handleKeyboard={handleKeyboard}
                setIsFocused={setIsFocused}
                detectTable={detectTable}
                isEditorEmpty={isEditorEmpty}
                placeholder={placeholder}
                isFocused={isFocused}
                resizing={resizing}
                moving={moving}
                alignmentGuides={alignmentGuides}
                activeTableCell={activeTableCell}
                tableCellBox={tableCellBox}
                showTableTools={showTableTools}
                startTableAxisResize={startTableAxisResize}
                selectedElement={selectedElement}
                canResizeSelectedElement={canResizeSelectedElement}
                selectionBox={selectionBox}
                resizeOverlayRef={resizeOverlayRef}
                startResize={startResize}
                startMove={startMove}
                cropSelectedImage={cropSelectedImage}
                deleteSelectedElement={deleteSelectedElement}
            />

            <EditorStatusBar
                darkMode={darkMode}
                isFullscreen={isFullscreen}
                stats={stats}
                htmlMode={htmlMode}
            />
        </div>
    );
};

export default Editor;
