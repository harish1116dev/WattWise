// src/main.tsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app.tsx';
// Assuming you have a CSS file for Tailwind styles
import './index.css'; 

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);