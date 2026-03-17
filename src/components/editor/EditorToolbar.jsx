import React from 'react';
import {
    Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight,
    List, ListOrdered, Link, Image as ImageIcon, Table as TableIcon,
    Code, Type, Palette, Highlighter, ChevronDown, Undo, Redo,
    Maximize2, Minimize2, Eraser, Columns, Rows, Plus, X,
    Heading1, Heading2, Heading3, Hash, Smile, FileImage,
    Globe, Terminal, Quote, SeparatorHorizontal,
    Superscript as SuperscriptIcon, Subscript as SubscriptIcon,
    History, Moon, Sun, DownloadCloud, Eye, HelpCircle, Move
} from 'lucide-react';

const ToolbarGroup = ({ children, className = '', darkMode = false }) => (
    <div className={`flex items-center p-1 rounded-md border ${darkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-700'} ${className}`}>
        {children}
    </div>
);

const ToolbarButton = ({ children, active, onClick, title, className = '', style = {}, darkMode = false }) => (
    <button
        type="button"
        onMouseDown={(e) => {
            e.preventDefault();
            onClick();
        }}
        className={`min-h-8 px-2 rounded transition-colors duration-150 flex items-center justify-center shrink-0 ${active ? (darkMode ? 'bg-slate-800 text-slate-100 border border-slate-600' : 'bg-slate-100 text-slate-900 border border-slate-300') : (darkMode ? 'text-slate-300 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')} ${className}`}
        title={title}
        style={style}
    >
        {children}
    </button>
);

const ColorSwatches = ({ activeColor, onSelect, colors }) => (
    <div
        className="absolute top-full left-0 z-[150] mt-2 rounded-md border border-slate-300 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        style={{
            width: '184px',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: '6px',
            alignItems: 'center',
            justifyItems: 'center',
        }}
    >
        {colors.map(c => (
            <button
                type="button"
                key={c}
                onMouseDown={(e) => {
                    e.preventDefault();
                    onSelect(c);
                }}
                className={`rounded-sm border border-slate-200 dark:border-slate-600 ${activeColor === c ? 'ring-2 ring-slate-500 ring-offset-1 dark:ring-offset-slate-900' : ''}`}
                style={{
                    width: '28px',
                    height: '28px',
                    minWidth: '28px',
                    minHeight: '28px',
                    display: 'block',
                    padding: 0,
                    boxSizing: 'border-box',
                    backgroundColor: c,
                }}
            />
        ))}
    </div>
);

const EditorToolbar = ({
    darkMode,
    activeStyles,
    execAction,
    closeAllPopups,
    showFontPicker,
    setShowFontPicker,
    activeFont,
    fonts,
    setFontFamily,
    showFontSizePicker,
    setShowFontSizePicker,
    activeFontSize,
    fontSizes,
    setFontSize,
    showColorPicker,
    setShowColorPicker,
    activeColor,
    setActiveColor,
    colors,
    showBgPicker,
    setShowBgPicker,
    activeBg,
    setActiveBg,
    undo,
    redo,
    setShowHistorySlider,
    showHistorySlider,
    insertBlockquote,
    insertCodeBlock,
    insertHR,
    showLinkPrompt,
    fileInputRef,
    setShowEmbedModal,
    showTableCreator,
    setShowTableCreator,
    tableColumnCount,
    setTableColumnCount,
    tableRowCount,
    setTableRowCount,
    insertTable,
    showTableTools,
    selectedElement,
    addRow,
    addCol,
    deleteRow,
    deleteCol,
    mergeCells,
    showSpecialChars,
    setShowSpecialChars,
    specialChars,
    insertSpecialChar,
    showEmojiPicker,
    setShowEmojiPicker,
    emojis,
    insertEmoji,
    setShowHelp,
    checkAccessibility,
    exportToPDF,
    setDarkMode,
    htmlMode,
    setHtmlMode,
    saveToHistory,
    editorRef,
    isFullscreen,
    setIsFullscreen,
}) => {
    return (
        <div className={`flex flex-col border-b sticky top-0 z-[30] p-2 gap-2 ${darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}>
            <div className="flex flex-wrap items-center gap-1 md:gap-2">
                <ToolbarGroup darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.bold} onClick={() => execAction('bold')} title="Bold"><Bold size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.italic} onClick={() => execAction('italic')} title="Italic"><Italic size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.underline} onClick={() => execAction('underline')} title="Underline"><Underline size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.strikethrough} onClick={() => execAction('strikethrough')} title="Strikethrough"><Strikethrough size={16} /></ToolbarButton>
                    <div className={`w-px h-4 mx-1 ${darkMode ? 'bg-slate-700' : 'bg-slate-300'}`}></div>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.subscript} onClick={() => execAction('subscript')} title="Subscript"><SubscriptIcon size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.superscript} onClick={() => execAction('superscript')} title="Superscript"><SuperscriptIcon size={16} /></ToolbarButton>
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} onClick={() => execAction('formatBlock', '<h1>')} title="Heading 1"><Heading1 size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => execAction('formatBlock', '<h2>')} title="Heading 2"><Heading2 size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => execAction('formatBlock', '<h3>')} title="Heading 3"><Heading3 size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => execAction('formatBlock', '<p>')} title="Paragraph"><Type size={16} /></ToolbarButton>
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <div className="relative">
                        <ToolbarButton darkMode={darkMode} onClick={() => {
                            const next = !showFontPicker;
                            closeAllPopups();
                            setShowFontPicker(next);
                        }} title="Font Family">
                            <span className="text-xs truncate max-w-[72px]">{activeFont}</span>
                            <ChevronDown size={10} className="ml-0.5 opacity-50" />
                        </ToolbarButton>
                        {showFontPicker && (
                            <div className="absolute top-full left-0 mt-2 p-1.5 bg-white border border-slate-300 shadow-lg rounded-md z-[150] min-w-[150px] dark:bg-slate-900 dark:border-slate-700">
                                {fonts.map(f => (
                                    <button
                                        type="button"
                                        key={f}
                                        onMouseDown={(e) => { e.preventDefault(); setFontFamily(f); setShowFontPicker(false); }}
                                        className={`block w-full text-left px-3 py-1.5 text-sm rounded ${activeFont === f ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="relative">
                        <ToolbarButton darkMode={darkMode} onClick={() => {
                            const next = !showFontSizePicker;
                            closeAllPopups();
                            setShowFontSizePicker(next);
                        }} title="Font Size">
                            <span className="text-xs">{activeFontSize}</span>
                            <ChevronDown size={10} className="ml-0.5 opacity-50" />
                        </ToolbarButton>
                        {showFontSizePicker && (
                            <div className="absolute top-full left-0 mt-2 p-1.5 bg-white border border-slate-300 shadow-lg rounded-md z-[150] max-h-[200px] overflow-y-auto dark:bg-slate-900 dark:border-slate-700">
                                {fontSizes.map(s => (
                                    <button
                                        type="button"
                                        key={s}
                                        onMouseDown={(e) => { e.preventDefault(); setFontSize(s); setShowFontSizePicker(false); }}
                                        className={`block w-full text-left px-3 py-1.5 text-sm rounded ${activeFontSize === s ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.justifyLeft} onClick={() => execAction('justifyLeft')} title="Align Left"><AlignLeft size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.justifyCenter} onClick={() => execAction('justifyCenter')} title="Center"><AlignCenter size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.justifyRight} onClick={() => execAction('justifyRight')} title="Right"><AlignRight size={16} /></ToolbarButton>
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <div className="relative">
                        <ToolbarButton darkMode={darkMode}
                            onClick={() => {
                                const next = !showColorPicker;
                                closeAllPopups();
                                setShowColorPicker(next);
                            }}
                            title="Text Color"
                            style={{ color: activeColor }}
                        >
                            <Palette size={16} />
                            <ChevronDown size={10} className="ml-0.5 opacity-50" />
                        </ToolbarButton>
                        {showColorPicker && (
                            <ColorSwatches
                                activeColor={activeColor}
                                onSelect={(c) => { execAction('foreColor', c); setActiveColor(c); setShowColorPicker(false); }}
                                colors={colors}
                            />
                        )}
                    </div>

                    <div className="relative">
                        <ToolbarButton darkMode={darkMode}
                            onClick={() => {
                                const next = !showBgPicker;
                                closeAllPopups();
                                setShowBgPicker(next);
                            }}
                            title="Highlight Color"
                        >
                            <Highlighter size={16} className={`${darkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                            <div className="absolute bottom-1.5 left-2 w-3 h-1" style={{ backgroundColor: activeBg }}></div>
                        </ToolbarButton>
                        {showBgPicker && (
                            <ColorSwatches
                                activeColor={activeBg}
                                onSelect={(c) => { execAction('hiliteColor', c); setActiveBg(c); setShowBgPicker(false); }}
                                colors={colors}
                            />
                        )}
                    </div>
                </ToolbarGroup>

                <ToolbarGroup className="ml-auto" darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} onClick={() => { saveToHistory && saveToHistory(); }} title="Save Version">Save</ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={undo} title="Undo"><Undo size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={redo} title="Redo"><Redo size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => setShowHistorySlider(!showHistorySlider)} title="Version History"><History size={16} /></ToolbarButton>
                </ToolbarGroup>
            </div>

            <div className="flex flex-wrap items-center gap-1 md:gap-2">
                <ToolbarGroup darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.insertUnorderedList} onClick={() => execAction('insertUnorderedList')} title="Bullet List"><List size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={activeStyles.insertOrderedList} onClick={() => execAction('insertOrderedList')} title="Numbered List"><ListOrdered size={16} /></ToolbarButton>
                    <div className={`w-px h-4 mx-1 ${darkMode ? 'bg-slate-700' : 'bg-slate-300'}`}></div>
                    <ToolbarButton darkMode={darkMode} onClick={insertBlockquote} title="Blockquote"><Quote size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={insertCodeBlock} title="Code Block"><Terminal size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={insertHR} title="Horizontal Rule"><SeparatorHorizontal size={16} /></ToolbarButton>
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} onClick={showLinkPrompt} title="Insert Link"><Link size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => fileInputRef.current.click()} title="Upload Image"><FileImage size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => { const u = prompt('Image URL:'); if (u) execAction('insertImage', u); }} title="Image from URL"><ImageIcon size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => setShowEmbedModal(true)} title="Insert Media (YouTube/Twitter)"><Globe size={16} /></ToolbarButton>
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <div className="relative">
                        <ToolbarButton darkMode={darkMode} onClick={() => {
                            const next = !showTableCreator;
                            closeAllPopups();
                            setShowTableCreator(next);
                        }} title="Insert Table">
                            <TableIcon size={16} />
                        </ToolbarButton>
                        {showTableCreator && (
                            <div className="absolute top-full left-0 mt-2 z-[150] min-w-[220px] rounded-md border border-slate-300 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                                <div className="grid grid-cols-2 gap-2">
                                    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                                        Columns
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={tableColumnCount}
                                            onFocus={(e) => e.target.select()}
                                            onChange={(e) => {
                                                const nextValue = e.target.value;
                                                if (/^\d*$/.test(nextValue)) setTableColumnCount(nextValue);
                                            }}
                                            onBlur={() => setTableColumnCount((prev) => (prev && Number(prev) > 0 ? prev : '3'))}
                                            className="rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                                        Rows
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            value={tableRowCount}
                                            onFocus={(e) => e.target.select()}
                                            onChange={(e) => {
                                                const nextValue = e.target.value;
                                                if (/^\d*$/.test(nextValue)) setTableRowCount(nextValue);
                                            }}
                                            onBlur={() => setTableRowCount((prev) => (prev && Number(prev) > 0 ? prev : '3'))}
                                            className="rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                        />
                                    </label>
                                </div>
                                <div className="mt-3 flex justify-end">
                                    <button
                                        type="button"
                                        onMouseDown={(e) => {
                                            e.preventDefault();
                                            insertTable();
                                        }}
                                        className={`rounded px-3 py-1.5 text-xs font-medium ${darkMode ? 'bg-slate-100 text-slate-900 hover:bg-white' : 'bg-slate-900 text-white hover:bg-slate-700'}`}
                                    >
                                        Create Table
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {(showTableTools || (selectedElement?.tagName === 'TABLE')) && (
                        <div className="flex items-center gap-0.5">
                            <div className={`w-px h-4 mx-1 ${darkMode ? 'bg-slate-700' : 'bg-slate-300'}`}></div>
                            <ToolbarButton darkMode={darkMode} onClick={() => addRow('after')} title="Add Row"><Rows size={14} /><Plus size={8} className="-ml-1" /></ToolbarButton>
                            <ToolbarButton darkMode={darkMode} onClick={() => addCol('after')} title="Add Column"><Columns size={14} /><Plus size={8} className="-ml-1" /></ToolbarButton>
                            <ToolbarButton darkMode={darkMode} onClick={deleteRow} title="Delete Row" className={darkMode ? 'text-red-300 hover:bg-red-950/60' : 'text-red-600 hover:bg-red-50'}><Rows size={14} /><X size={8} className="-ml-1" /></ToolbarButton>
                            <ToolbarButton darkMode={darkMode} onClick={deleteCol} title="Delete Column" className={darkMode ? 'text-red-300 hover:bg-red-950/60' : 'text-red-600 hover:bg-red-50'}><Columns size={14} /><X size={8} className="-ml-1" /></ToolbarButton>
                            <ToolbarButton darkMode={darkMode} onClick={mergeCells} title="Merge Cells"><Move size={14} /></ToolbarButton>
                        </div>
                    )}
                </ToolbarGroup>

                <ToolbarGroup darkMode={darkMode}>
                    <div className="relative">
                        <ToolbarButton darkMode={darkMode} onClick={() => {
                            const next = !showSpecialChars;
                            closeAllPopups();
                            setShowSpecialChars(next);
                        }} title="Special Characters"><Hash size={16} /></ToolbarButton>
                        {showSpecialChars && (
                            <div className="absolute top-full left-0 mt-2 p-2 bg-white border border-slate-300 shadow-lg rounded-md z-[150] grid grid-cols-8 gap-1 w-[300px] dark:bg-slate-900 dark:border-slate-700">
                                {specialChars.map(char => (
                                    <button
                                        type="button"
                                        key={char}
                                        onMouseDown={(e) => { e.preventDefault(); insertSpecialChar(char); }}
                                        className="w-8 h-8 flex items-center justify-center text-lg rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        {char}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="relative">
                        <ToolbarButton darkMode={darkMode} onClick={() => {
                            const next = !showEmojiPicker;
                            closeAllPopups();
                            setShowEmojiPicker(next);
                        }} title="Emoji"><Smile size={16} /></ToolbarButton>
                        {showEmojiPicker && (
                            <div className="absolute top-full left-0 mt-2 p-2 bg-white border border-slate-300 shadow-lg rounded-md z-[150] grid grid-cols-8 gap-1 w-[320px] dark:bg-slate-900 dark:border-slate-700">
                                {emojis.map(emoji => (
                                    <button
                                        type="button"
                                        key={emoji}
                                        onMouseDown={(e) => { e.preventDefault(); insertEmoji(emoji); }}
                                        className="w-8 h-8 flex items-center justify-center text-lg rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <ToolbarButton darkMode={darkMode} onClick={() => setShowHelp(true)} title="Keyboard Shortcuts"><HelpCircle size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={checkAccessibility} title="Accessibility Checker"><Eye size={16} /></ToolbarButton>
                </ToolbarGroup>

                <ToolbarGroup className="ml-auto" darkMode={darkMode}>
                    <ToolbarButton darkMode={darkMode} onClick={exportToPDF} title="Export to PDF"><DownloadCloud size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => setDarkMode(!darkMode)} title="Toggle Dark Mode">
                        {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                    </ToolbarButton>
                    <ToolbarButton darkMode={darkMode} active={htmlMode} onClick={() => {
                        if (htmlMode) editorRef.current.innerHTML = editorRef.current.textContent;
                        else editorRef.current.textContent = editorRef.current.innerHTML;
                        setHtmlMode(!htmlMode);
                    }} title="View Source"><Code size={16} /></ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => setIsFullscreen(!isFullscreen)} title="Toggle Fullscreen">
                        {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                    </ToolbarButton>
                    <ToolbarButton darkMode={darkMode} onClick={() => execAction('removeFormat')} title="Clean Styles" className={darkMode ? 'text-red-300 hover:bg-red-950/60' : 'text-red-600 hover:bg-red-50'}><Eraser size={16} /></ToolbarButton>
                </ToolbarGroup>
            </div>
        </div>
    );
};

export default EditorToolbar;
