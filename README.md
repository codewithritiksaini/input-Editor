# Editor

React based rich text editor component package.

## Folder Structure

- `src/components/Editor.jsx` → main editor component
- `src/index.js` → package entry export
- `dist/` → build output
- `examples/` → usage examples

## Install

```bash
npm install
```

## Build Package

```bash
npm run build
```

## Usage

```jsx
import React, { useState } from 'react';
import Editor from 'editor-package';

function App() {
  const [value, setValue] = useState('');

  return <Editor value={value} onChange={setValue} />;
}

export default App;
```
