import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import Editor from './components/Editor';
import './index.css';

const App = () => {
  const [value, setValue] = useState('');

  return (
    <div className="page">
      <main className="stage">
        <div className="editor-shell">
          <div className="shell-top">
            <span className="dot red" />
            <span className="dot yellow" />
            <span className="dot green" />
            <span className="shell-title">Editor Preview</span>
          </div>
          <div className="shell-body">
            <Editor
              value={value}
              onChange={setValue}
              placeholder="Start writing here… your ideas deserve a clean canvas."
            />
          </div>
        </div>
      </main>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
