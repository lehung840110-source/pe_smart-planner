import React, { useEffect, useMemo, useState } from 'react';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';
import { getPerformanceMode, PERFORMANCE_MODE_CHANGED_EVENT } from '../utils/performanceBooster';

interface ParticleSpec {
  id: number;
  leftPercent: number;
  topPercent: number;
  size: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
}

export const SeasonalParticlesOverlay: React.FC = React.memo(() => {
  const { season, effectsEnabled } = useSeasonTheme();
  const [isTurboMode, setIsTurboMode] = useState<boolean>(() => getPerformanceMode() === 'turbo');

  useEffect(() => {
    const syncPerf = () => setIsTurboMode(getPerformanceMode() === 'turbo');
    window.addEventListener(PERFORMANCE_MODE_CHANGED_EVENT, syncPerf);
    return () => window.removeEventListener(PERFORMANCE_MODE_CHANGED_EVENT, syncPerf);
  }, []);

  const shouldSkipParticles = useMemo(() => {
    if (isTurboMode) return true;
    if (typeof window === 'undefined') return true;
    if (window.innerWidth < 768) return true;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return false;
  }, [isTurboMode]);

  const particles = useMemo<ParticleSpec[]>(() => {
    if (shouldSkipParticles) return [];
    const count = 8;
    return Array.from({ length: count }, (_, idx) => {
      const seed = (idx * 37 + 13) % 100;
      return {
        id: idx,
        leftPercent: 6 + ((idx * 11.2 + (seed % 5)) % 88),
        topPercent: 12 + ((idx * 17) % 72),
        size: 11 + (idx % 4) * 3,
        durationSec: 13 + (idx % 5) * 3,
        delaySec: -(idx * 1.6),
        driftPx: (idx % 2 === 0 ? 1 : -1) * (16 + (idx % 4) * 8),
      };
    });
  }, [shouldSkipParticles]);

  if (!effectsEnabled || shouldSkipParticles) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-10 pointer-events-none overflow-hidden no-print select-none"
      style={{ contain: 'strict' }}
    >
      {particles.map((p) => {
        if (season === 'ha') {
          return (
            <div
              key={p.id}
              className="season-particle-mote absolute rounded-full"
              style={
                {
                  left: `${p.leftPercent}%`,
                  top: `${p.topPercent}%`,
                  width: `${p.size * 1.4}px`,
                  height: `${p.size * 1.4}px`,
                  background:
                    'radial-gradient(circle, rgba(251, 191, 36, 0.55) 0%, rgba(251, 191, 36, 0) 70%)',
                  animationDuration: `${p.durationSec * 0.55}s`,
                  animationDelay: `${p.delaySec}s`,
                  '--drift-x': `${p.driftPx}px`,
                } as React.CSSProperties
              }
            />
          );
        }

        return (
          <div
            key={p.id}
            className="season-particle-fall absolute top-0"
            style={
              {
                left: `${p.leftPercent}%`,
                animationDuration: `${p.durationSec}s`,
                animationDelay: `${p.delaySec}s`,
                '--drift-x': `${p.driftPx}px`,
              } as React.CSSProperties
            }
          >
            {season === 'xuan' && (
              <svg
                width={p.size}
                height={p.size}
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M12 2C9.5 6.5 5 9 5 14C5 18 8.2 21 12 21C15.8 21 19 18 19 14C19 9 14.5 6.5 12 2Z"
                  fill="#F472B6"
                  fillOpacity="0.62"
                />
                <path
                  d="M12 4C11 8 8.5 11.5 9.2 16.5"
                  stroke="#FDA4AF"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
            )}

            {season === 'thu' && (
              <svg
                width={p.size * 1.15}
                height={p.size * 1.15}
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M12 2L14.5 7.5L20 6.5L16.5 11.5L21 15L15 16L13 21H11L9 16L3 15L7.5 11.5L4 6.5L9.5 7.5L12 2Z"
                  fill={p.id % 2 === 0 ? '#EA580C' : '#D97706'}
                  fillOpacity="0.58"
                />
              </svg>
            )}

            {season === 'dong' && (
              <svg
                width={p.size}
                height={p.size}
                viewBox="0 0 24 24"
                fill="none"
              >
                <g stroke="#818CF8" strokeOpacity="0.58" strokeWidth="1.8" strokeLinecap="round">
                  <line x1="12" y1="3" x2="12" y2="21" />
                  <line x1="4.2" y1="7.5" x2="19.8" y2="16.5" />
                  <line x1="19.8" y1="7.5" x2="4.2" y2="16.5" />
                </g>
                <circle cx="12" cy="12" r="2.2" fill="#93C5FD" fillOpacity="0.65" />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
});
SeasonalParticlesOverlay.displayName = 'SeasonalParticlesOverlay';
