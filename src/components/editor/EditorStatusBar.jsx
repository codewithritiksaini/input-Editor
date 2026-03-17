import React from 'react';
import { Check } from 'lucide-react';

const EditorStatusBar = ({ darkMode, isFullscreen, stats, htmlMode }) => {
    return (
        <div className={`px-4 md:px-6 py-2 border-t flex flex-wrap justify-between items-center gap-2 text-[11px] font-medium select-none ${darkMode ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-300 text-slate-500'} ${isFullscreen ? (darkMode ? 'md:px-8' : 'md:px-8') : ''}`}>
            <div className="flex items-center gap-3 md:gap-5">
                <span className="flex items-center gap-1.5">
                    <Check size={12} className="text-green-500" />
                    Ready
                </span>
                <span className="flex items-center gap-3 md:gap-4">
                    <span>Words: <b className="text-slate-700 dark:text-slate-200">{stats.words}</b></span>
                    <span className="hidden sm:block">Chars: <b className="text-slate-700 dark:text-slate-200">{stats.chars}</b></span>
                    <span className="hidden md:block">Read: <b className="text-slate-700 dark:text-slate-200">{stats.readingTime || 0}m</b></span>
                </span>
            </div>
            <div className="flex items-center gap-2">
                {darkMode && <span className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">Dark</span>}
                {htmlMode && <span className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">HTML</span>}
                {isFullscreen && <span className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700">Full</span>}
            </div>
        </div>
    );
};

export default EditorStatusBar;
