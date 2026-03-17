import React from 'react';
import { GripVertical, Trash2 } from 'lucide-react';
import { EDITOR_STYLES } from './editorStyles';

const EditorCanvas = ({
    darkMode,
    isFullscreen,
    editorFrameRef,
    editorRef,
    htmlMode,
    handleInput,
    handleCopy,
    handleCut,
    handlePaste,
    handleKeyboard,
    setIsFocused,
    detectTable,
    isEditorEmpty,
    placeholder,
    isFocused,
    resizing,
    moving,
    alignmentGuides,
    activeTableCell,
    tableCellBox,
    showTableTools,
    startTableAxisResize,
    selectedElement,
    canResizeSelectedElement,
    selectionBox,
    resizeOverlayRef,
    startResize,
    startMove,
    cropSelectedImage,
    deleteSelectedElement,
}) => {
    return (
        <>
            <div className={`flex-1 flex flex-col overflow-hidden relative ${darkMode ? 'bg-slate-950' : 'bg-slate-50'} ${isFullscreen ? (darkMode ? 'p-4 md:p-8 bg-slate-950' : 'p-4 md:p-8 bg-slate-100') : ''}`}>
                <div ref={editorFrameRef} className={`relative flex-1 flex flex-col ${isFullscreen ? (darkMode ? 'max-w-6xl mx-auto w-full bg-slate-950 border border-slate-800 shadow-sm rounded-md' : 'max-w-6xl mx-auto w-full bg-white border border-slate-300 shadow-sm rounded-md') : ''}`}>
                    <div
                        ref={editorRef}
                        contentEditable={!htmlMode}
                        onInput={handleInput}
                        onCopy={handleCopy}
                        onCut={handleCut}
                        onPaste={handlePaste}
                        onKeyDown={handleKeyboard}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => {
                            setIsFocused(false);
                            handleInput();
                        }}
                        onMouseUp={() => {
                            handleInput();
                            detectTable();
                        }}
                        onKeyUp={handleKeyboard}
                        spellCheck={!htmlMode}
                        suppressContentEditableWarning
                        aria-label="Rich text editor"
                        className={`editor-content flex-1 p-4 md:p-8 outline-none text-[14px] md:text-[15px] leading-[1.7] overflow-auto custom-content-styles ${darkMode ? 'text-slate-100 bg-slate-950' : 'text-slate-900 bg-white'} ${htmlMode ? 'font-mono text-[13px] bg-slate-950 text-slate-100 p-4 md:p-6' : ''}`}
                        style={{ whiteSpace: htmlMode ? 'pre-wrap' : 'normal', minHeight: isFullscreen ? 'calc(100vh - 220px)' : '420px' }}
                    ></div>

                    {isEditorEmpty && !htmlMode && (
                        <div className={`absolute top-4 left-4 md:top-8 md:left-8 pointer-events-none select-none text-sm md:text-[15px] transition-opacity ${isFocused ? 'opacity-40' : 'opacity-100'} ${darkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                            {placeholder}
                        </div>
                    )}

                    {alignmentGuides.map((guide, index) => (
                        <div
                            key={`${guide.orientation}-${Math.round(guide.position)}-${index}`}
                            className="absolute pointer-events-none z-[58]"
                            style={guide.orientation === 'vertical'
                                ? {
                                    left: guide.position,
                                    top: 0,
                                    bottom: 0,
                                    width: '1px',
                                    background: 'rgba(59, 130, 246, 0.75)',
                                }
                                : {
                                    top: guide.position,
                                    left: 0,
                                    right: 0,
                                    height: '1px',
                                    background: 'rgba(59, 130, 246, 0.75)',
                                }}
                        >
                            <span
                                className="absolute rounded-sm bg-slate-700 px-1.5 py-0.5 text-[9px] font-medium text-white"
                                style={guide.orientation === 'vertical'
                                    ? { top: 8, left: 8 }
                                    : { top: -10, left: 8 }}
                            >
                                {guide.label || 'Align'}
                            </span>
                        </div>
                    ))}

                    {activeTableCell && tableCellBox && showTableTools && !htmlMode && (
                        <div
                            className="absolute pointer-events-none z-[55]"
                            style={{
                                left: tableCellBox.left,
                                top: tableCellBox.top,
                                width: tableCellBox.width,
                                height: tableCellBox.height,
                                transition: resizing ? 'none' : 'all 0.1s',
                            }}
                        >
                            <div className="absolute inset-0 border border-blue-500/70"></div>
                            <div
                                onMouseDown={(e) => startTableAxisResize(e, 'col')}
                                className="absolute top-0 right-[-5px] h-full w-2.5 cursor-col-resize pointer-events-auto"
                                title="Drag to resize column"
                            >
                                <div className="absolute top-1/2 right-[1px] -translate-y-1/2 h-7 w-1 bg-blue-600"></div>
                            </div>
                            <div
                                onMouseDown={(e) => startTableAxisResize(e, 'row')}
                                className="absolute left-0 bottom-[-5px] w-full h-2.5 cursor-row-resize pointer-events-auto"
                                title="Drag to resize row"
                            >
                                <div className="absolute left-1/2 bottom-[1px] -translate-x-1/2 h-1 w-7 bg-blue-600"></div>
                            </div>
                        </div>
                    )}

                    {selectedElement && selectionBox && !htmlMode && (
                        <div
                            ref={resizeOverlayRef}
                            className="absolute pointer-events-none border border-blue-600 z-[50]"
                            style={{
                                left: selectionBox.left,
                                top: selectionBox.top,
                                width: selectionBox.width,
                                height: selectionBox.height,
                                transition: resizing || moving ? 'none' : 'all 0.1s'
                            }}
                        >
                            {canResizeSelectedElement && (
                                <>
                                    <div onMouseDown={(e) => startResize(e, 'ne')} className="absolute top-[-4px] right-[-4px] w-2.5 h-2.5 bg-blue-600 cursor-ne-resize pointer-events-auto border border-white"></div>
                                    <div onMouseDown={(e) => startResize(e, 'nw')} className="absolute top-[-4px] left-[-4px] w-2.5 h-2.5 bg-blue-600 cursor-nw-resize pointer-events-auto border border-white"></div>
                                    <div onMouseDown={(e) => startResize(e, 'se')} className="absolute bottom-[-4px] right-[-4px] w-2.5 h-2.5 bg-blue-600 cursor-se-resize pointer-events-auto border border-white"></div>
                                    <div onMouseDown={(e) => startResize(e, 'sw')} className="absolute bottom-[-4px] left-[-4px] w-2.5 h-2.5 bg-blue-600 cursor-sw-resize pointer-events-auto border border-white"></div>
                                    <div onMouseDown={(e) => startResize(e, 'e')} className="absolute top-1/2 right-[-4px] -translate-y-1/2 w-2 h-5 bg-blue-600 cursor-e-resize pointer-events-auto border border-white"></div>
                                </>
                            )}

                            <div className="absolute top-[-28px] left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-800 text-white text-[10px] font-medium rounded-sm shadow-sm pointer-events-auto flex items-center gap-2">
                                <button onMouseDown={startMove} className="hover:text-slate-200 cursor-grab active:cursor-grabbing" title="Move element inside parent">
                                    <GripVertical size={12} />
                                </button>
                                {selectedElement instanceof HTMLImageElement && (
                                    <button onClick={cropSelectedImage} className="hover:text-slate-200">Crop</button>
                                )}
                                <button onClick={deleteSelectedElement} className="hover:text-red-300"><Trash2 size={12} /></button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <style>{EDITOR_STYLES}</style>
        </>
    );
};

export default EditorCanvas;
