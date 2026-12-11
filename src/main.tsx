import React from 'react';
import ReactDOM from 'react-dom/client';
import { initPwaUpdater } from './hooks/usePwaUpdate';
import App from './App';
import './index.css';

initPwaUpdater();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
