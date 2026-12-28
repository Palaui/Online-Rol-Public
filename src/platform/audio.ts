import { type Ambience, AmbientVoices, SILENCE } from './ambientVoices.ts';

export type Mood = 'day' | 'night' | 'explore' | 'fight';
type Effect = 'step' | 'hit' | 'miss';
export const SAMPLES = [
  'blade',
  'bow',
  'blunt',
  'magic',
  'heal',
  'chest',
  'secret',
  'page',
  'quest',
  'quest-done',
  'coins',
] as const;
export type Sample = (typeof SAMPLES)[number];
const SAMPLE_VOLUME = 0.7;

export interface SoundPlayer {
  readonly setVolume: (volume: number) => void;
  readonly setMood: (mood: Mood) => void;
  readonly play: (effect: Effect) => void;
  readonly playSample: (sample: Sample) => void;
  readonly setAmbience: (ambience: Ambience) => void;
}

export const CHORDS: Readonly<Record<Mood, readonly (readonly number[])[]>> = {
  day: [
    [110, 165, 220, 277.2],
    [146.8, 220, 293.7, 370],
  ],
  night: [
    [82.4, 123.5, 164.8, 196],
    [110, 130.8, 164.8, 220],
  ],
  explore: [
    [110, 165, 220, 246.9],
    [98, 146.8, 196, 246.9],
  ],
  fight: [
    [73.4, 110, 146.8, 174.6],
    [82.4, 123.5, 164.8, 196],
  ],
};
const SWELL_EVERY: Readonly<Record<Mood, number>> = { day: 9, night: 11, explore: 10, fight: 7 };
const SWELL_RISE = 2.5;
const SWELL_HOLD = 1.5;
const SWELL_FALL = 1.4;
const SWELL_LENGTH = 10;
const BELLS: Readonly<Record<Mood, readonly number[]>> = {
  day: [440, 495, 550, 660, 733, 880],
  night: [330, 371, 396, 495, 528],
  explore: [440, 495, 550, 660],
  fight: [220, 233, 330, 349],
};
const BELL_EVERY: Readonly<Record<Mood, number>> = { day: 3.5, night: 5, explore: 6, fight: 2.4 };
const PAD_GAIN = 0.03;
const WIND_GAIN = 0.025;
const BELL_GAIN = 0.07;
const CRICKET_GAIN = 0.02;

function noiseBuffer(context: AudioContext, seconds: number): AudioBuffer {
  const buffer = context.createBuffer(
    1,
    Math.floor(context.sampleRate * seconds),
    context.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  return buffer;
}

class Engine {
  private readonly context: AudioContext;
  private readonly master: GainNode;
  private readonly noise: AudioBuffer;
  private mood: Mood = 'day';
  private nextSwell = 0;
  private chord = 0;
  private nextBell = 0;
  private nextCricket = 0;
  private readonly samples = new Map<Sample, Promise<AudioBuffer | null>>();
  private readonly voices: AmbientVoices;

  constructor(volume: number, mood: Mood) {
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = volume;
    this.master.connect(this.context.destination);
    this.noise = noiseBuffer(this.context, 2);
    this.startWind();
    this.voices = new AmbientVoices(this.context, this.master, this.noise);
    this.setMood(mood, true);
    window.setInterval(() => this.tick(), 250);
    document.addEventListener('visibilitychange', () => {
      void (document.hidden ? this.context.suspend() : this.context.resume());
    });
  }

  resume(): void {
    void this.context.resume();
  }

  setVolume(volume: number): void {
    this.master.gain.setTargetAtTime(volume, this.context.currentTime, 0.2);
  }

  setAmbience(ambience: Ambience): void {
    this.voices.set(ambience);
  }

  setMood(mood: Mood, first = false): void {
    if (mood === this.mood && !first) {
      return;
    }
    this.mood = mood;
    const now = this.context.currentTime;
    this.nextSwell = now + 0.5;
    this.nextBell = now + 1;
  }

  private swell(at: number): void {
    const chords = CHORDS[this.mood] ?? [];
    const notes = chords[this.chord % Math.max(chords.length, 1)] ?? [];
    this.chord += 1;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(PAD_GAIN, at + SWELL_RISE);
    gain.gain.setTargetAtTime(0, at + SWELL_RISE + SWELL_HOLD, SWELL_FALL);
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.mood === 'fight' ? 600 : 800;
    filter.connect(gain);
    gain.connect(this.master);
    for (const frequency of notes) {
      const voice = this.context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      voice.connect(filter);
      voice.start(at);
      voice.stop(at + SWELL_LENGTH);
    }
  }

  private startWind(): void {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    const gain = this.context.createGain();
    gain.gain.value = WIND_GAIN;
    const sway = this.context.createOscillator();
    sway.frequency.value = 0.07;
    const swayDepth = this.context.createGain();
    swayDepth.gain.value = WIND_GAIN * 0.7;
    sway.connect(swayDepth).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    sway.start();
  }

  private tick(): void {
    const now = this.context.currentTime;
    if (this.context.state !== 'running') {
      return;
    }
    if (now >= this.nextSwell) {
      this.swell(now);
      this.nextSwell = now + SWELL_EVERY[this.mood] * (0.85 + Math.random() * 0.3);
    }
    if (now >= this.nextBell) {
      const notes = BELLS[this.mood] ?? [];
      const note = notes[Math.floor(Math.random() * notes.length)];
      if (note) {
        this.bell(note, now);
      }
      this.nextBell = now + BELL_EVERY[this.mood] * (0.6 + Math.random() * 0.8);
    }
    this.voices.tick(now);
    if (this.mood === 'night' && now >= this.nextCricket) {
      this.cricket(now);
      this.nextCricket = now + 0.8 + Math.random() * 2.5;
    }
  }

  private bell(frequency: number, at: number): void {
    const voice = this.context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(BELL_GAIN, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.4);
    voice.connect(gain).connect(this.master);
    voice.start(at);
    voice.stop(at + 2.5);
  }

  private cricket(at: number): void {
    for (let chirp = 0; chirp < 3; chirp += 1) {
      const start = at + chirp * 0.09;
      const voice = this.context.createOscillator();
      voice.frequency.value = 4200;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(CRICKET_GAIN, start + 0.01);
      gain.gain.linearRampToValueAtTime(0, start + 0.05);
      voice.connect(gain).connect(this.master);
      voice.start(start);
      voice.stop(start + 0.06);
    }
  }

  playSample(sample: Sample) {
    const loaded =
      this.samples.get(sample) ??
      fetch(sampleUrl(sample))
        .then((response) => (response.ok ? response.arrayBuffer() : null))
        .then((bytes) => (bytes ? this.context.decodeAudioData(bytes) : null))
        .catch(() => null);
    this.samples.set(sample, loaded);
    void loaded.then((buffer) => {
      if (!buffer) {
        return;
      }
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      gain.gain.value = SAMPLE_VOLUME;
      source.buffer = buffer;
      source.connect(gain).connect(this.master);
      source.start();
    });
  }

  play(effect: Effect): void {
    const at = this.context.currentTime;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    const length = effect === 'step' ? 0.09 : effect === 'hit' ? 0.22 : 0.3;
    filter.type = effect === 'miss' ? 'highpass' : 'bandpass';
    filter.frequency.setValueAtTime(effect === 'step' ? 320 : effect === 'hit' ? 900 : 1200, at);
    if (effect === 'miss') {
      filter.frequency.exponentialRampToValueAtTime(4000, at + length);
    }
    gain.gain.setValueAtTime(effect === 'step' ? 0.25 : 0.4, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at, Math.random());
    source.stop(at + length);
    if (effect === 'hit') {
      const thump = this.context.createOscillator();
      thump.frequency.setValueAtTime(140, at);
      thump.frequency.exponentialRampToValueAtTime(50, at + 0.2);
      const body = this.context.createGain();
      body.gain.setValueAtTime(0.5, at);
      body.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
      thump.connect(body).connect(this.master);
      thump.start(at);
      thump.stop(at + 0.26);
    }
  }
}

export function sampleUrl(sample: Sample): string {
  return `audio/sfx/${sample}.ogg`;
}

export function createSoundPlayer(): SoundPlayer {
  let engine: Engine | null = null;
  let volume = 0;
  let mood: Mood = 'day';
  let ambience: Ambience = SILENCE;
  let touched = false;
  const wake = () => {
    if (volume <= 0 || !touched) {
      return;
    }
    if (!engine && typeof AudioContext !== 'undefined') {
      engine = new Engine(volume, mood);
      engine.setAmbience(ambience);
    }
    engine?.resume();
  };
  const touch = () => {
    touched = true;
    wake();
  };
  window.addEventListener('pointerdown', touch);
  window.addEventListener('keydown', touch);
  return {
    setVolume: (next) => {
      volume = next;
      engine?.setVolume(next);
      if (next > 0) {
        wake();
      }
    },
    setMood: (next) => {
      mood = next;
      engine?.setMood(next);
    },
    play: (effect) => {
      if (volume > 0) {
        engine?.play(effect);
      }
    },
    setAmbience: (next) => {
      ambience = next;
      engine?.setAmbience(next);
    },
    playSample: (sample) => {
      if (volume > 0) {
        engine?.playSample(sample);
      }
    },
  };
}
