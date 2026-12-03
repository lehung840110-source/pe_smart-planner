import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext';
import { SeasonThemeProvider } from './contexts/SeasonThemeContext';
import { AppConfigProvider } from './contexts/AppConfigContext';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    registerSW({
      immediate: true,
      onRegisterError(error) {
        console.warn('PWA service worker registration skipped:', error);
      },
    });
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
