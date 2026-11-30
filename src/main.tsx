import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext';
import { SeasonThemeProvider } from './contexts/SeasonThemeContext';
import { AppConfigProvider } from './contexts/AppConfigContext';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('PWA service worker registration skipped:', error);
    },
  });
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
