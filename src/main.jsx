import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './theme-overrides.css';
import './insights.css';
import './pages.css';
import './analytics-charts.css';
import './product-refresh.css';
import './productivity.css';
import './celebration.css';
import './planner-enhancements.css';
import './recovery.css';
import './impeccable.css';
import './today-density.css';
import './site-chrome.css';
import './usability.css';
import './professional-workspace.css';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

import './workflow-ux.css';
import './study-workspace.css';
import '@fontsource-variable/geist/wght.css';
import './terminal-theme.css';
import './workspace-appearance.css';
import './plan-appearance.css';
