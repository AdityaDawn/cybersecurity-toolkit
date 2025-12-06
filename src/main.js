import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/main.css';
import { App } from './App.jsx';

const rootElement = document.getElementById('app');

if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    React.createElement(
      React.StrictMode,
      null,
      React.createElement(App),
    ),
  );
} else {
  // Fallback in case the mount node is missing
  // eslint-disable-next-line no-console
  console.error('Root element #app not found');
}
