import React from 'react';
import { X } from 'lucide-react';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { SOUND_TRACKS } from '../utils/ambientSoundEngine';

/** Lightweight floating bar shown ONLY while relaxation audio is actively playing across tabs */
export const FloatingMiniAudioBar: React.FC<{
  onOpenLounge: () => void;
}> = React.memo(({ onOpenLounge }) => {
  const { activeSoundTrack, customTrackTitle, stopSoundTrack } = useSeasonTheme();
  const { isEn, bi } = useLanguage();

  if (!activeSoundTrack) return null;
  const meta = SOUND_TRACKS.find((t) => t.id === activeSoundTrack);
  const displayTitle =
    activeSoundTrack === 'custom_file' && customTrackTitle
      ? customTrackTitle
      : (isEn ? meta?.titleEn : meta?.title) || bi('Nhạc nền thư giãn', 'Focus Background Music');

  return (
    <div className="fixed bottom-[76px] md:bottom-5 left-3 md:left-5 z-40 no-print">
      <div className="bg-slate-900/95 text-white border border-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl px-3.5 py-2 flex items-center gap-3">
        {meta?.coverImage ? (
          <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/20 shrink-0 bg-slate-800">
            <img
              src={meta.coverImage}
              alt={displayTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ) : null}
        <div className="flex items-end gap-0.5 h-4 shrink-0">
          <span className="w-1 h-4 bg-emerald-400 rounded-full audio-eq-bar" />
          <span
            className="w-1 h-3 bg-emerald-300 rounded-full audio-eq-bar"
            style={{ animationDelay: '0.18s' }}
          />
          <span
            className="w-1 h-4 bg-emerald-400 rounded-full audio-eq-bar"
            style={{ animationDelay: '0.36s' }}
          />
        </div>
        <button
          type="button"
          onClick={onOpenLounge}
          className="text-left min-w-0 cursor-pointer hover:opacity-90"
        >
          <p className="text-xs font-extrabold leading-tight max-w-[180px] truncate">
            {displayTitle}
          </p>
          <p className="text-[10.5px] text-white/75 leading-tight">
            {bi('Bấm để mở Góc Giải Trí', 'Click to open Relax Lounge')}
          </p>
        </button>
        <button
          type="button"
          onClick={stopSoundTrack}
          className="min-h-[30px] min-w-[30px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
          title={bi('Tắt nhạc nền', 'Stop music')}
          aria-label={bi('Tắt nhạc nền', 'Stop music')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});
FloatingMiniAudioBar.displayName = 'FloatingMiniAudioBar';
