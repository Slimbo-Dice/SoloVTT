import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { db, loadImages } from './data/db';
import { useAppStore } from './state/store';

// Open local storage, then load images + boards before marking ready.
db.open()
  .then(async () => {
    try {
      const images = await loadImages();
      useAppStore.getState().setImages(images);
      await useAppStore.getState().bootBoards();
    } catch (e) {
      console.error('SoloVTT: failed to load saved boards', e);
    }
    useAppStore.getState().setDbReady(true);
  })
  .catch((e) => console.error('SoloVTT: failed to open local database', e));

// Register the service worker so the app installs and runs offline.
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
