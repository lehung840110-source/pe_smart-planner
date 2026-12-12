import React from 'react';
import { Music2, Play, Pause, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';
import {
  FEATURED_RELAX_TRACK_ID,
  SOUND_TRACKS,
  SoundTrackId,
} from '../utils/ambientSoundEngine';

interface RelaxMusicInlineBarProps {
  variant?: 'intro' | 'workspace';
  contextLabel?: string;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
}

export const RelaxMusicInlineBar: React.FC<RelaxMusicInlineBarProps> = ({
  variant = 'workspace',
  contextLabel,
  onOpenRelaxLounge,
}) => {
  const {
    activeSoundTrack,
    customTrackTitle,
    soundVolume,
    playSoundTrack,
    stopSoundTrack,
    setSoundVolume,
  } = useSeasonTheme();

  const isPlaying = Boolean(activeSoundTrack);
  const selectedTrackId: SoundTrackId = activeSoundTrack || FEATURED_RELAX_TRACK_ID;
  const activeMeta = SOUND_TRACKS.find((t) => t.id === selectedTrackId);
  const displayTrackTitle =
    selectedTrackId === 'custom_file' && customTrackTitle
      ? customTrackTitle
      : activeMeta?.title || 'Nhạc Mẫu PE SmartPlan (Thư Giãn Soạn Bài)';

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopSoundTrack();
    } else {
      playSoundTrack(FEATURED_RELAX_TRACK_ID);
    }
  };

  const handleSelectTrack = (nextId: SoundTrackId) => {
    playSoundTrack(nextId);
  };

  if (variant === 'intro') {
    return (
      <section className="bg-gradient-to-r from-emerald-50 via-teal-50/70 to-sky-50 border border-emerald-200/90 rounded-2xl px-4 py-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs transition cursor-pointer ${
              isPlaying
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-white hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-300'
            }`}
            title={isPlaying ? 'Tạm dừng nhạc thư giãn' : 'Phát nhạc mẫu thư giãn PE SmartPlan'}
            aria-label={isPlaying ? 'Tạm dừng nhạc thư giãn' : 'Phát nhạc mẫu thư giãn PE SmartPlan'}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-800 uppercase tracking-wide">
                <Music2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Góc Giải Trí &amp; Nhạc Thư Giãn Giáo Viên</span>
              </span>
              {isPlaying && (
                <span className="inline-flex items-end gap-0.5 h-3">
                  <span className="w-1 h-3 bg-emerald-600 rounded-full audio-eq-bar" />
                  <span
                    className="w-1 h-2 bg-emerald-500 rounded-full audio-eq-bar"
                    style={{ animationDelay: '0.18s' }}
                  />
                  <span
                    className="w-1 h-3 bg-emerald-600 rounded-full audio-eq-bar"
                    style={{ animationDelay: '0.36s' }}
                  />
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-900 truncate mt-0.5">
              {displayTrackTitle}
            </p>
            <p className="text-[11px] text-slate-600">
              {contextLabel ||
                'Bật nhẹ giai điệu thư giãn khi khám phá tính năng hoặc chuyển sang soạn giáo án ở Tab 5 & Tab 6.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedTrackId === 'custom_file' ? FEATURED_RELAX_TRACK_ID : selectedTrackId}
            onChange={(e) => handleSelectTrack(e.target.value as SoundTrackId)}
            aria-label="Chọn bản nhạc thư giãn"
            className="bg-white border border-emerald-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 max-w-[230px] focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {SOUND_TRACKS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 bg-white border border-emerald-200 rounded-xl px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => setSoundVolume(soundVolume > 0 ? 0 : 0.4)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
              title={soundVolume === 0 ? 'Bật âm lượng' : 'Tắt tiếng'}
              aria-label={soundVolume === 0 ? 'Bật âm lượng' : 'Tắt tiếng'}
            >
              {soundVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(soundVolume * 100)}
              onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
              aria-label="Âm lượng nhạc thư giãn"
              className="w-20 accent-emerald-600 cursor-pointer"
            />
          </div>

          {onOpenRelaxLounge && (
            <button
              type="button"
              onClick={() => onOpenRelaxLounge('audio')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Góc Thư Giãn</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="bg-gradient-to-r from-emerald-50/90 via-white to-sky-50/80 px-3.5 py-2 rounded-2xl border border-emerald-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={handleTogglePlay}
          className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
            isPlaying
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
              : 'bg-white hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-300'
          }`}
          title={isPlaying ? 'Tạm dừng nhạc nền thư giãn' : 'Phát nhạc mẫu thư giãn khi soạn bài'}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlaying ? 'Đang phát nhạc' : 'Nghe nhạc thư giãn'}</span>
        </button>

        <div className="min-w-0 flex items-center gap-2">
          {isPlaying && (
            <div className="flex items-end gap-0.5 h-3.5 shrink-0">
              <span className="w-1 h-3.5 bg-emerald-600 rounded-full audio-eq-bar" />
              <span
                className="w-1 h-2.5 bg-emerald-500 rounded-full audio-eq-bar"
                style={{ animationDelay: '0.18s' }}
              />
              <span
                className="w-1 h-3.5 bg-emerald-600 rounded-full audio-eq-bar"
                style={{ animationDelay: '0.36s' }}
              />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate max-w-[230px] sm:max-w-[320px]">
              {displayTrackTitle}
            </p>
            {contextLabel && (
              <p className="text-[10.5px] text-slate-500 truncate hidden sm:block">
                {contextLabel}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        <select
          value={selectedTrackId === 'custom_file' ? FEATURED_RELAX_TRACK_ID : selectedTrackId}
          onChange={(e) => handleSelectTrack(e.target.value as SoundTrackId)}
          aria-label="Chọn bản nhạc thư giãn khi soạn bài"
          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 max-w-[180px] focus:outline-none focus:border-emerald-500 cursor-pointer"
        >
          {SOUND_TRACKS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
          <button
            type="button"
            onClick={() => setSoundVolume(soundVolume > 0 ? 0 : 0.4)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
            title={soundVolume === 0 ? 'Bật âm lượng' : 'Tắt tiếng'}
            aria-label={soundVolume === 0 ? 'Bật âm lượng' : 'Tắt tiếng'}
          >
            {soundVolume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(soundVolume * 100)}
            onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
            aria-label="Điều chỉnh âm lượng nhạc thư giãn"
            className="w-16 accent-emerald-600 cursor-pointer"
          />
        </div>

        {onOpenRelaxLounge && (
          <button
            type="button"
            onClick={() => onOpenRelaxLounge('audio')}
            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
            title="Mở Góc Thư Giãn đầy đủ (thở sâu, giãn cơ 60s, mở nhạc riêng từ máy)"
          >
            <Music2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Góc Thư Giãn</span>
          </button>
        )}
      </div>
    </div>
  );
};
