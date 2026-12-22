import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert, ExternalLink, Lock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ContentProtectionGuardProps {
  /** Retained for future admin toggle; protection stays active by default even for Admin so testing works immediately */
  isAdminOwner?: boolean;
  /** Optional explicit bypass flag (default false) */
  allowAdminBypass?: boolean;
  /** Optional toast callback to display subtle copyright reminder */
  showToast?: (msg: string) => void;
}

const OFFICIAL_PRODUCTION_URL = 'https://smartplan.pro.vn';
const COPYRIGHT_NOTICE_VI =
  '© Bản quyền phát triển thuộc về @HL PE SM2.0 — PE SMART PLAN 2.0. Nghiêm cấm sao chép hoặc nhân bản trái phép.';
const COPYRIGHT_NOTICE_EN =
  '© 2026 @HL PE SM2.0 — PE SMART PLAN 2.0. All rights reserved. Unauthorized copying or duplication is prohibited.';

/**
 * Verify whether the current hostname belongs to an authorized deployment of PE SMART PLAN 2.0
 * (official Vercel deployment, AI Studio preview, local dev, or packaged offline desktop/PWA runtime).
 */
function isAuthorizedRuntimeHost(): boolean {
  if (typeof window === 'undefined') return true;
  const protocol = (window.location.protocol || '').toLowerCase();
  if (protocol === 'file:' || protocol === 'app:' || protocol === 'capacitor:') {
    return true;
  }
  const host = (window.location.hostname || '').toLowerCase();
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local')
  ) {
    return true;
  }

  // Authorized official production & preview hosts for PE SMART PLAN 2.0
  const allowedExact = new Set([
    'smartplan.pro.vn',
    'www.smartplan.pro.vn',
    'pe.smartplan.pro.vn',
    'www.pe.smartplan.pro.vn',
    'giaoan2018.vercel.app',
    'pe-smart-planner.vercel.app',
    'smartplan-gdtc.vercel.app',
    'aistudio.google.com'
  ]);
  if (allowedExact.has(host)) return true;

  // Authorized Vercel preview deployments belonging specifically to this project
  if (
    (host.startsWith('giaoan2018-') ||
      host.startsWith('pe-smart-planner-') ||
      host.startsWith('smartplan-gdtc-')) &&
    host.endsWith('.vercel.app')
  ) {
    return true;
  }

  // Authorized AI Studio Cloud Run preview hosts
  if (
    host.endsWith('.run.app') ||
    host.endsWith('.aistudio.google.com') ||
    host.endsWith('.googleusercontent.com')
  ) {
    return true;
  }

  return false;
}

/**
 * Detect unauthorized third-party iframe embedding (clickjacking / mirror wrapper).
 * Always allows official AI Studio preview iframe and same-origin embedding.
 */
function isUnauthorizedIframeEmbed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.self === window.top) return false;
  } catch {
    // Cross-origin parent frame: check referrer allowlist
  }

  const ref = (document.referrer || '').toLowerCase();
  if (!ref) return false; // Some mobile/in-app webviews omit referrer; rely on CSP frame-ancestors

  try {
    const parentHost = new URL(ref).hostname.toLowerCase();
    if (
      parentHost === 'localhost' ||
      parentHost === '127.0.0.1' ||
      parentHost === 'smartplan.pro.vn' ||
      parentHost === 'www.smartplan.pro.vn' ||
      parentHost === 'pe.smartplan.pro.vn' ||
      parentHost === 'www.pe.smartplan.pro.vn' ||
      parentHost === 'giaoan2018.vercel.app' ||
      parentHost === 'pe-smart-planner.vercel.app' ||
      parentHost === 'aistudio.google.com' ||
      parentHost.endsWith('.aistudio.google.com') ||
      parentHost.endsWith('.googleusercontent.com') ||
      parentHost.endsWith('.run.app')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns true if the target element is an editable field or explicitly marked copy-allowed
 * so teachers can freely type, edit, and use the uppercase/lowercase toolbar without interruption.
 */
function isEditableOrCopyAllowedTarget(target: EventTarget | null): boolean {
  if (!target) return false;
  const el: HTMLElement | null =
    target instanceof HTMLElement
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;
  if (!el) return false;
  if (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  ) {
    return true;
  }
  return Boolean(
    el.closest(
      'input, textarea, select, [contenteditable="true"], [data-allow-copy="true"], [data-schedule-table="true"]'
    )
  );
}

export const ContentProtectionGuard: React.FC<ContentProtectionGuardProps> = ({
  isAdminOwner = false,
  allowAdminBypass = true,
  showToast
}) => {
  const { isEn, bi } = useLanguage();
  const [cloneBlockReason, setCloneBlockReason] = useState<'host' | 'iframe' | null>(null);
  const lastWarnAtRef = useRef<number>(0);
  const copyrightNoticeRef = useRef<string>(isEn ? COPYRIGHT_NOTICE_EN : COPYRIGHT_NOTICE_VI);
  copyrightNoticeRef.current = isEn ? COPYRIGHT_NOTICE_EN : COPYRIGHT_NOTICE_VI;

  // 1. Domain Lock + Anti-Unauthorized-Iframe Check + Console Ownership Warning
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isAuthorizedRuntimeHost()) {
      setCloneBlockReason('host');
      return;
    }

    if (isUnauthorizedIframeEmbed()) {
      setCloneBlockReason('iframe');
      return;
    }

    // Print clear copyright ownership warning in browser console
    try {
      console.log(
        isEn
          ? '%c⛔ STOP — PE SMART PLAN 2.0 COPYRIGHT'
          : '%c⛔ DỪNG LẠI — BẢN QUYỀN PE SMART PLAN 2.0',
        'color: #dc2626; font-size: 20px; font-weight: 800; text-shadow: 0 1px 0 #fee2e2;'
      );
      console.log(
        isEn
          ? '%cProtected software developed and copyrighted by @HL PE SM2.0. Unauthorized source copying, cloning, or redistribution is strictly prohibited.'
          : '%cSản phẩm bản quyền do @HL PE SM2.0 phát triển. Mọi hành vi sao chép mã nguồn, tải nhân bản (clone) hoặc khai thác trái phép đều vi phạm bản quyền.\nTrang chính thức: https://smartplan.pro.vn · https://pe.smartplan.pro.vn · https://giaoan2018.vercel.app · https://pe-smart-planner.vercel.app',
        'color: #0f172a; font-size: 13px; font-weight: 600;'
      );
    } catch {
      // ignore console errors
    }
  }, [isEn]);

  // 2. Client-side Anti-Select, Anti-Copy, Anti-Save-Page, Anti-Drag-Image, Anti-Right-Click & Anti-Inspect Guards
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    if (isAdminOwner && allowAdminBypass) {
      document.body.classList.remove('pe-protected-mode');
      return;
    }

    document.body.classList.add('pe-protected-mode');

    const notifyProtected = () => {
      const now = Date.now();
      if (now - lastWarnAtRef.current > 3500) {
        lastWarnAtRef.current = now;
        showToast?.(`🛡️ ${copyrightNoticeRef.current}`);
      }
    };

    const handleSelectStart = (e: Event) => {
      if (isEditableOrCopyAllowedTarget(e.target)) return;
      e.preventDefault();
    };

    const handleContextMenu = (e: MouseEvent) => {
      const targetEl =
        e.target instanceof HTMLElement
          ? e.target
          : e.target instanceof Node
            ? e.target.parentElement
            : null;
      if (targetEl?.closest('[data-custom-context-menu="true"]')) {
        return;
      }
      if (isEditableOrCopyAllowedTarget(e.target)) return;
      e.preventDefault();
      notifyProtected();
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableOrCopyAllowedTarget(e.target)) return;
      e.preventDefault();
      try {
        e.clipboardData?.setData('text/plain', copyrightNoticeRef.current);
      } catch {
        // ignore clipboard write failure
      }
      notifyProtected();
    };

    const handleDragStart = (e: DragEvent) => {
      if (isEditableOrCopyAllowedTarget(e.target)) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'IMG' || el.tagName === 'SVG' || el.tagName === 'A')) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = (e.key || '').toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Block F12 DevTools
      if (e.key === 'F12') {
        e.preventDefault();
        notifyProtected();
        return;
      }

      // Block DevTools shortcuts: Ctrl+Shift+I / J / C / K and Cmd+Opt+I / J / C
      if (
        (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k')) ||
        (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c'))
      ) {
        e.preventDefault();
        notifyProtected();
        return;
      }

      // Block View Source (Ctrl+U / Cmd+U) and Save Webpage HTML Clone (Ctrl+S / Cmd+S)
      if (ctrlOrMeta && (key === 'u' || key === 's')) {
        e.preventDefault();
        notifyProtected();
        return;
      }

      // Block Ctrl+C / Ctrl+X / Ctrl+A outside editable inputs
      if (ctrlOrMeta && !e.shiftKey && !e.altKey && (key === 'c' || key === 'x' || key === 'a')) {
        if (!isEditableOrCopyAllowedTarget(e.target)) {
          e.preventDefault();
          notifyProtected();
        }
      }
    };

    document.addEventListener('selectstart', handleSelectStart, true);
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('copy', handleCopyOrCut, true);
    document.addEventListener('cut', handleCopyOrCut, true);
    document.addEventListener('dragstart', handleDragStart, true);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.body.classList.remove('pe-protected-mode');
      document.removeEventListener('selectstart', handleSelectStart, true);
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('copy', handleCopyOrCut, true);
      document.removeEventListener('cut', handleCopyOrCut, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isAdminOwner, allowAdminBypass, showToast]);

  // 3. Unauthorized Clone / Mirror Lock Screen
  if (cloneBlockReason) {
    return (
      <div className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-5">
        <div className="max-w-md w-full bg-white rounded-2xl border-2 border-rose-300 shadow-2xl overflow-hidden text-center">
          <div className="bg-gradient-to-r from-rose-700 to-red-600 text-white px-6 py-5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 mx-auto flex items-center justify-center mb-3">
              <ShieldAlert className="w-7 h-7 text-amber-200" />
            </div>
            <h1 className="text-lg font-extrabold leading-snug">
              {bi('Cảnh Báo Bản Quyền PE SMART PLAN 2.0', 'PE SMART PLAN 2.0 Copyright Warning')}
            </h1>
            <p className="text-xs text-rose-100 mt-1">
              {cloneBlockReason === 'iframe'
                ? bi(
                    'Phát hiện nhúng website trái phép qua khung trang bên thứ ba',
                    'Unauthorized third-party iframe embedding detected'
                  )
                : bi(
                    'Tên miền hiện tại không phải trang chính thức của PE SMART PLAN 2.0',
                    'This domain is not an official PE SMART PLAN 2.0 address'
                  )}
            </p>
          </div>
          <div className="p-6 space-y-4 text-sm text-slate-700">
            <p className="leading-relaxed">
              {isEn ? (
                <>
                  <strong>PE SMART PLAN 2.0</strong> is protected educational software developed by <strong>@HL PE SM2.0</strong>. Unauthorized copying, cloning, or third-party embedding is not permitted.
                </>
              ) : (
                <>
                  Ứng dụng <strong>PE SMART PLAN 2.0</strong> là sản phẩm bản quyền do{' '}
                  <strong>@HL PE SM2.0</strong> phát triển. Mọi hình thức sao chép, nhân bản
                  (clone) hoặc nhúng trang trái phép đều không được phép hoạt động.
                </>
              )}
            </p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>
                {bi('Địa chỉ chính thức:', 'Official addresses:')}{' '}
                <strong>smartplan.pro.vn</strong> · <strong>pe.smartplan.pro.vn</strong> · <strong>giaoan2018.vercel.app</strong>
              </span>
            </div>
            <a
              href={OFFICIAL_PRODUCTION_URL}
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition"
            >
              <ExternalLink className="w-4 h-4" />
              <span>
                {bi(
                  'Chuyển tới trang chính thức PE SMART PLAN 2.0',
                  'Go to Official PE SMART PLAN 2.0 Site'
                )}
              </span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
