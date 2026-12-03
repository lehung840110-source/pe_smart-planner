import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext';
import { SeasonThemeProvider } from './contexts/SeasonThemeContext';
import { AppConfigProvider } from './contexts/AppConfigContext';
import {
  initEarlyPwaListeners,
  notifyPwaNeedRefresh,
  notifyPwaOfflineReady,
  setPwaUpdateHandler
} from './utils/pwaManager';
import './index.css';

// Capture beforeinstallprompt BEFORE React mounts so 1-click Install is never missed
initEarlyPwaListeners();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        notifyPwaNeedRefresh();
      },
      onOfflineReady() {
        notifyPwaOfflineReady();
      },
      onRegisterError(error) {
        console.warn('PWA service worker registration skipped:', error);
      },
    });
    setPwaUpdateHandler(updateSW);
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((reg) => {
          reg.unregister().catch(() => {});
        });
      })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(
  <SeasonThemeProvider>
    <AppConfigProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </AppConfigProvider>
  </SeasonThemeProvider>
);
