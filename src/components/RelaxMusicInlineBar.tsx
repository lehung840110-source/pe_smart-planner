import React, { useState, useCallback } from 'react';
import { Music2, Play, Pause, Volume2, VolumeX, Sparkles, Film, EyeOff, Eye } from 'lucide-react';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  FEATURED_RELAX_TRACK_ID,
  OFFICIAL_THEME_SONG,
  SOUND_TRACKS,
  SoundTrackId,
} from '../utils/ambientSoundEngine';

interface RelaxMusicInlineBarProps {
  variant?: 'intro' | 'workspace';
  contextLabel?: string;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
}

const getStorageKey = (variant: 'intro' | 'workspace') =>
  `pe_smartplan_inline_music_hidden_${variant}_v1`;

export const RelaxMusicInlineBar: React.FC<RelaxMusicInlineBarProps> = ({
  variant = 'workspace',
  contextLabel,
  onOpenRelaxLounge,
}) => {
  const { isEn, bi } = useLanguage();
  const {
    activeSoundTrack,
    customTrackTitle,
    soundVolume,
    playSoundTrack,
    stopSoundTrack,
    setSoundVolume,
  } = useSeasonTheme();

  const [isHidden, setIsHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(getStorageKey(variant)) === '1';
    } catch {
      return false;
    }
  });

  const toggleHidden = useCallback(
    (next: boolean) => {
      setIsHidden(next);
      try {
        window.localStorage.setItem(getStorageKey(variant), next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    },
    [variant]
  );

  const isPlaying = Boolean(activeSoundTrack);
  const selectedTrackId: SoundTrackId = activeSoundTrack || FEATURED_RELAX_TRACK_ID;
  const activeMeta = SOUND_TRACKS.find((t) => t.id === selectedTrackId);
  const coverImage =
    activeMeta?.coverImage ||
    (selectedTrackId === FEATURED_RELAX_TRACK_ID ? OFFICIAL_THEME_SONG.coverImage : undefined);
  const displayTrackTitle =
    selectedTrackId === 'custom_file' && customTrackTitle
      ? customTrackTitle
      : (isEn ? activeMeta?.titleEn : activeMeta?.title) ||
        bi('SmartPlan Ơi (Ca Khúc Chủ Đề Chính Thức)', 'SmartPlan Ơi (Official App Theme Song)');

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

  if (isHidden) {
    return (
      <div className="flex items-center justify-end no-print">
        <button
          type="button"
          onClick={() => toggleHidden(false)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-emerald-800 shadow-2xs transition cursor-pointer whitespace-nowrap"
          title={bi('Hiện lại thanh chơi nhạc SmartPlan Ơi', 'Show music player bar')}
        >
          <Music2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            {isPlaying
              ? bi('Đang phát nhạc · Hiện thanh nhạc', 'Playing · Show Music Bar')
              : bi('Hiện thanh chơi nhạc', 'Show Music Bar')}
          </span>
          <Eye className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    );
  }

  if (variant === 'intro') {
    return (
      <section className="bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`relative w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center shrink-0 shadow-2xs transition cursor-pointer ${
              coverImage
                ? 'border border-slate-200 bg-slate-900 group'
                : isPlaying
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200'
            }`}
            title={
              isPlaying
                ? bi('Tạm dừng nhạc thư giãn', 'Pause focus music')
                : bi('Phát ca khúc chủ đề SmartPlan Ơi', 'Play SmartPlan Oi official theme song')
            }
            aria-label={
              isPlaying
                ? bi('Tạm dừng nhạc thư giãn', 'Pause focus music')
                : bi('Phát ca khúc chủ đề SmartPlan Ơi', 'Play SmartPlan Oi official theme song')
            }
          >
            {coverImage ? (
              <>
                <img
                  src={coverImage}
                  alt={displayTrackTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute inset-0 flex items-center justify-center transition ${
                    isPlaying
                      ? 'bg-emerald-900/55 text-white'
                      : 'bg-slate-950/35 group-hover:bg-slate-950/55 text-white'
                  }`}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </span>
              </>
            ) : isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 tracking-wide">
                <Music2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {bi(
                    'Ca Khúc Ứng Dụng & Góc Giải Trí Giáo Viên',
                    'Official Theme Song & Educator Relax Lounge'
                  )}
                </span>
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
            <p className="text-[11px] text-slate-500">
              {contextLabel ||
                bi(
                  'Nghe ca khúc chủ đề SmartPlan Ơi hoặc nhạc nền thư giãn khi khám phá tính năng và soạn giáo án.',
                  'Play the SmartPlan Oi theme song or gentle focus music while exploring tools and planning lessons.'
                )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedTrackId === 'custom_file' ? FEATURED_RELAX_TRACK_ID : selectedTrackId}
            onChange={(e) => handleSelectTrack(e.target.value as SoundTrackId)}
            aria-label={bi('Chọn bản nhạc thư giãn', 'Select focus track')}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 max-w-[220px] focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            {SOUND_TRACKS.map((t) => (
              <option key={t.id} value={t.id}>
                {isEn ? t.titleEn : t.title}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => setSoundVolume(soundVolume > 0 ? 0 : 0.4)}
              className="text-slate-600 hover:text-slate-900 cursor-pointer"
              title={soundVolume === 0 ? bi('Bật âm lượng', 'Unmute') : bi('Tắt tiếng', 'Mute')}
              aria-label={soundVolume === 0 ? bi('Bật âm lượng', 'Unmute') : bi('Tắt tiếng', 'Mute')}
            >
              {soundVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(soundVolume * 100)}
              onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
              aria-label={bi('Âm lượng nhạc thư giãn', 'Music volume')}
              className="w-20 accent-emerald-600 cursor-pointer"
            />
          </div>

          {onOpenRelaxLounge && (
            <>
              <button
                type="button"
                onClick={() => onOpenRelaxLounge('video')}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5 text-emerald-600" />
                <span>{bi('Lời & MV', 'Lyrics & MV')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRelaxLounge('audio')}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>{bi('Góc Giải Trí', 'Relax Lounge')}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => toggleHidden(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
            title={bi('Ẩn thanh chơi nhạc cho gọn màn hình', 'Hide music player bar')}
            aria-label={bi('Ẩn thanh chơi nhạc', 'Hide music player bar')}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{bi('Ẩn', 'Hide')}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="bg-white/95 px-3.5 py-2 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2 no-print">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={handleTogglePlay}
          className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
            isPlaying
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
              : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200'
          }`}
          title={
            isPlaying
              ? bi('Tạm dừng nhạc nền thư giãn', 'Pause background focus music')
              : bi('Phát nhạc mẫu thư giãn khi soạn bài', 'Play background focus music while planning')
          }
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlaying ? bi('Đang phát nhạc', 'Playing') : bi('Nghe nhạc thư giãn', 'Focus Music')}</span>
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
          aria-label={bi('Chọn bản nhạc thư giãn khi soạn bài', 'Select focus track')}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 max-w-[180px] focus:outline-none focus:border-emerald-500 cursor-pointer"
        >
          {SOUND_TRACKS.map((t) => (
            <option key={t.id} value={t.id}>
              {isEn ? t.titleEn : t.title}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
          <button
            type="button"
            onClick={() => setSoundVolume(soundVolume > 0 ? 0 : 0.4)}
            className="text-slate-600 hover:text-slate-900 cursor-pointer"
            title={soundVolume === 0 ? bi('Bật âm lượng', 'Unmute') : bi('Tắt tiếng', 'Mute')}
            aria-label={soundVolume === 0 ? bi('Bật âm lượng', 'Unmute') : bi('Tắt tiếng', 'Mute')}
          >
            {soundVolume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(soundVolume * 100)}
            onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
            aria-label={bi('Điều chỉnh âm lượng nhạc thư giãn', 'Adjust focus music volume')}
            className="w-16 accent-emerald-600 cursor-pointer"
          />
        </div>

        {onOpenRelaxLounge && (
          <button
            type="button"
            onClick={() => onOpenRelaxLounge('audio')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
            title={bi(
              'Mở Góc Thư Giãn đầy đủ (thở sâu, giãn cơ 60s, mở nhạc riêng từ máy)',
              'Open full Relax Lounge (breathing breaks, 60s stretches, custom audio)'
            )}
          >
            <Music2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden md:inline">{bi('Góc Giải Trí', 'Relax Lounge')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleHidden(true)}
          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
          title={bi('Ẩn thanh nhạc cho gọn không gian soạn bài', 'Hide music bar')}
          aria-label={bi('Ẩn thanh nhạc', 'Hide music bar')}
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{bi('Ẩn', 'Hide')}</span>
        </button>
      </div>
    </div>
  );
};
