import React from 'react';
import { X } from 'lucide-react';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';
import { SOUND_TRACKS } from '../utils/ambientSoundEngine';

/** Lightweight floating bar shown ONLY while relaxation audio is actively playing across tabs */
export const FloatingMiniAudioBar: React.FC<{
  onOpenLounge: () => void;
}> = React.memo(({ onOpenLounge }) => {
  const { activeSoundTrack, customTrackTitle, stopSoundTrack } = useSeasonTheme();

  if (!activeSoundTrack) return null;
  const meta = SOUND_TRACKS.find((t) => t.id === activeSoundTrack);
  const displayTitle =
    activeSoundTrack === 'custom_file' && customTrackTitle
      ? customTrackTitle
      : meta?.title || 'Nhạc nền thư giãn';

  return (
    <div className="fixed bottom-[76px] md:bottom-5 left-3 md:left-5 z-40 no-print">
      <div className="bg-blue-950/95 text-white border border-blue-700/60 backdrop-blur-md rounded-2xl shadow-xl px-3.5 py-2 flex items-center gap-3">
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
          <p className="text-xs font-extrabold leading-tight max-w-[170px] truncate">
            {displayTitle}
          </p>
          <p className="text-[10.5px] text-white/75 leading-tight">Bấm để mở Góc Thư Giãn</p>
        </button>
        <button
          type="button"
          onClick={stopSoundTrack}
          className="min-h-[30px] min-w-[30px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
          title="Tắt nhạc nền"
          aria-label="Tắt nhạc nền"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});
FloatingMiniAudioBar.displayName = 'FloatingMiniAudioBar';
