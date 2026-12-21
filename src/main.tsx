import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './i18n';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext';
import './index.css';

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    // Use non-intrusive registration (with registerType: 'prompt' in vite.config.ts)
    // so new service workers never force-reload an active match mid-game.
    registerSW({
      immediate: false,
      onRegisterError(error) {
        console.warn('PWA Service Worker registration skipped:', error);
      },
    });
  } else {
    // Clean up any previously installed dev service workers that could trigger unexpected reloads.
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const reg of registrations) {
          void reg.unregister();
        }
      })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <App />
  </AuthProvider>
);
