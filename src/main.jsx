/**
 * Точка входа React-приложения Knitly UI.
 *
 * Легаси-прототип в корне (app.js + index.html) продолжает работать отдельно:
 * этот вход живёт в ./src и собирается Vite-ом в ./dist без его участия.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App.jsx';
import './styles/index.css';

const container = document.getElementById('root');

if (!container) throw new Error('#root not found — проверь src/index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);