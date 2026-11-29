export type SoundTrackId =
  | 'xuan_flute'
  | 'ha_waves'
  | 'thu_rain'
  | 'dong_piano'
  | 'pe_rhythm';

export interface SoundTrackMeta {
  id: SoundTrackId;
  title: string;
  subtitle: string;
  seasonTag: 'xuan' | 'ha' | 'thu' | 'dong' | 'all';
  moodLabel: string;
}

export const SOUND_TRACKS: SoundTrackMeta[] = [
  {
    id: 'xuan_flute',
    title: 'Giai Điệu Xuân Ngũ Cung',
    subtitle: 'Âm hưởng ngũ cung êm dịu, nhẹ nhàng giúp tinh thần thư thái khi soạn bài',
    seasonTag: 'xuan',
    moodLabel: 'Thư thái · Mùa Xuân',
  },
  {
    id: 'ha_waves',
    title: 'Sóng Biển & Gió Hạ',
    subtitle: 'Tiếng sóng vỗ nhịp nhàng hòa gió mát, giải tỏa căng thẳng sau giờ lên lớp',
    seasonTag: 'ha',
    moodLabel: 'Tươi mát · Mùa Hạ',
  },
  {
    id: 'thu_rain',
    title: 'Mưa Thu & Đệm Ấm Lo-Fi',
    subtitle: 'Hạt mưa rơi êm trên mái hiên kèm hợp âm trầm ấm, lý tưởng soạn giáo án buổi tối',
    seasonTag: 'thu',
    moodLabel: 'Tập trung · Mùa Thu',
  },
  {
    id: 'dong_piano',
    title: 'Piano Sương Đông',
    subtitle: 'Từng nốt dương cầm trong trẻo, chậm rãi mang lại cảm giác bình yên sâu lắng',
    seasonTag: 'dong',
    moodLabel: 'Bình yên · Mùa Đông',
  },
  {
    id: 'pe_rhythm',
    title: 'Nhịp Đếm Khởi Động 110 BPM',
    subtitle: 'Nhịp phách 1-2-3-4-5-6-7-8 chuẩn đều hỗ trợ thầy cô tập nhịp bài thể dục',
    seasonTag: 'all',
    moodLabel: 'Năng lượng · GDTC',
  },
];

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private currentTrack: SoundTrackId | null = null;
  private volume = 0.45;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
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
  }

  public getVolume(): number {
    return this.volume;
  }

  public getCurrentTrack(): SoundTrackId | null {
    return this.currentTrack;
  }

  public stop() {
    this.activeTimers.forEach((id) => window.clearInterval(id));
    this.activeTimers = [];

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.activeNodes.forEach((node) => {
        try {
          if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
            (node as AudioScheduledSourceNode).stop(now + 0.05);
          }
          node.disconnect();
        } catch {
          // Ignore already-stopped nodes
        }
      });
    }
    this.activeNodes = [];
    this.currentTrack = null;
  }

  public playGentleChime(high = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs = high ? [523.25, 659.25, 783.99] : [392.0, 523.25];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.09 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.15);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 1.2);
    });
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish noise filter for warm natural sound
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private scheduleWarmNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType = 'sine',
    attackSec = 0.06
  ) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.18, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + durationSec + 0.05);
    harmonic.stop(now + durationSec + 0.05);
  }

  public play(track: SoundTrackId) {
    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.currentTrack = track;
    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    trackGain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.45);
    trackGain.connect(this.masterGain);
    this.activeNodes.push(trackGain);

    if (track === 'xuan_flute') {
      // Soft pentatonic spring drone + gentle Vietnamese pentatonic melody notes
      const padFreqs = [174.61, 261.63, 329.63]; // F3, C4, E4
      padFreqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        g.gain.setValueAtTime(0.045, ctx.currentTime);
        osc.connect(g);
        g.connect(trackGain);
        osc.start();
        this.activeNodes.push(osc, g);
      });

      const pentatonic = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 523.25, 440.0];
      let step = 0;
      const playNext = () => {
        if (!this.ctx || this.currentTrack !== 'xuan_flute') return;
        const note = pentatonic[step % pentatonic.length];
        this.scheduleWarmNote(this.ctx, trackGain, note, 2.3, 0.14, 'triangle', 0.14);
        if (step % 4 === 0) {
          this.scheduleWarmNote(this.ctx, trackGain, note / 2, 3.2, 0.09, 'sine', 0.2);
        }
        step += 1;
      };
      playNext();
      this.activeTimers.push(window.setInterval(playNext, 1350));
      return;
    }

    if (track === 'ha_waves') {
      // Filtered ocean waves with slow tide LFO + soft sunlit harmonic shimmer
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 5);
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, ctx.currentTime);
      filter.Q.setValueAtTime(0.9, ctx.currentTime);

      const waveGain = ctx.createGain();
      waveGain.gain.setValueAtTime(0.32, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.13, ctx.currentTime);
      const lfoFilterDepth = ctx.createGain();
      lfoFilterDepth.gain.setValueAtTime(260, ctx.currentTime);
      const lfoGainDepth = ctx.createGain();
      lfoGainDepth.gain.setValueAtTime(0.14, ctx.currentTime);

      lfo.connect(lfoFilterDepth);
      lfoFilterDepth.connect(filter.frequency);
      lfo.connect(lfoGainDepth);
      lfoGainDepth.connect(waveGain.gain);

      noise.connect(filter);
      filter.connect(waveGain);
      waveGain.connect(trackGain);

      noise.start();
      lfo.start();
      this.activeNodes.push(noise, filter, waveGain, lfo, lfoFilterDepth, lfoGainDepth);

      // Gentle occasional breeze chime
      const summerNotes = [392.0, 493.88, 587.33, 783.99];
      let idx = 0;
      const playBreeze = () => {
        if (!this.ctx || this.currentTrack !== 'ha_waves') return;
        this.scheduleWarmNote(this.ctx, trackGain, summerNotes[idx % summerNotes.length], 2.8, 0.06, 'sine', 0.25);
        idx += 1;
      };
      this.activeTimers.push(window.setInterval(playBreeze, 3600));
      return;
    }

    if (track === 'thu_rain') {
      // Cozy autumn rain + warm lo-fi chord bed
      const rain = ctx.createBufferSource();
      rain.buffer = this.createNoiseBuffer(ctx, 5);
      rain.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(950, ctx.currentTime);
      bandpass.Q.setValueAtTime(0.55, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.28, ctx.currentTime);

      rain.connect(bandpass);
      bandpass.connect(rainGain);
      rainGain.connect(trackGain);
      rain.start();
      this.activeNodes.push(rain, bandpass, rainGain);

      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
        [164.81, 196.0, 246.94, 293.66], // Em7
      ];
      let cIdx = 0;
      const playChord = () => {
        if (!this.ctx || this.currentTrack !== 'thu_rain') return;
        const chord = chords[cIdx % chords.length];
        chord.forEach((f) => {
          this.scheduleWarmNote(this.ctx!, trackGain, f, 4.4, 0.055, 'triangle', 0.55);
        });
        cIdx += 1;
      };
      playChord();
      this.activeTimers.push(window.setInterval(playChord, 4200));
      return;
    }

    if (track === 'dong_piano') {
      // Serene crystalline winter piano notes
      const sequence = [
        [261.63, 329.63, 392.0],
        [493.88],
        [440.0],
        [392.0],
        [220.0, 261.63, 329.63],
        [392.0],
        [349.23],
        [329.63],
      ];
      let step = 0;
      const playWinter = () => {
        if (!this.ctx || this.currentTrack !== 'dong_piano') return;
        const group = sequence[step % sequence.length];
        group.forEach((f, i) => {
          window.setTimeout(() => {
            if (this.ctx && this.currentTrack === 'dong_piano') {
              this.scheduleWarmNote(this.ctx, trackGain, f, 3.1, 0.11, 'sine', 0.04);
            }
          }, i * 110);
        });
        step += 1;
      };
      playWinter();
      this.activeTimers.push(window.setInterval(playWinter, 1850));
      return;
    }

    if (track === 'pe_rhythm') {
      // Crisp 110 BPM 8-beat PE warm-up rhythm cadence (545ms per beat)
      let beat = 0;
      const playBeat = () => {
        if (!this.ctx || this.currentTrack !== 'pe_rhythm') return;
        const now = this.ctx.currentTime;
        const pos = beat % 8;
        const isDownbeat = pos === 0;
        const isMidAccent = pos === 4;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = isDownbeat ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(isDownbeat ? 660 : isMidAccent ? 520 : 390, now);
        osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 220 : 180, now + 0.09);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(isDownbeat ? 0.28 : isMidAccent ? 0.2 : 0.13, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

        osc.connect(gain);
        gain.connect(trackGain);
        osc.start(now);
        osc.stop(now + 0.14);
        beat += 1;
      };
      playBeat();
      this.activeTimers.push(window.setInterval(playBeat, 545));
    }
  }
}

export const ambientSoundEngine = new AmbientSoundEngine();
