/**
 * Web Audio Ambient Sound Synthesizer (0KB - Pure Client-side Synthesis)
 * Mô phỏng tiếng mưa rơi (Rain) và không gian quán cafe (Cafe Pink Noise)
 * bằng Web Audio API thuần, không cần file MP3 hay tài nguyên ngoài.
 */

export type AmbientSoundType = 'rain' | 'cafe' | 'off';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private currentMode: AmbientSoundType = 'off';
  private masterGain: GainNode | null = null;
  private activeNodes: {
    sources: AudioNode[];
    gain: GainNode;
  } | null = null;
  private volume: number = 0.35; // Âm lượng thư giãn mặc định (0.0 -> 1.0)

  private getAudioContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Tạo Pink Noise Buffer (Nhiễu hồng 1/f) bằng thuật toán Paul Kellet
   * Phù hợp nhất cho tái hiện âm thanh tự nhiên như mưa và không gian phòng
   */
  private createPinkNoiseBuffer(ctx: AudioContext, durationSeconds = 4): AudioBuffer {
    const bufferSize = ctx.sampleRate * durationSeconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      data[i] *= 0.11; // Chuẩn hóa biên độ
      b6 = white * 0.115926;
    }

    return buffer;
  }

  /**
   * 1. BỘ TỔNG HỢP TIẾNG MƯA RƠI (Rain Sound Synthesizer)
   * Sử dụng Pink Noise kết hợp dịch chuyển tần số (BiquadFilter chuỗi kép)
   * và điều biến ngẫu nhiên để mô phỏng giọt mưa gõ lộp độp vào mặt phẳng
   */
  private startRainSound(ctx: AudioContext): { sources: AudioNode[]; gain: GainNode } {
    const rainBuffer = this.createPinkNoiseBuffer(ctx, 4);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = rainBuffer;
    noiseSource.loop = true;

    // Lọc dải trầm: Cắt ù rền dưới 280Hz
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(280, ctx.currentTime);

    // Lọc dải cao: Tạo thân mưa rơi rào rạt (Lowpass ~1100Hz)
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1100, ctx.currentTime);
    lowpass.Q.setValueAtTime(0.85, ctx.currentTime);

    // Mạch dịch chuyển tần số & tiếng giọt mưa tí tách (Droplet Patter)
    // Dùng 1 nguồn noise thứ 2 qua Bandpass filter quét nhẹ
    const dropNoiseSource = ctx.createBufferSource();
    dropNoiseSource.buffer = rainBuffer;
    dropNoiseSource.loop = true;

    const dropBandpass = ctx.createBiquadFilter();
    dropBandpass.type = 'bandpass';
    dropBandpass.frequency.setValueAtTime(2800, ctx.currentTime);
    dropBandpass.Q.setValueAtTime(3.2, ctx.currentTime);

    const dropGain = ctx.createGain();
    dropGain.gain.setValueAtTime(0.08, ctx.currentTime);

    // LFO dịch chuyển tần số cho tiếng mưa sinh động không bị lặp máy móc
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.25, ctx.currentTime); // 0.25 Hz

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(350, ctx.currentTime); // Dao động +/- 350 Hz quanh 1100Hz
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);

    // Main output gain cho kênh mưa
    const soundGain = ctx.createGain();
    soundGain.gain.setValueAtTime(0.001, ctx.currentTime);
    soundGain.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 0.3);

    // Kết nối mạng audio
    noiseSource.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(soundGain);

    dropNoiseSource.connect(dropBandpass);
    dropBandpass.connect(dropGain);
    dropGain.connect(soundGain);

    noiseSource.start(0);
    dropNoiseSource.start(0);
    lfo.start(0);

    return {
      sources: [noiseSource, dropNoiseSource, lfo],
      gain: soundGain,
    };
  }

  /**
   * 2. BỘ TỔNG HỢP KHÔNG GIAN QUÁN CAFE (Ambient Cafe Pink Noise)
   * Sử dụng Pink Noise với cộng hưởng buồng âm (Peaking filter 320Hz)
   * và điều biến nhịp thở chậm (LFO 0.15Hz - 0.3Hz) tạo cảm giác ấm cúng, tĩnh tâm
   */
  private startCafeSound(ctx: AudioContext): { sources: AudioNode[]; gain: GainNode } {
    const cafeBuffer = this.createPinkNoiseBuffer(ctx, 4);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = cafeBuffer;
    noiseSource.loop = true;

    // Lọc dải cao: Giữ lại âm trầm ấm của quán (Lowpass ~750Hz)
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(750, ctx.currentTime);
    lowpass.Q.setValueAtTime(1.1, ctx.currentTime);

    // Cộng hưởng âm học căn phòng (Room tone resonance ~320Hz)
    const roomTone = ctx.createBiquadFilter();
    roomTone.type = 'peaking';
    roomTone.frequency.setValueAtTime(320, ctx.currentTime);
    roomTone.Q.setValueAtTime(1.8, ctx.currentTime);
    roomTone.gain.setValueAtTime(4.0, ctx.currentTime);

    // Cắt rung sub-bass dưới 120Hz
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(120, ctx.currentTime);

    // LFO kép: tạo nhịp biến thiên âm lượng và tần số cực nhẹ như tiếng sinh hoạt xa xa
    const lfo1 = ctx.createOscillator();
    lfo1.type = 'sine';
    lfo1.frequency.setValueAtTime(0.18, ctx.currentTime);

    const lfo1Gain = ctx.createGain();
    lfo1Gain.gain.setValueAtTime(180, ctx.currentTime);
    lfo1.connect(lfo1Gain);
    lfo1Gain.connect(lowpass.frequency);

    const soundGain = ctx.createGain();
    soundGain.gain.setValueAtTime(0.001, ctx.currentTime);
    soundGain.gain.linearRampToValueAtTime(this.volume * 0.9, ctx.currentTime + 0.3);

    noiseSource.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(roomTone);
    roomTone.connect(soundGain);

    noiseSource.start(0);
    lfo1.start(0);

    return {
      sources: [noiseSource, lfo1],
      gain: soundGain,
    };
  }

  /**
   * Chuyển đổi chế độ âm thanh nền ('rain' | 'cafe' | 'off')
   */
  public setSoundMode(mode: AmbientSoundType): void {
    if (typeof window === 'undefined') return;

    if (this.currentMode === mode) return;

    // Dừng âm thanh hiện tại một cách mượt mà (Fade out 0.2s)
    if (this.activeNodes && this.ctx) {
      const prevNodes = this.activeNodes;
      const now = this.ctx.currentTime;
      try {
        prevNodes.gain.gain.setValueAtTime(prevNodes.gain.gain.value, now);
        prevNodes.gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
        setTimeout(() => {
          prevNodes.sources.forEach((src) => {
            try {
              (src as any).stop?.();
              src.disconnect();
            } catch (_) {}
          });
          prevNodes.gain.disconnect();
        }, 220);
      } catch (_) {}
      this.activeNodes = null;
    }

    this.currentMode = mode;

    if (mode === 'off') {
      return;
    }

    try {
      const ctx = this.getAudioContext();

      if (!this.masterGain) {
        this.masterGain = ctx.createGain();
        this.masterGain.gain.setValueAtTime(1.0, ctx.currentTime);
        this.masterGain.connect(ctx.destination);
      }

      let newNodes: { sources: AudioNode[]; gain: GainNode } | null = null;
      if (mode === 'rain') {
        newNodes = this.startRainSound(ctx);
      } else if (mode === 'cafe') {
        newNodes = this.startCafeSound(ctx);
      }

      if (newNodes) {
        newNodes.gain.connect(this.masterGain);
        this.activeNodes = newNodes;
      }
    } catch (e) {
      console.warn('Web Audio Ambient Synthesizer error:', e);
    }
  }

  public getSoundMode(): AmbientSoundType {
    return this.currentMode;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.activeNodes && this.ctx) {
      this.activeNodes.gain.gain.linearRampToValueAtTime(this.volume, this.ctx.currentTime + 0.1);
    }
  }

  public stop(): void {
    this.setSoundMode('off');
  }
}

// Singleton audio engine instance
export const ambientAudioEngine = new AmbientAudioEngine();
