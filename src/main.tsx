import '@fontsource/fredoka/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { artUrl } from './game/engine/images';

createRoot(document.getElementById('root')!).render(<App />);

for (const n of ['bg_wood', 'bg_kitchen', 'bg_gingham'] as const) document.documentElement.style.setProperty(`--${n}`, `url("${artUrl(n)}")`);
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}); });
