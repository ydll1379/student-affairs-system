import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const pathname = window.location.pathname.replace(/\/$/, '');
const mode = pathname.endsWith('/evaluation.html') ? 'comprehensive' : 'portal';

createRoot(document.getElementById('root')!).render(<App mode={mode} />);
