import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {registerServiceWorkerSafely} from './utils/registerPwa.ts';

void registerServiceWorkerSafely();

createRoot(document.getElementById('root')!).render(<App />);
