export type ClientDeviceType = 'desktop' | 'mobile' | 'tablet';

export interface ClientDeviceInfo {
  deviceType: ClientDeviceType;
  osName: string;
  browserName: string;
  deviceLabel: string;
  host: string;
}

export function detectClientDeviceInfo(): ClientDeviceInfo {
  if (typeof navigator === 'undefined') {
    return {
      deviceType: 'desktop',
      osName: 'Khác',
      browserName: 'Trình duyệt',
      deviceLabel: 'Máy tính · Trình duyệt',
      host: 'app'
    };
  }

  const ua = navigator.userAgent || '';
  const platform = (navigator as any).userAgentData?.platform || navigator.platform || '';
  const maxTouch = navigator.maxTouchPoints || 0;

  // Detect OS
  let osName = 'Khác';
  if (/iPhone|iPod/i.test(ua)) {
    osName = 'iPhone (iOS)';
  } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && maxTouch > 1)) {
    osName = 'iPad (iPadOS)';
  } else if (/Android/i.test(ua)) {
    osName = 'Android';
  } else if (/Windows NT/i.test(ua) || /Win/i.test(platform)) {
    osName = 'Windows';
  } else if (/Mac OS X|Macintosh/i.test(ua) || /Mac/i.test(platform)) {
    osName = 'macOS';
  } else if (/CrOS/i.test(ua)) {
    osName = 'ChromeOS';
  } else if (/Linux/i.test(ua)) {
    osName = 'Linux';
  }

  // Detect Device Type
  let deviceType: ClientDeviceType = 'desktop';
  const viewportWidth =
    typeof window !== 'undefined' ? Math.min(window.innerWidth || 9999, window.screen?.width || 9999) : 1280;
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Macintosh/i.test(ua) && maxTouch > 1)) {
    deviceType = 'tablet';
  } else if (/Android/i.test(ua) && !/Mobile/i.test(ua) && viewportWidth >= 768) {
    deviceType = 'tablet';
  } else if (
    /Mobi|iPhone|iPod|Android|Windows Phone|BlackBerry|Opera Mini|Zalo|FBAN|FBAV/i.test(ua) ||
    (maxTouch > 0 && viewportWidth <= 768)
  ) {
    deviceType = 'mobile';
    if (osName === 'Khác') {
      osName = 'Di động';
    }
  }

  // Detect Browser
  let browserName = 'Trình duyệt';
  if (/Zalo/i.test(ua)) {
    browserName = 'Zalo';
  } else if (/FBAN|FBAV/i.test(ua)) {
    browserName = 'Facebook';
  } else if (/coc_coc_browser/i.test(ua)) {
    browserName = 'Cốc Cốc';
  } else if (/EdgA?|Edge/i.test(ua)) {
    browserName = 'Edge';
  } else if (/OPR|Opera/i.test(ua)) {
    browserName = 'Opera';
  } else if (/SamsungBrowser/i.test(ua)) {
    browserName = 'Samsung Internet';
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browserName = 'Firefox';
  } else if (/CriOS|Chrome/i.test(ua) && !/Edg/i.test(ua)) {
    browserName = 'Chrome';
  } else if (/Safari/i.test(ua) && !/Chrome|CriOS/i.test(ua)) {
    browserName = 'Safari';
  }

  const typeLabel =
    deviceType === 'mobile'
      ? 'Điện thoại'
      : deviceType === 'tablet'
      ? 'Máy tính bảng'
      : 'Máy tính';

  const deviceLabel = `${typeLabel} · ${osName} · ${browserName}`;

  let host = 'app';
  try {
    const rawHost = window.location.hostname || '';
    if (rawHost.includes('ais-dev-') || rawHost.includes('ais-pre-')) {
      host = 'AI Studio';
    } else if (rawHost) {
      host = rawHost.slice(0, 100);
    }
  } catch {}

  return {
    deviceType,
    osName,
    browserName,
    deviceLabel: deviceLabel.slice(0, 120),
    host
  };
}
