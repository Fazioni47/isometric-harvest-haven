// Efeitos sonoros sintetizados com a Web Audio API (nenhum arquivo de áudio).
let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
}

function audio(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  delay: number,
  dur: number,
  type: OscillatorType = "sine",
  gain = 0.1,
  slideTo: number | null = null,
): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

function noise(delay: number, dur: number, gain: number, cutoff: number): void {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  click: () => tone(660, 0, 0.06, "triangle", 0.06),
  plow: () => {
    noise(0, 0.18, 0.25, 700);
    tone(110, 0, 0.14, "sine", 0.14, 60);
  },
  plant: () => {
    tone(420, 0, 0.09, "sine", 0.1, 640);
    tone(760, 0.07, 0.08, "sine", 0.07);
  },
  /** O som sobe de tom conforme a sequência de colheitas cresce. */
  harvest: (combo = 1) => {
    const k = 2 ** (Math.min(12, combo - 1) / 12);
    noise(0, 0.08, 0.1, 2500);
    tone(988 * k, 0.02, 0.09, "square", 0.05);
    tone(1319 * k, 0.1, 0.22, "square", 0.05);
    if (combo > 1) return;
    tone(1568, 0.34, 0.1, "sine", 0.07);
    tone(2093, 0.42, 0.3, "sine", 0.06);
  },
  golden: () => {
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.25, "triangle", 0.09));
  },
  buy: () => {
    tone(880, 0, 0.07, "square", 0.04);
    tone(1175, 0.07, 0.07, "square", 0.04);
    tone(1760, 0.14, 0.2, "triangle", 0.07);
  },
  place: () => {
    noise(0, 0.1, 0.2, 500);
    tone(180, 0, 0.12, "triangle", 0.12, 110);
  },
  remove: () => {
    noise(0, 0.14, 0.18, 1200);
    tone(300, 0, 0.14, "sawtooth", 0.05, 120);
  },
  /** Água caindo: chiado suave e gotinhas. */
  water: () => {
    noise(0, 0.32, 0.12, 1800);
    tone(1400, 0.05, 0.06, "sine", 0.05, 900);
    tone(1700, 0.16, 0.06, "sine", 0.04, 1100);
  },
  /** A foice cortando a planta seca. */
  sickle: () => {
    noise(0, 0.12, 0.22, 3500);
    tone(900, 0, 0.1, "sawtooth", 0.04, 300);
  },
  move: () => tone(520, 0, 0.08, "triangle", 0.07, 700),
  error: () => {
    tone(170, 0, 0.12, "sawtooth", 0.05);
    tone(130, 0.1, 0.16, "sawtooth", 0.05);
  },
  mission: () => {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.16, "triangle", 0.08));
  },
  levelUp: () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.22, "triangle", 0.1));
    tone(1568, 0.55, 0.5, "sine", 0.09);
  },
};
