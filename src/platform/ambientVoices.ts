export const AMBIENT_SOUNDS = ['birds', 'water', 'fire', 'drips', 'murmur', 'frogs'] as const;
type AmbientSound = (typeof AMBIENT_SOUNDS)[number];
export type Ambience = Readonly<Record<AmbientSound, number>>;

export const SILENCE: Ambience = { birds: 0, water: 0, fire: 0, drips: 0, murmur: 0, frogs: 0 };

const WATER_GAIN = 0.05;
const RUMBLE_GAIN = 0.035;
const MURMUR_GAIN = 0.03;
const CHIRP_GAIN = 0.022;
const DRIP_GAIN = 0.05;
const CRACKLE_GAIN = 0.06;
const CROAK_GAIN = 0.03;
const MURMUR_BANDS = [380, 720, 1150];
const SYLLABLES_PER_TICK = 3;
const SYLLABLE_SECONDS = 0.08;
const EASE = 0.4;

function looped(context: AudioContext, noise: AudioBuffer): AudioBufferSourceNode {
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.start(0, Math.random() * noise.duration);
  return source;
}

export class AmbientVoices {
  private readonly context: AudioContext;
  private readonly noise: AudioBuffer;
  private readonly out: AudioNode;
  private readonly water: GainNode;
  private readonly rumble: GainNode;
  private readonly murmur: GainNode[];
  private levels: Ambience = SILENCE;

  constructor(context: AudioContext, out: AudioNode, noise: AudioBuffer) {
    this.context = context;
    this.out = out;
    this.noise = noise;
    this.water = this.bed(500, 0.7, 1400);
    const sway = context.createOscillator();
    sway.frequency.value = 0.15;
    const swayDepth = context.createGain();
    swayDepth.gain.value = 0.012;
    sway.connect(swayDepth).connect(this.water.gain);
    sway.start();
    this.rumble = this.bed(90, 0.5, 220);
    this.murmur = MURMUR_BANDS.map((frequency) => this.bed(frequency, 4, 2400));
  }

  private bed(frequency: number, quality: number, ceiling: number): GainNode {
    const band = this.context.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = frequency;
    band.Q.value = quality;
    const lowpass = this.context.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = ceiling;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    looped(this.context, this.noise).connect(band).connect(lowpass).connect(gain).connect(this.out);
    return gain;
  }

  set(levels: Ambience): void {
    this.levels = levels;
    const now = this.context.currentTime;
    this.water.gain.setTargetAtTime(levels.water * WATER_GAIN, now, EASE);
    this.rumble.gain.setTargetAtTime(levels.fire * RUMBLE_GAIN, now, EASE);
    if (levels.murmur === 0) {
      for (const band of this.murmur) {
        band.gain.setTargetAtTime(0, now, EASE);
      }
    }
  }

  tick(now: number): void {
    const { levels } = this;
    if (levels.murmur > 0) {
      for (const band of this.murmur) {
        for (let syllable = 0; syllable < SYLLABLES_PER_TICK; syllable += 1) {
          band.gain.setTargetAtTime(
            Math.random() * levels.murmur * MURMUR_GAIN,
            now + syllable * SYLLABLE_SECONDS,
            0.03,
          );
        }
      }
    }
    if (Math.random() < levels.birds * 0.35) {
      this.chirp(now + Math.random() * 0.2);
    }
    if (Math.random() < levels.drips * 0.12) {
      this.drip(now + Math.random() * 0.2);
    }
    if (Math.random() < levels.fire * 0.6) {
      this.crackle(now + Math.random() * 0.2);
    }
    if (Math.random() < levels.frogs * 0.25) {
      this.croak(now + Math.random() * 0.2);
    }
  }

  private tone(
    type: OscillatorType,
    from: number,
    to: number,
    at: number,
    length: number,
    peak: number,
  ) {
    const voice = this.context.createOscillator();
    voice.type = type;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + length);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    voice.connect(gain).connect(this.out);
    voice.start(at);
    voice.stop(at + length + 0.02);
  }

  private chirp(at: number): void {
    const base = 2600 + Math.random() * 1800;
    const notes = 2 + Math.floor(Math.random() * 3);
    for (let note = 0; note < notes; note += 1) {
      const start = at + note * 0.09;
      this.tone('sine', base, base * (1.15 + Math.random() * 0.3), start, 0.06, CHIRP_GAIN);
    }
  }

  private drip(at: number): void {
    const pitch = 1100 + Math.random() * 900;
    this.tone('sine', pitch, pitch * 0.55, at, 0.12, DRIP_GAIN);
    this.tone('sine', pitch, pitch * 0.55, at + 0.19, 0.12, DRIP_GAIN * 0.35);
  }

  private crackle(at: number): void {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800 + Math.random() * 2000;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(CRACKLE_GAIN * (0.4 + Math.random() * 0.6), at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.02);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(at, Math.random() * this.noise.duration);
    source.stop(at + 0.03);
  }

  private croak(at: number): void {
    const pitch = 110 + Math.random() * 60;
    for (let pulse = 0; pulse < 3; pulse += 1) {
      this.tone('triangle', pitch, pitch * 0.9, at + pulse * 0.07, 0.045, CROAK_GAIN);
    }
  }
}
