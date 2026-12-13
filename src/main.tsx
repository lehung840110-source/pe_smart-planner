import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext';
import { SeasonThemeProvider } from './contexts/SeasonThemeContext';
import { AppConfigProvider } from './contexts/AppConfigContext';
import { LanguageProvider } from './contexts/LanguageContext';
import {
  initEarlyPwaListeners,
  notifyPwaNeedRefresh,
  notifyPwaOfflineReady,
  setPwaUpdateHandler
} from './utils/pwaManager';
import './index.css';

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    const msg = error instanceof Error ? error.message : String(error || '');
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: unknown) {
    const msg = error instanceof Error ? error.message : String(error || '');
    const isStaleBundle =
      /reading 'useState'|reading 'useEffect'|reading 'useRef'|reading 'useContext'|Invalid hook call|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
        msg
      );
    if (isStaleBundle && typeof window !== 'undefined') {
      try {
        const lastReload = Number(window.sessionStorage.getItem('gdtc_auto_reload_ts') || '0');
        if (Date.now() - lastReload > 10000) {
          window.sessionStorage.setItem('gdtc_auto_reload_ts', String(Date.now()));
          window.location.reload();
        }
      } catch {
        // ignore storage errors
      }
    }
  }

  render() {
    if (this.state.hasError) {
      let isEnFallback = true;
      try {
        const params = new URLSearchParams(window.location.search);
        const urlLang = (params.get('lang') || '').toLowerCase();
        const savedLang = window.localStorage.getItem('pe_smartplan_lang_v1');
        isEnFallback = !(urlLang === 'vi' || (!urlLang && savedLang === 'vi'));
      } catch {
        // ignore storage errors
      }
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm space-y-4">
            <h1 className="text-lg font-extrabold text-slate-900">
              {isEnFallback
                ? 'PE SmartPlan has been updated'
                : 'Ứng dụng vừa được cập nhật phiên bản mới'}
            </h1>
            <p className="text-sm text-slate-600">
              {isEnFallback
                ? 'Please reload the page to load the latest workspace modules and interface.'
                : 'Vui lòng tải lại trang để đồng bộ đầy đủ dữ liệu và giao diện mới nhất.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold cursor-pointer"
            >
              {isEnFallback ? 'Reload Page Now' : 'Tải lại trang ngay'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Capture beforeinstallprompt BEFORE React mounts so 1-click Install is never missed
initEarlyPwaListeners();

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { name?: string; code?: string; message?: string } | undefined;
    const name = typeof reason?.name === 'string' ? reason.name : '';
    const code = typeof reason?.code === 'string' ? reason.code : '';
    const msg = typeof reason?.message === 'string' ? reason.message : String(reason || '');
    if (
      name === 'AbortError' ||
      code === 'ABORT_ERR' ||
      /\bAbortError\b|signal is aborted|The user aborted a request|The play\(\) request was interrupted/i.test(
        msg
      )
    ) {
      event.preventDefault();
      return;
    }
    if (
      code === 'auth/network-request-failed' ||
      msg.includes('auth/network-request-failed')
    ) {
      event.preventDefault();
      console.warn('Kết nối Firebase Auth tạm gián đoạn (auth/network-request-failed) — đã tự động bỏ qua lỗi nền.');
    }
  });
}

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
  <RootErrorBoundary>
    <LanguageProvider>
      <SeasonThemeProvider>
        <AppConfigProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </AppConfigProvider>
      </SeasonThemeProvider>
    </LanguageProvider>
  </RootErrorBoundary>
);
