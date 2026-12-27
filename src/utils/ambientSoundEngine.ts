export type SoundTrackId =
  | 'smartplan_oi_theme'
  | 'pe_featured_chill'
  | 'dong_piano'
  | 'thu_rain'
  | 'xuan_flute'
  | 'ha_waves'
  | 'pe_rhythm'
  | 'custom_file';

export const FEATURED_RELAX_TRACK_ID: Exclude<SoundTrackId, 'custom_file'> = 'smartplan_oi_theme';

export const OFFICIAL_THEME_SONG = {
  id: 'smartplan_oi_theme' as const,
  title: 'SmartPlan Ơi',
  fullTitle: 'SmartPlan Ơi — Ca Khúc Chủ Đề Ứng Dụng',
  fullTitleEn: 'SmartPlan Ơi — Official App Theme Song',
  subtitle: 'Nắng chiều nghiêng qua quán cà phê Sài Gòn · Ca khúc chính thức của cộng đồng giáo viên PE SmartPlan',
  subtitleEn: 'Official upbeat theme song celebrating PE educators · Saigon afternoon coffee vibe',
  audioUrl: '/audio/smartplan_oi_theme.mp3',
  coverImage: '/audio/smartplan_oi_cover.jpg',
  videoUrl: '/assets/aistudio/1798372600286_955204370795811943_955204370795811943__1__9456431c.mp4',
  durationLabel: '02:08',
  lyricsSections: [
    {
      label: 'Đoạn 1',
      lines: [
        'Nắng chiều nghiêng qua quán cà phê Sài Gòn',
        'Thầy nâng chiếc tách, nụ cười còn trên môi',
        'Áo trắng in sắc cờ, ngoài hiên cây xanh lay',
        'Mà lòng thầy nhớ lớp, nhớ bóng em cuối ngày.',
      ],
    },
    {
      label: 'Điệp khúc',
      lines: [
        'SmartPlan ơi bước cùng ta',
        'Góp những tiết học chan hòa yêu thương',
        'SmartPlan ơi dẫu tháng ngày đổi thay',
        'Tình thầy vẹn nguyên vì đàn em nhỏ...',
      ],
    },
    {
      label: 'Đoạn 2',
      lines: [
        'Nắng mưa qua sân trường, đèn khuya soi từng trang',
        'Tiếng cười con trẻ theo thầy vào giấc mơ',
        'Tách cà phê thơm giữa lòng thành phố',
        'Bao điều mộng mơ, thương yêu vẫn như xưa...',
      ],
    },
  ],
};

export interface SoundTrackMeta {
  id: Exclude<SoundTrackId, 'custom_file'>;
  title: string;
  titleEn: string;
  subtitle: string;
  subtitleEn: string;
  seasonTag: 'xuan' | 'ha' | 'thu' | 'dong' | 'all';
  moodLabel: string;
  audioUrl?: string;
  coverImage?: string;
  videoUrl?: string;
  durationLabel?: string;
  isOfficialTheme?: boolean;
}

export const SOUND_TRACKS: SoundTrackMeta[] = [
  {
    id: 'smartplan_oi_theme',
    title: 'SmartPlan Ơi (Ca Khúc Chủ Đề Chính Thức)',
    titleEn: 'SmartPlan Ơi (Official App Theme Song)',
    subtitle: 'Giai điệu Pop tươi vui giàu cảm xúc — ca khúc chính thức của ứng dụng PE SmartPlan đồng hành cùng quý thầy cô',
    subtitleEn: 'Official uplifting Vietnamese Pop theme song of the PE SmartPlan educator community',
    seasonTag: 'all',
    moodLabel: 'Ca khúc chính thức · 02:08',
    audioUrl: OFFICIAL_THEME_SONG.audioUrl,
    coverImage: OFFICIAL_THEME_SONG.coverImage,
    videoUrl: OFFICIAL_THEME_SONG.videoUrl,
    durationLabel: OFFICIAL_THEME_SONG.durationLabel,
    isOfficialTheme: true,
  },
  {
    id: 'pe_featured_chill',
    title: 'Nhạc Mẫu PE SmartPlan (Không Lời Thư Giãn)',
    titleEn: 'PE SmartPlan Signature Chill (Focus Mix)',
    subtitle: 'Giai điệu tươi vui, êm ái không lời — phát lặp nhẹ nhàng giúp thầy cô thư giãn khi soạn & xem giáo án',
    subtitleEn: 'Upbeat, gentle instrumental background melody designed for calm and focused lesson planning',
    seasonTag: 'all',
    moodLabel: 'Nổi bật · Nhạc Không Lời',
    audioUrl: '/audio/pe_bgm_featured_remix.mp3',
  },
  {
    id: 'dong_piano',
    title: 'Lập Đông (Piano Không Lời)',
    titleEn: 'Early Winter (Instrumental Piano)',
    subtitle: 'Giai điệu piano ballad nhẹ nhàng, sâu lắng theo phong cách acoustic Việt Nam',
    subtitleEn: 'Soft acoustic piano ballad for deep concentration',
    seasonTag: 'dong',
    moodLabel: 'Hot · Nhạc Việt Chill',
  },
  {
    id: 'thu_rain',
    title: 'Chiều Thu Hà Nội (Guitar & Piano)',
    titleEn: 'Autumn Afternoon (Acoustic Guitar & Piano)',
    subtitle: 'Tiếng guitar mộc hòa dương cầm dịu êm, giúp thả lỏng đầu óc khi soạn giáo án',
    subtitleEn: 'Warm acoustic guitar blended with soft piano chords',
    seasonTag: 'thu',
    moodLabel: 'Êm dịu · Mùa Thu',
  },
  {
    id: 'xuan_flute',
    title: 'Giai Điệu Xuân (Đàn Tranh & Piano)',
    titleEn: 'Spring Morning (Zither & Piano)',
    subtitle: 'Âm hưởng ngũ cung trong trẻo, khoan thai như buổi sáng sân trường',
    subtitleEn: 'Crisp, refreshing morning pentatonic melody',
    seasonTag: 'xuan',
    moodLabel: 'Thư thái · Mùa Xuân',
  },
  {
    id: 'ha_waves',
    title: 'Nắng Hạ Dịu Mát (Lo-Fi Rhodes)',
    titleEn: 'Summer Breeze (Lo-Fi Electric Piano)',
    subtitle: 'Hợp âm Rhodes lo-fi mềm mại, mát lành (không tiếng rè, không tạp âm)',
    subtitleEn: 'Smooth lo-fi Rhodes chords for relaxed planning sessions',
    seasonTag: 'ha',
    moodLabel: 'Dịu mát · Mùa Hạ',
  },
  {
    id: 'pe_rhythm',
    title: 'Nhịp Kalimba Thư Giãn (Không Lời)',
    titleEn: 'Calm Kalimba Pulse (Instrumental)',
    subtitle: 'Tiếng chuông gỗ kalimba êm tai, nhẹ nhàng giúp tập trung làm việc',
    subtitleEn: 'Gentle wooden kalimba rhythm for steady workflow focus',
    seasonTag: 'all',
    moodLabel: 'Tập trung · Nhẹ nhàng',
  },
];

// Gentle step event in a looped musical bar
interface NoteStep {
  bass?: number;
  chord?: number[];
  melody?: number;
  melodyDelayMs?: number;
  voice?: 'piano' | 'rhodes' | 'pluck' | 'kalimba';
}

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: ConvolverNode | null = null;
  private wetGain: GainNode | null = null;
  private activeTimers: number[] = [];
  private activeTimeouts: number[] = [];
  private currentTrack: SoundTrackId | null = null;
  private volume = 0.4;

  // Optional local MP3/Audio playback & bundled MP3 playback
  private customAudioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private customTitle: string | null = null;
  private bundledAudioEl: HTMLAudioElement | null = null;
  private bundledAudioUrl: string | null = null;

  private createSoftImpulseResponse(ctx: AudioContext, durationSec = 2.4, decay = 2.8): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // One-pole lowpass inside IR so reverb tail is warm dark velvet, never metallic/hissy
        lp = lp * 0.78 + white * 0.22;
        data[i] = lp * env * 0.6;
      }
    }
    return impulse;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(3, this.ctx.currentTime);

      const warmthFilter = this.ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.setValueAtTime(2400, this.ctx.currentTime);
      warmthFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.setValueAtTime(0.72, this.ctx.currentTime);

      this.wetBus = this.ctx.createConvolver();
      this.wetBus.buffer = this.createSoftImpulseResponse(this.ctx, 2.3, 2.7);
      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.setValueAtTime(0.42, this.ctx.currentTime);

      this.dryBus.connect(warmthFilter);
      this.wetBus.connect(this.wetGain);
      this.wetGain.connect(warmthFilter);

      warmthFilter.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, this.ctx.currentTime + 0.08);
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.volume;
    }
    if (this.bundledAudioEl) {
      this.bundledAudioEl.volume = this.volume;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getCurrentTrack(): SoundTrackId | null {
    return this.currentTrack;
  }

  public getCustomTrackTitle(): string | null {
    return this.customTitle;
  }

  public stop() {
    this.activeTimers.forEach((id) => window.clearInterval(id));
    this.activeTimers = [];
    this.activeTimeouts.forEach((id) => window.clearTimeout(id));
    this.activeTimeouts = [];

    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    if (this.bundledAudioEl) {
      try {
        this.bundledAudioEl.pause();
        this.bundledAudioEl.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    this.currentTrack = null;
  }

  public playCustomFile(file: File) {
    this.stop();
    if (typeof window === 'undefined') return;
    if (this.customObjectUrl) {
      try {
        URL.revokeObjectURL(this.customObjectUrl);
      } catch {
        // Ignore
      }
    }
    const url = URL.createObjectURL(file);
    this.customObjectUrl = url;
    this.customTitle = file.name.replace(/\.[^.]+$/, '');

    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = this.volume;
    this.customAudioEl = audio;
    this.currentTrack = 'custom_file';
    audio.play().catch(() => {});
  }

  /** Soft acoustic felt-piano / electric piano / plucked voice routed into stereo room reverb */
  private triggerSoftVoice(
    freq: number,
    durationSec: number,
    peakGain: number,
    voice: 'piano' | 'rhodes' | 'pluck' | 'kalimba' = 'piano',
    delaySec = 0
  ) {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const ctx = this.ctx;
    const startAt = ctx.currentTime + delaySec;

    const fundamental = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    const noteFilter = ctx.createBiquadFilter();
    const envGain = ctx.createGain();

    if (voice === 'piano') {
      fundamental.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, startAt);
      overtone.detune.setValueAtTime(2.5, startAt);
      overtoneGain.gain.setValueAtTime(0.11, startAt);
      noteFilter.frequency.setValueAtTime(Math.min(1800, freq * 3.2), startAt);
      noteFilter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), startAt + durationSec * 0.7);
    } else if (voice === 'rhodes') {
      fundamental.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, startAt);
      overtone.detune.setValueAtTime(-3, startAt);
      overtoneGain.gain.setValueAtTime(0.08, startAt);
      noteFilter.frequency.setValueAtTime(1100, startAt);
    } else if (voice === 'pluck') {
      fundamental.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, startAt);
      overtoneGain.gain.setValueAtTime(0.09, startAt);
      noteFilter.frequency.setValueAtTime(Math.min(2000, freq * 3.5), startAt);
      noteFilter.frequency.exponentialRampToValueAtTime(Math.max(350, freq * 1.2), startAt + durationSec * 0.55);
    } else {
      // kalimba
      fundamental.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 3, startAt);
      overtoneGain.gain.setValueAtTime(0.05, startAt);
      noteFilter.frequency.setValueAtTime(1400, startAt);
    }

    fundamental.frequency.setValueAtTime(freq, startAt);
    noteFilter.type = 'lowpass';
    noteFilter.Q.setValueAtTime(0.6, startAt);

    const attack = voice === 'rhodes' ? 0.045 : voice === 'pluck' ? 0.015 : 0.024;
    envGain.gain.setValueAtTime(0.0001, startAt);
    envGain.gain.linearRampToValueAtTime(peakGain, startAt + attack);
    envGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakGain * 0.25), startAt + durationSec * 0.45);
    envGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

    fundamental.connect(noteFilter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(noteFilter);
    noteFilter.connect(envGain);

    envGain.connect(this.dryBus);
    envGain.connect(this.wetBus);

    fundamental.start(startAt);
    overtone.start(startAt);
    fundamental.stop(startAt + durationSec + 0.08);
    overtone.stop(startAt + durationSec + 0.08);
  }

  public playGentleChime(high = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freqs = high ? [523.25, 659.25, 783.99] : [392.0, 523.25];
    freqs.forEach((freq, idx) => {
      this.triggerSoftVoice(freq, 1.4, 0.11, 'piano', idx * 0.11);
    });
  }

  private schedulePatternLoop(
    trackId: Exclude<SoundTrackId, 'custom_file'>,
    steps: NoteStep[],
    stepMs: number
  ) {
    let idx = 0;
    const playStep = () => {
      if (!this.ctx || this.currentTrack !== trackId) return;
      const step = steps[idx % steps.length];
      const voice = step.voice || 'piano';

      if (step.bass) {
        this.triggerSoftVoice(step.bass, 2.9, 0.14, voice, 0);
      }
      if (step.chord && step.chord.length > 0) {
        step.chord.forEach((f, cIdx) => {
          this.triggerSoftVoice(f, 2.3, 0.065, voice, cIdx * 0.065);
        });
      }
      if (step.melody) {
        const tId = window.setTimeout(() => {
          if (this.ctx && this.currentTrack === trackId) {
            this.triggerSoftVoice(step.melody!, 2.1, 0.125, voice, 0);
          }
        }, step.melodyDelayMs || 0);
        this.activeTimeouts.push(tId);
      }
      idx += 1;
    };

    playStep();
    this.activeTimers.push(window.setInterval(playStep, stepMs));
  }

  public play(track: SoundTrackId) {
    if (track === 'custom_file') {
      if (this.customAudioEl) {
        this.stop();
        this.currentTrack = 'custom_file';
        this.customAudioEl.volume = this.volume;
        this.customAudioEl.play().catch(() => {});
      }
      return;
    }

    const trackMeta = SOUND_TRACKS.find((t) => t.id === track);
    if (trackMeta?.audioUrl) {
      this.stop();
      if (typeof window === 'undefined') return;
      if (!this.bundledAudioEl || this.bundledAudioUrl !== trackMeta.audioUrl) {
        this.bundledAudioEl = new Audio(trackMeta.audioUrl);
        this.bundledAudioEl.loop = true;
        this.bundledAudioUrl = trackMeta.audioUrl;
      }
      this.bundledAudioEl.volume = this.volume;
      this.currentTrack = track;
      this.bundledAudioEl.play().catch(() => {});
      return;
    }

    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.currentTrack = track;

    // 1. Lập Đông (Piano Không Lời) — Sentimental Am -> F -> C -> G Vietnamese winter ballad piano feel
    if (track === 'dong_piano') {
      const steps: NoteStep[] = [
        // Bar 1: Am9
        { bass: 110.0, chord: [220.0, 261.63, 329.63, 493.88], melody: 659.25, voice: 'piano' },
        { melody: 587.33, voice: 'piano' },
        { chord: [261.63, 329.63], melody: 523.25, voice: 'piano' },
        { melody: 493.88, voice: 'piano' },
        // Bar 2: Fmaj7
        { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63], melody: 440.0, voice: 'piano' },
        { melody: 523.25, voice: 'piano' },
        { chord: [220.0, 261.63], melody: 659.25, voice: 'piano' },
        { melody: 587.33, voice: 'piano' },
        // Bar 3: Cmaj7
        { bass: 130.81, chord: [261.63, 329.63, 392.0, 493.88], melody: 523.25, voice: 'piano' },
        { melody: 493.88, voice: 'piano' },
        { chord: [261.63, 329.63], melody: 392.0, voice: 'piano' },
        { melody: 440.0, voice: 'piano' },
        // Bar 4: G6 -> Em7 turnaround
        { bass: 98.0, chord: [196.0, 246.94, 293.66, 329.63], melody: 493.88, voice: 'piano' },
        { melody: 440.0, voice: 'piano' },
        { chord: [196.0, 246.94], melody: 392.0, voice: 'piano' },
        { chord: [246.94, 293.66], melody: 329.63, voice: 'piano' },
      ];
      this.schedulePatternLoop('dong_piano', steps, 620);
      return;
    }

    // 2. Chiều Thu Hà Nội (Guitar & Piano) — Warm acoustic Em7 -> Am7 -> D9 -> Gmaj7 arpeggio
    if (track === 'thu_rain') {
      const steps: NoteStep[] = [
        { bass: 164.81, chord: [246.94, 293.66, 329.63], melody: 493.88, voice: 'pluck' },
        { chord: [293.66, 392.0], melody: 587.33, voice: 'piano' },
        { bass: 110.0, chord: [220.0, 261.63, 329.63], melody: 523.25, voice: 'pluck' },
        { chord: [261.63, 392.0], melody: 440.0, voice: 'piano' },
        { bass: 146.83, chord: [220.0, 261.63, 329.63], melody: 493.88, voice: 'pluck' },
        { chord: [261.63, 329.63], melody: 440.0, voice: 'piano' },
        { bass: 98.0, chord: [196.0, 246.94, 369.99], melody: 392.0, voice: 'pluck' },
        { chord: [246.94, 293.66], melody: 493.88, voice: 'piano' },
      ];
      this.schedulePatternLoop('thu_rain', steps, 720);
      return;
    }

    // 3. Giai Điệu Xuân (Đàn Tranh & Piano) — Flowing Vietnamese F major pentatonic
    if (track === 'xuan_flute') {
      const steps: NoteStep[] = [
        { bass: 174.61, chord: [261.63, 349.23], melody: 523.25, voice: 'pluck' },
        { melody: 587.33, voice: 'pluck' },
        { chord: [261.63, 392.0], melody: 698.46, voice: 'pluck' },
        { melody: 587.33, voice: 'piano' },
        { bass: 130.81, chord: [196.0, 261.63], melody: 523.25, voice: 'pluck' },
        { melody: 440.0, voice: 'pluck' },
        { bass: 146.83, chord: [220.0, 293.66], melody: 392.0, voice: 'piano' },
        { melody: 440.0, voice: 'pluck' },
      ];
      this.schedulePatternLoop('xuan_flute', steps, 680);
      return;
    }

    // 4. Nắng Hạ Dịu Mát (Lo-Fi Rhodes) — Airy Rhodes chill Fmaj7 -> Em7 -> Dm7 -> Cmaj9
    if (track === 'ha_waves') {
      const steps: NoteStep[] = [
        { bass: 174.61, chord: [261.63, 329.63, 440.0], melody: 523.25, voice: 'rhodes' },
        { melody: 659.25, voice: 'rhodes' },
        { bass: 164.81, chord: [246.94, 293.66, 392.0], melody: 587.33, voice: 'rhodes' },
        { melody: 493.88, voice: 'rhodes' },
        { bass: 146.83, chord: [220.0, 261.63, 349.23], melody: 440.0, voice: 'rhodes' },
        { melody: 523.25, voice: 'rhodes' },
        { bass: 130.81, chord: [196.0, 246.94, 293.66, 329.63], melody: 392.0, voice: 'rhodes' },
        { chord: [246.94, 329.63], voice: 'rhodes' },
      ];
      this.schedulePatternLoop('ha_waves', steps, 780);
      return;
    }

    // 5. Nhịp Kalimba Thư Giãn (Không Lời) — Warm wooden kalimba study pulse
    if (track === 'pe_rhythm') {
      const steps: NoteStep[] = [
        { bass: 130.81, melody: 523.25, voice: 'kalimba' },
        { melody: 392.0, voice: 'kalimba' },
        { chord: [261.63, 329.63], melody: 659.25, voice: 'kalimba' },
        { melody: 523.25, voice: 'kalimba' },
        { bass: 174.61, melody: 587.33, voice: 'kalimba' },
        { melody: 440.0, voice: 'kalimba' },
        { chord: [220.0, 261.63], melody: 523.25, voice: 'kalimba' },
        { melody: 392.0, voice: 'kalimba' },
      ];
      this.schedulePatternLoop('pe_rhythm', steps, 560);
    }
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
