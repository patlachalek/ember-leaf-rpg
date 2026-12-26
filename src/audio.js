export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmTrack = null;
    this.bgmStep = 0;
  }

  unlock() {
    if (this.muted || typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopBgm();
    return this.muted;
  }

  tone(freq, duration = 0.08, type = 'square', volume = 0.06, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  step() {
    this.tone(175 + Math.random() * 25, 0.035, 'triangle', 0.022);
  }

  doorSlide() {
    this.tone(240, 0.09, 'sine', 0.035, 0);
    this.tone(360, 0.12, 'sine', 0.03, 0.05);
  }

  startBgm(track = 'center') {
    if (typeof window === 'undefined' || this.bgmTrack === track) return;
    this.stopBgm();
    this.bgmTrack = track;
    this.bgmStep = 0;

    const TRACKS = {
      center: {
        tempo: 360,
        wave: 'sine',
        notes: [587.33, 739.99, 880, 739.99, 659.25, 880, 1108.73, 880, 587.33, 783.99, 987.77, 783.99, 659.25, 739.99, 880, 659.25],
      },
      temple: {
        tempo: 420,
        wave: 'triangle',
        notes: [293.66, 349.23, 440, 523.25, 440, 392, 349.23, 329.63],
      },
      cave: {
        tempo: 440,
        wave: 'sawtooth',
        notes: [146.83, 164.81, 174.61, 164.81, 130.81, 146.83, 110, 130.81],
      },
      frost: {
        tempo: 340,
        wave: 'sine',
        notes: [659.25, 987.77, 1318.5, 987.77, 587.33, 880, 1174.66, 880],
      },
      haunted: {
        tempo: 390,
        wave: 'triangle',
        notes: [246.94, 293.66, 261.63, 233.08, 220, 261.63, 246.94, 196],
      },
      cosmic: {
        tempo: 320,
        wave: 'sine',
        notes: [440, 554.37, 659.25, 880, 659.25, 587.33, 739.99, 987.77],
      },
      metro: {
        tempo: 300,
        wave: 'triangle',
        notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 783.99],
      },
      coastal: {
        tempo: 330,
        wave: 'sine',
        notes: [493.88, 659.25, 739.99, 987.77, 739.99, 659.25, 587.33, 659.25],
      },
      luxury: {
        tempo: 350,
        wave: 'sine',
        notes: [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33],
      },
      mountain: {
        tempo: 340,
        wave: 'triangle',
        notes: [392, 493.88, 587.33, 783.99, 587.33, 493.88, 440, 493.88],
      },
      forest: {
        tempo: 380,
        wave: 'sine',
        notes: [440, 523.25, 659.25, 523.25, 493.88, 587.33, 659.25, 587.33],
      },
      ancient: {
        tempo: 410,
        wave: 'triangle',
        notes: [329.63, 440, 493.88, 659.25, 587.33, 493.88, 440, 392],
      },
      desert: {
        tempo: 360,
        wave: 'triangle',
        notes: [349.23, 440, 466.16, 587.33, 523.25, 466.16, 440, 349.23],
      },
      industrial: {
        tempo: 310,
        wave: 'square',
        notes: [220, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 220],
      },
      sky: {
        tempo: 310,
        wave: 'sine',
        notes: [587.33, 783.99, 880, 1174.66, 987.77, 880, 783.99, 659.25],
      },
    };
    const spec = TRACKS[track] || TRACKS.center;
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = spec.notes[this.bgmStep % spec.notes.length];
      this.tone(note, spec.tempo / 1050, spec.wave, track === 'cave' ? 0.014 : 0.022, 0);
      if (this.bgmStep % 4 === 0) {
        this.tone(note * 0.5, 0.5, 'triangle', 0.016, 0);
      }
      this.bgmStep += 1;
    }, spec.tempo);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.bgmTrack = null;
  }

  blip() {
    this.tone(660, 0.05, 'square', 0.05);
  }

  confirm() {
    this.tone(587, 0.05, 'square', 0.05, 0);
    this.tone(880, 0.07, 'square', 0.05, 0.05);
  }

  bump() {
    this.tone(130, 0.08, 'triangle', 0.07);
  }

  hop() {
    this.tone(330, 0.06, 'triangle', 0.06, 0);
    this.tone(440, 0.06, 'triangle', 0.05, 0.05);
  }

  encounter() {
    const notes = [440, 523, 659, 523, 659, 880];
    notes.forEach((n, i) => this.tone(n, 0.06, 'square', 0.06, i * 0.055));
  }

  hit(effectiveness = 1) {
    if (effectiveness > 1) {
      this.tone(320, 0.07, 'sawtooth', 0.08, 0);
      this.tone(180, 0.12, 'square', 0.08, 0.06);
    } else if (effectiveness < 1) {
      this.tone(220, 0.08, 'triangle', 0.05, 0);
    } else {
      this.tone(240, 0.09, 'sawtooth', 0.07, 0);
    }
  }

  heal() {
    [523, 659, 784, 1046].forEach((n, i) => this.tone(n, 0.1, 'triangle', 0.06, i * 0.09));
  }

  levelUp() {
    [523, 587, 659, 784, 1046].forEach((n, i) => this.tone(n, 0.09, 'square', 0.06, i * 0.075));
  }

  catchSuccess() {
    [440, 554, 659, 880].forEach((n, i) => this.tone(n, 0.11, 'square', 0.06, i * 0.09));
  }
}
