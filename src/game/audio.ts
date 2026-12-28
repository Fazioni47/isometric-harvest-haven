// Efeitos sonoros sintetizados com a Web Audio API (nenhum arquivo de áudio).
let ctx: AudioContext | null = null;
let muted = false;
/** Silêncio pedido de fora do jogo (portal de jogos ou anúncio na tela). Vence o botão de som. */
let forced = false;

export function setMuted(value: boolean): void {
  muted = value;
}

export function setForcedMute(value: boolean): void {
  forced = value;
  if (ctx && forced && ctx.state === "running") void ctx.suspend();
}

function audio(): AudioContext | null {
  if (muted || forced || typeof window === "undefined") return null;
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

/** Moeda: duas parciais agudas que somem rápido, como metal batendo. */
function coin(freq: number, delay: number): void {
  tone(freq, delay, 0.18, "triangle", 0.07);
  tone(freq * 2.76, delay, 0.08, "sine", 0.025);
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
  /** Tinido metálico duplo de moeda; o som sobe de tom conforme a sequência cresce. */
  harvest: (combo = 1) => {
    const k = 2 ** (Math.min(12, combo - 1) / 12);
    noise(0, 0.06, 0.08, 2500);
    coin(1976 * k, 0.02);
    coin(2637 * k, 0.11);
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
  /** Fanfarra curta de 4 notas. */
  levelUp: () => {
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.16, "square", 0.06));
    tone(1047, 0.36, 0.55, "square", 0.07);
    tone(1047, 0.36, 0.55, "triangle", 0.08);
  },
  /** Motor de máquina pegando e roncando. */
  engine: () => {
    tone(55, 0, 0.5, "sawtooth", 0.07, 85);
    tone(110, 0.02, 0.45, "square", 0.025, 150);
    noise(0, 0.5, 0.12, 400);
  },
  /** Som do bicho ao coletar: cacarejo, mugido, ronco, balido ou relincho. */
  animal: (kind: string) => {
    if (/galinha|pato|peru|ganso|avestruz|galinheiro/.test(kind)) {
      [0, 0.09, 0.17].forEach((d, i) => tone(i === 2 ? 1100 : 820, d, 0.07, "square", 0.035, 600));
    } else if (/vaca/.test(kind)) {
      tone(190, 0, 0.75, "sawtooth", 0.05, 130);
      tone(380, 0, 0.75, "sine", 0.025, 260);
    } else if (/porco/.test(kind)) {
      tone(320, 0, 0.12, "sawtooth", 0.045, 200);
      tone(300, 0.16, 0.14, "sawtooth", 0.045, 180);
    } else if (/ovelha|cabra/.test(kind)) {
      [0, 0.06, 0.12, 0.18, 0.24].forEach((d, i) =>
        tone(i % 2 ? 470 : 520, d, 0.08, "sawtooth", 0.03),
      );
    } else if (/cavalo|potrinho/.test(kind)) {
      tone(700, 0, 0.45, "sawtooth", 0.035, 1100);
      tone(900, 0.3, 0.35, "sawtooth", 0.03, 450);
    } else if (/cachorro/.test(kind)) {
      tone(520, 0, 0.09, "square", 0.05, 300);
      tone(520, 0.15, 0.09, "square", 0.05, 300);
    } else if (/gato/.test(kind)) {
      tone(700, 0, 0.4, "triangle", 0.05, 950);
    } else if (/coelho/.test(kind)) {
      tone(1400, 0, 0.05, "sine", 0.04);
    } else if (/colmeia/.test(kind)) {
      tone(230, 0, 0.6, "sawtooth", 0.025, 250);
    }
  },
};
