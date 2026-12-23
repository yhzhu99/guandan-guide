/**
 * 零外部音频文件的 Web Audio 牌桌音效合成器
 * 仅在用户交互后激活，支持一键静音并持久化到 localStorage
 */

const SOUND_KEY = 'guandan_v2_sound_enabled';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = this.#loadPref();
  }

  #loadPref() {
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    try {
      localStorage.setItem(SOUND_KEY, this.enabled ? '1' : '0');
    } catch {
      // ignore
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    if (this.enabled) this.playSelect();
    return this.enabled;
  }

  #ensureContext() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  #tone(freq, startOffset, duration, type = 'sine', gainVal = 0.08, endFreq = null) {
    const ctx = this.#ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 轻触选牌
  playSelect() {
    this.#tone(540, 0, 0.045, 'triangle', 0.055, 680);
  }

  // 取消选牌
  playDeselect() {
    this.#tone(420, 0, 0.04, 'triangle', 0.04, 320);
  }

  // 拍牌落桌质感声
  playSnap() {
    const ctx = this.#ensureContext();
    if (!ctx) return;
    // 短促噪声模拟纸牌击打呢绒
    const bufferSize = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.#tone(175, 0, 0.06, 'sine', 0.08, 95);
  }

  // 炸弹 / 同花顺 / 抗贡 冲击音效
  playImpact() {
    this.playSnap();
    this.#tone(110, 0, 0.24, 'sine', 0.16, 52);
    this.#tone(523.25, 0.05, 0.18, 'triangle', 0.08);
    this.#tone(659.25, 0.11, 0.22, 'triangle', 0.08);
    this.#tone(783.99, 0.17, 0.28, 'triangle', 0.09);
  }

  // 逢人配变身闪光音效
  playWildMorph() {
    this.#tone(587.33, 0, 0.12, 'sine', 0.07);
    this.#tone(880, 0.07, 0.14, 'sine', 0.07);
    this.#tone(1174.66, 0.14, 0.22, 'sine', 0.08);
  }

  // 轻柔纠错闷响
  playError() {
    this.#tone(220, 0, 0.11, 'sine', 0.085, 160);
    this.#tone(165, 0.09, 0.14, 'sine', 0.075, 130);
  }

  // 单步成功叮咚
  playSuccess() {
    this.#tone(523.25, 0, 0.11, 'triangle', 0.075);
    this.#tone(659.25, 0.08, 0.16, 'triangle', 0.085);
  }

  // 过关庆典和弦
  playLevelClear() {
    this.#tone(523.25, 0, 0.13, 'triangle', 0.08);
    this.#tone(659.25, 0.09, 0.14, 'triangle', 0.08);
    this.#tone(783.99, 0.18, 0.16, 'triangle', 0.085);
    this.#tone(1046.5, 0.27, 0.34, 'triangle', 0.1);
  }
}

export const sound = new SoundEngine();
