import React from 'react';
import { X, AlertTriangle } from 'lucide-react';

const EditorModals = ({
    showHistorySlider,
    setShowHistorySlider,
    history,
    historyIndex,
    jumpToHistory,
    previewHistoryEntry,
    deleteHistoryEntry,
    showAccessibilityPanel,
    setShowAccessibilityPanel,
    accessibilityWarnings,
    showEmbedModal,
    setShowEmbedModal,
    embedType,
    setEmbedType,
    embedUrl,
    setEmbedUrl,
    insertEmbed,
    showHelp,
    setShowHelp,
    shortcuts,
}) => {
    return (
        <>
            {showHistorySlider && (
                <div className="fixed top-16 right-4 z-[200] w-80 max-h-[70vh] overflow-y-auto rounded-md border border-slate-300 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">Version History</span>
                        <button
                            onClick={() => setShowHistorySlider(false)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <div className="space-y-2">
                        {history.length === 0 && <div className="text-xs text-slate-500 dark:text-slate-400">No versions</div>}
                        {history.map((entry, i) => (
                            <div key={i} className={`p-2 rounded border ${i === historyIndex ? 'border-primary-500 bg-primary-50 dark:bg-[rgba(75,85,99,0.06)]' : 'border-transparent hover:border-slate-200'} flex items-start justify-between gap-2`}>
                                <div className="flex-1">
                                    <div className="text-xs text-slate-700 dark:text-slate-200 font-medium">Version {i + 1}</div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[220px] mt-1" dangerouslySetInnerHTML={{ __html: entry.html.replace(/<[^>]+>/g, '').slice(0, 120) }} />
                                    <div className="text-[10px] text-slate-400 mt-1">{new Date(entry.ts).toLocaleString()}</div>
                                </div>
                                <div className="flex flex-col gap-1 ml-2">
                                    <button onClick={() => previewHistoryEntry(i)} className="text-xs px-2 py-1 rounded border bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700">Preview</button>
                                    <button onClick={() => deleteHistoryEntry(i)} className="text-xs px-2 py-1 rounded border text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/30">Delete</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {showAccessibilityPanel && (
                <div className="absolute top-[110px] right-4 z-[200] w-80 rounded-md border border-slate-300 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex justify-between items-center mb-3">
                        <span className="flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-slate-100"><AlertTriangle size={14} /> Accessibility Check</span>
                        <button
                            onClick={() => setShowAccessibilityPanel(false)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                            <X size={16} />
                        </button>
                    </div>
                    {accessibilityWarnings.length > 0 ? (
                        <ul className="text-xs space-y-2">
                            {accessibilityWarnings.map((warn, i) => (
                                <li key={i} className="text-amber-700 dark:text-amber-300">⚠ {warn}</li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-xs text-emerald-700 dark:text-emerald-300">✓ No accessibility issues found.</p>
                    )}
                </div>
            )}

            {showEmbedModal && (
                <div className="fixed inset-0 z-[250] flex items-center justify-center bg-slate-950/45 p-4" onClick={() => setShowEmbedModal(false)}>
                    <div className="w-full max-w-md rounded-md border border-slate-300 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
                        <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Insert Media</h3>
                        <div className="flex gap-2 mb-4">
                            <button
                                className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
                                    embedType === 'youtube'
                                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                                onClick={() => setEmbedType('youtube')}
                            >YouTube</button>
                            <button
                                className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
                                    embedType === 'twitter'
                                        ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                                onClick={() => setEmbedType('twitter')}
                            >Twitter</button>
                        </div>
                        <input
                            type="text"
                            placeholder="Enter URL"
                            className="mb-4 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                            value={embedUrl}
                            onChange={(e) => setEmbedUrl(e.target.value)}
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setShowEmbedModal(false)}
                                className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={insertEmbed}
                                className="rounded border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                            >
                                Insert
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showHelp && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/35 p-4" onClick={() => setShowHelp(false)}>
                    <div className="w-full max-w-md rounded-md border border-slate-300 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Keyboard Shortcuts</h3>
                            <button
                                onClick={() => setShowHelp(false)}
                                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {shortcuts.map((item, i) => (
                                <div key={i} className="flex items-center justify-between border-b border-slate-200 py-1.5 dark:border-slate-800">
                                    <span className="rounded border border-slate-300 bg-slate-100 px-2 py-1 text-xs font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{item.keys}</span>
                                    <span className="text-xs text-slate-600 dark:text-slate-400">{item.desc}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default EditorModals;
