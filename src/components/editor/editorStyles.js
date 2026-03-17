export const EDITOR_STYLES = `
                .editor-resizable-group {
                    position: relative;
                    display: block;
                    max-width: 100%;
                    overflow: hidden;
                }
                .editor-resizable-group-content {
                    display: flow-root;
                    transform-origin: top left;
                    will-change: transform;
                }
                .editor-resizable-group-content > * {
                    max-width: 100%;
                }
                .editor-image-crop-frame {
                    position: relative;
                    display: block;
                    max-width: 100%;
                    overflow: hidden;
                }
                .editor-image-crop-frame img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    margin: 0;
                    display: block;
                }
                .editor-content table {
                    width: 100%;
                    display: table;
                    border-collapse: collapse;
                    margin: 1.25rem 0;
                    background: transparent;
                    position: relative;
                    table-layout: auto;
                }
                .editor-content td, .editor-content th {
                    border: 1px solid #cbd5e1;
                    padding: 0.75rem 0.875rem;
                    min-width: 80px;
                    transition: background 0.2s;
                    position: relative;
                    overflow: hidden;
                    white-space: normal;
                    overflow-wrap: anywhere;
                    word-break: break-word;
                    vertical-align: top;
                }
                .dark .editor-content td, .dark .editor-content th {
                    border-color: #334155;
                }
                .editor-content tr:hover td { background-color: rgba(241, 245, 249, 0.75); }
                .dark .editor-content tr:hover td { background-color: rgba(30, 41, 59, 0.8); }
                .editor-content h1 { font-size: 1.75rem; font-weight: 700; line-height: 1.3; margin-bottom: 1rem; color: #0f172a; }
                .dark .editor-content h1 { color: #f8fafc; }
                .editor-content h2 { font-size: 1.375rem; font-weight: 700; line-height: 1.35; margin-bottom: 0.875rem; color: #1e293b; }
                .dark .editor-content h2 { color: #e2e8f0; }
                .editor-content h3 { font-size: 1.125rem; font-weight: 600; line-height: 1.4; margin-bottom: 0.75rem; color: #334155; }
                .dark .editor-content h3 { color: #cbd5e1; }
                .editor-content p { margin-bottom: 1rem; }
                .editor-content ul { list-style-type: disc; margin-left: 1.5rem; margin-bottom: 1rem; }
                .editor-content ol { list-style-type: decimal; margin-left: 1.5rem; margin-bottom: 1rem; }
                .editor-content blockquote { 
                    border-left: 3px solid #94a3b8; 
                    padding-left: 1rem; 
                    margin: 1rem 0; 
                    color: #475569;
                    background: #f8fafc;
                }
                .dark .editor-content blockquote { color: #cbd5e1; background: rgba(15, 23, 42, 0.75); }
                .editor-content pre {
                    background: #0f172a;
                    color: #e2e8f0;
                    padding: 0.875rem 1rem;
                    border-radius: 0.375rem;
                    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
                    overflow-x: auto;
                }
                .editor-content hr {
                    margin: 1.5rem 0;
                    border: 0;
                    border-top: 1px solid #cbd5e1;
                }
                .dark .editor-content hr { border-top-color: #334155; }
                .editor-content img { 
                    max-width: 100%; 
                    height: auto; 
                    border-radius: 0.375rem; 
                    margin: 1.25rem 0; 
                    display: inline-block; 
                    cursor: pointer; 
                    border: 1px solid #cbd5e1;
                }
                .dark .editor-content img { border-color: #334155; }
                .editor-content a { color: #2563eb; text-decoration: underline; text-underline-offset: 2px; font-weight: 500; }
                .dark .editor-content a { color: #60a5fa; }
                
                .editor-content {
                    scrollbar-width: thin;
                    scrollbar-color: #cbd5e1 transparent;
                    caret-color: var(--primary-color);
                }

                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
                
                .editor-content::-webkit-scrollbar { width: 6px; height: 6px; }
                .editor-content::-webkit-scrollbar-track { background: transparent; }
                .editor-content::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 6px; }
                .editor-content::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
                
                @media (max-width: 768px) {
                    .editor-content { padding: 1rem !important; font-size: 14px !important; line-height: 1.6 !important; }
                    .editor-content h1 { font-size: 1.5rem !important; margin-bottom: 0.75rem !important; }
                    .editor-content h2 { font-size: 1.25rem !important; margin-bottom: 0.75rem !important; }
                    .editor-content h3 { font-size: 1.1rem !important; margin-bottom: 0.75rem !important; }
                }

                @media (max-width: 640px) {
                    .editor-content { padding: 0.875rem !important; font-size: 14px !important; }
                }
`;
