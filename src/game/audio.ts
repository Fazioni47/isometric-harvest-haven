// Sons do Sítio: efeitos gravados (ElevenLabs, em public/sitio-arte/sons) com os sintetizados
// (Web Audio) de reserva enquanto os arquivos não chegam; música calma e som de fundo da fazenda.
// Nada toca antes do primeiro toque na tela (regra dos navegadores).
let ctx: AudioContext | null = null;
let muted = false;
/** Silêncio pedido de fora do jogo (portal de jogos ou anúncio na tela). Vence os botões de som. */
let forced = false;

export function setMuted(value: boolean): void {
  muted = value;
}

export function setForcedMute(value: boolean): void {
  forced = value;
  if (!ctx) return;
  if (forced) {
    player?.pause();
    if (ctx.state === "running") void ctx.suspend();
  } else if (!document.hidden) {
    if (ctx.state === "suspended") void ctx.resume();
    if (musicOn && started && player && player.currentTime > 0 && !player.ended) {
      void player.play().catch(() => undefined);
    }
  }
}

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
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
  return ctx;
}

let master: AudioNode | null = null;
/** Saída de todos os sons: um limitador que segura o volume somado abaixo de um teto. */
function out(ac: AudioContext): AudioNode {
  if (!master) {
    try {
      const lim = ac.createDynamicsCompressor();
      lim.threshold.value = -12;
      lim.knee.value = 6;
      lim.ratio.value = 12;
      lim.attack.value = 0.005;
      lim.release.value = 0.25;
      lim.connect(ac.destination);
      master = lim;
    } catch {
      master = ac.destination;
    }
  }
  return master;
}

function audio(): AudioContext | null {
  if (muted || forced) return null;
  const ac = context();
  if (!ac) return null;
  if (ac.state === "suspended") void ac.resume();
  return ac;
}

// ---------- Efeitos gravados ----------

const SOUND_BASE = "/sitio-arte/sons/";
/** Volume geral dos efeitos gravados (baixo por padrão). */
const SFX_VOLUME = 0.45;

/** Cada efeito: arquivos (um é sorteado a cada vez) e volume próprio. */
const SAMPLES: Record<string, { files: string[]; gain: number }> = {
  clique: { files: ["clique-1", "clique-2", "clique-3"], gain: 0.45 },
  abrir: { files: ["abrir-1", "abrir-2"], gain: 0.5 },
  arar: { files: ["arar-1", "arar-2", "arar-3"], gain: 0.7 },
  plantar: { files: ["plantar-1"], gain: 0.7 },
  regar: { files: ["regar-1", "regar-2", "regar-3"], gain: 0.6 },
  colher: { files: ["colher-1", "colher-2"], gain: 0.75 },
  moeda: { files: ["moeda-1"], gain: 0.5 },
  comprar: { files: ["comprar-1", "comprar-2"], gain: 0.6 },
  colocar: { files: ["colocar-1"], gain: 0.7 },
  remover: { files: ["remover-1", "remover-2"], gain: 0.6 },
  erro: { files: ["erro-1", "erro-2"], gain: 0.55 },
  nivel: { files: ["nivel-1", "nivel-2"], gain: 0.7 },
  missao: { files: ["missao-1", "missao-2"], gain: 0.65 },
  dourada: { files: ["dourada-1"], gain: 0.6 },
  trator: { files: ["trator-1", "trator-2", "trator-3"], gain: 0.5 },
  foice: { files: ["foice-1", "foice-2", "foice-3"], gain: 0.7 },
  galinha: { files: ["galinha-1", "galinha-2"], gain: 0.6 },
  vaca: { files: ["vaca-1", "vaca-2"], gain: 0.6 },
  porco: { files: ["porco-1", "porco-2"], gain: 0.6 },
  ovelha: { files: ["ovelha-1", "ovelha-2"], gain: 0.6 },
  cavalo: { files: ["cavalo-1", "cavalo-2"], gain: 0.6 },
  cachorro: { files: ["cachorro-1", "cachorro-2"], gain: 0.55 },
  gato: { files: ["gato-1", "gato-2"], gain: 0.6 },
  abelhas: { files: ["abelhas-1", "abelhas-2"], gain: 0.45 },
  pato: { files: ["pato-1", "pato-2"], gain: 0.6 },
  corvo: { files: ["corvo-1", "corvo-2"], gain: 0.5 },
};

const buffers = new Map<string, AudioBuffer>();
/** Quando cada efeito tocou por último (a colheitadeira colhe vários de uma vez). */
const lastPlayed = new Map<string, number>();
let samplesRequested = false;

async function loadBuffer(ac: AudioContext, file: string): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(`${SOUND_BASE}${file}.mp3`);
    if (!res.ok) return null;
    const data = await res.arrayBuffer();
    return await new Promise<AudioBuffer>((resolve, reject) => {
      // A forma com callbacks funciona também nos Safaris antigos.
      const p = ac.decodeAudioData(data, resolve, reject);
      if (p && typeof p.then === "function") p.then(resolve, reject);
    });
  } catch {
    return null;
  }
}

function loadSamples(ac: AudioContext): void {
  if (samplesRequested || typeof fetch === "undefined") return;
  samplesRequested = true;
  for (const { files } of Object.values(SAMPLES)) {
    for (const f of files) {
      void loadBuffer(ac, f).then((b) => {
        if (b) buffers.set(f, b);
      });
    }
  }
}

/** Toca um efeito gravado. Devolve false se o arquivo ainda não chegou (aí entra o sintetizado). */
function sample(name: string, rate = 1): boolean {
  const ac = audio();
  if (!ac) return true; // sem som: nada a fazer, e também não sintetiza
  loadSamples(ac);
  const def = SAMPLES[name];
  if (!def) return false;
  const ready = def.files.filter((f) => buffers.has(f));
  if (ready.length === 0) return false;
  const nowMs = ac.currentTime * 1000;
  if (nowMs - (lastPlayed.get(name) ?? -1e9) < 70) return true;
  lastPlayed.set(name, nowMs);
  const buffer = buffers.get(ready[Math.floor(Math.random() * ready.length)]!)!;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  const g = ac.createGain();
  g.gain.value = def.gain * SFX_VOLUME;
  src.connect(g).connect(out(ac));
  src.start();
  duckMusic(ac);
  return true;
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
  osc.connect(g).connect(out(ac));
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
  src.connect(filter).connect(g).connect(out(ac));
  src.start(t);
}

/** Moeda: duas parciais agudas que somem rápido, como metal batendo. */
function coin(freq: number, delay: number): void {
  tone(freq, delay, 0.18, "triangle", 0.07);
  tone(freq * 2.76, delay, 0.08, "sine", 0.025);
}

/** Os sons sintetizados de antes: reserva enquanto os gravados carregam (ou se não carregarem). */
const synth = {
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

/** Qual gravação de bicho combina com cada tipo de animal ou abrigo. */
export function animalSample(kind: string): string | null {
  if (/pato|ganso/.test(kind)) return "pato";
  if (/galinha|peru|avestruz|galinheiro|pavao|pavão/.test(kind)) return "galinha";
  if (/vaca|boi|bezerr/.test(kind)) return "vaca";
  if (/porco/.test(kind)) return "porco";
  if (/ovelha|cabra/.test(kind)) return "ovelha";
  if (/cavalo|potrinho|burro|jumento/.test(kind)) return "cavalo";
  if (/cachorro/.test(kind)) return "cachorro";
  if (/gato/.test(kind)) return "gato";
  if (/colmeia|abelha/.test(kind)) return "abelhas";
  if (/corvo/.test(kind)) return "corvo";
  return null;
}

/** Leve variação de tom para o mesmo som não cansar. */
const vary = () => 0.94 + Math.random() * 0.12;

export const sfx = {
  click: () => sample("clique") || synth.click(),
  /** Janela ou loja abrindo. */
  open: () => sample("abrir") || synth.click(),
  plow: () => sample("arar", vary()) || synth.plow(),
  plant: () => sample("plantar", vary()) || synth.plant(),
  /** Colheita: o som da planta saindo e a moeda, que sobe de tom conforme a sequência cresce. */
  harvest: (combo = 1) => {
    const k = 2 ** (Math.min(12, combo - 1) / 12);
    const a = sample("colher", vary());
    const b = sample("moeda", k);
    if (!a && !b) synth.harvest(combo);
  },
  golden: () => sample("dourada") || synth.golden(),
  buy: () => sample("comprar") || synth.buy(),
  place: () => sample("colocar", vary()) || synth.place(),
  remove: () => sample("remover") || synth.remove(),
  water: () => sample("regar", vary()) || synth.water(),
  sickle: () => sample("foice", vary()) || synth.sickle(),
  move: () => sample("clique", 1.15) || synth.move(),
  error: () => sample("erro") || synth.error(),
  mission: () => sample("missao") || synth.mission(),
  levelUp: () => sample("nivel") || synth.levelUp(),
  engine: () => sample("trator") || synth.engine(),
  animal: (kind: string) => {
    const name = animalSample(kind);
    if (name && sample(name, vary())) return;
    synth.animal(kind);
  },
};

// ---------- Música e som de fundo ----------

const MUSIC_KEY = "sitio-musica";
/** Volumes baixos por padrão: a música fica de fundo, longe dos efeitos. */
const MUSIC_VOLUME = 0.22;
const AMBIENT_VOLUME = 0.16;
/**
 * Como no Minecraft: de vez em quando uma música sorteada (nunca a mesma seguida) entra devagar,
 * toca, some devagar, e fica um bom silêncio só com o som de fundo da fazenda até a próxima.
 */
const TRACKS = ["musica-1", "musica-2", "viola-1"];
/** Silêncio entre uma música e a próxima: de 2 a 5 minutos. */
const GAP_MIN_MS = 120_000;
const GAP_MAX_MS = 300_000;
/** A primeira música começa pouco depois do primeiro toque (e logo depois de ligar a música). */
const FIRST_DELAY_MS = 10_000;
/** Segundos para a música entrar e para sumir no fim. */
const FADE_IN_S = 4;
const FADE_OUT_S = 6;
/** Os mp3 terminam com ~1 s de silêncio: o sumiço começa antes dele. */
const TAIL_S = 1;

let musicOn = readMusicPref();
let musicGain: GainNode | null = null;
let ambientGain: GainNode | null = null;
let ambientSrc: AudioBufferSourceNode | null = null;
let ambientBuffer: AudioBuffer | null = null;
let player: HTMLAudioElement | null = null;
let nextTimer: number | null = null;
let lastTrack = -1;
let fadingOut = false;
let started = false;

function readMusicPref(): boolean {
  try {
    return typeof localStorage === "undefined" || localStorage.getItem(MUSIC_KEY) !== "0";
  } catch {
    return true;
  }
}

export function isMusicOn(): boolean {
  return musicOn;
}

/** Liga ou desliga a música e o som de fundo (guardado neste aparelho). */
export function setMusicOn(value: boolean): void {
  musicOn = value;
  try {
    localStorage.setItem(MUSIC_KEY, value ? "1" : "0");
  } catch {
    // sem armazenamento: vale só nesta visita
  }
  if (!started) return;
  if (value) startLoops();
  else stopLoops();
}

function fade(g: GainNode | null, to: number, secs = 1.5): void {
  if (!g || !ctx) return;
  const t = ctx.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(g.gain.value, t);
  g.gain.linearRampToValueAtTime(to, t + secs);
}

/** A música abaixa um pouco quando toca um efeito, para a ação ficar clara, e volta devagar. */
const DUCK = 0.6;
let duckGain: GainNode | null = null;
function duckMusic(ac: AudioContext): void {
  if (!duckGain) return;
  const t = ac.currentTime;
  const g = duckGain.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.setTargetAtTime(DUCK, t, 0.03);
  g.setTargetAtTime(1, t + 0.35, 0.4);
}

function startAmbient(ac: AudioContext): void {
  if (!ambientGain) {
    ambientGain = ac.createGain();
    ambientGain.gain.value = 0;
    ambientGain.connect(out(ac));
  }
  const play = (buffer: AudioBuffer) => {
    if (ambientSrc || !musicOn) return;
    ambientSrc = ac.createBufferSource();
    ambientSrc.buffer = buffer;
    ambientSrc.loop = true;
    // Pula o silencinho que o mp3 põe nas pontas, para o loop não dar soluço.
    ambientSrc.loopStart = Math.min(0.06, buffer.duration / 4);
    ambientSrc.loopEnd = Math.max(ambientSrc.loopStart + 0.1, buffer.duration - 0.06);
    ambientSrc.connect(ambientGain!);
    ambientSrc.start();
    fade(ambientGain, AMBIENT_VOLUME, 3);
  };
  if (ambientBuffer) play(ambientBuffer);
  else
    void loadBuffer(ac, "ambiente-1").then((b) => {
      if (!b) return;
      ambientBuffer = b;
      play(b);
    });
}

function scheduleNext(delay: number): void {
  if (nextTimer !== null) window.clearTimeout(nextTimer);
  nextTimer = window.setTimeout(playTrack, delay);
}

function playTrack(): void {
  nextTimer = null;
  const ac = context();
  if (!ac || !musicOn) return;
  if (!player) {
    player = new Audio();
    player.preload = "auto";
    player.crossOrigin = "anonymous";
    // Passa pela Web Audio para o volume funcionar também no iPhone.
    try {
      musicGain = ac.createGain();
      musicGain.gain.value = 0;
      duckGain = ac.createGain();
      ac.createMediaElementSource(player).connect(musicGain).connect(duckGain).connect(out(ac));
    } catch {
      musicGain = null;
      player.volume = MUSIC_VOLUME;
    }
    player.addEventListener("ended", () =>
      scheduleNext(GAP_MIN_MS + Math.random() * (GAP_MAX_MS - GAP_MIN_MS)),
    );
    player.addEventListener("error", () => scheduleNext(GAP_MAX_MS));
    // Perto do fim, a música some devagar.
    player.addEventListener("timeupdate", () => {
      const p = player!;
      if (fadingOut || !musicGain || !Number.isFinite(p.duration)) return;
      // Música curta (a viola tem 22 s) some mais rápido, para não perder metade dela.
      const secs = Math.min(FADE_OUT_S, p.duration * 0.15);
      if (p.duration - p.currentTime <= secs + TAIL_S) {
        fadingOut = true;
        fade(musicGain, 0, secs);
      }
    });
  }
  // Sorteia entre as músicas, sem repetir a última.
  let i = Math.floor(Math.random() * TRACKS.length);
  if (i === lastTrack && TRACKS.length > 1) i = (i + 1) % TRACKS.length;
  lastTrack = i;
  player.src = `${SOUND_BASE}${TRACKS[i]}.mp3`;
  fadingOut = false;
  if (musicGain) {
    // A música entra devagar.
    const t = ac.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(0, t);
    musicGain.gain.linearRampToValueAtTime(MUSIC_VOLUME, t + FADE_IN_S);
  }
  void player.play().catch(() => scheduleNext(GAP_MIN_MS));
}

function startLoops(): void {
  const ac = context();
  if (!ac) return;
  if (ac.state === "suspended" && !forced) void ac.resume();
  startAmbient(ac);
  if (player && !player.paused) return;
  if (player && player.currentTime > 0 && !player.ended) {
    void player.play().catch(() => undefined);
    return;
  }
  scheduleNext(FIRST_DELAY_MS);
}

function stopLoops(): void {
  if (nextTimer !== null) window.clearTimeout(nextTimer);
  nextTimer = null;
  player?.pause();
  if (ambientSrc) {
    const src = ambientSrc;
    ambientSrc = null;
    fade(ambientGain, 0, 0.6);
    window.setTimeout(() => {
      try {
        src.stop();
      } catch {
        // já parado
      }
    }, 700);
  }
}

/**
 * Prepara a música e o som de fundo do Sítio. Eles começam no primeiro toque na tela
 * (os navegadores não deixam tocar antes) e param quando a aba fica escondida.
 * Devolve uma função que desliga tudo ao sair do jogo.
 */
export function startSoundtrack(): () => void {
  if (typeof window === "undefined") return () => undefined;
  const begin = () => {
    window.removeEventListener("pointerdown", begin);
    window.removeEventListener("keydown", begin);
    const ac = context();
    if (!ac) return;
    started = true;
    if (!forced) void ac.resume();
    loadSamples(ac);
    if (musicOn) startLoops();
  };
  const onVisible = () => {
    if (!ctx || !started) return;
    if (document.hidden) {
      player?.pause();
      void ctx.suspend();
    } else if (!forced) {
      void ctx.resume();
      if (musicOn && player && player.currentTime > 0 && !player.ended) {
        void player.play().catch(() => undefined);
      }
    }
  };
  window.addEventListener("pointerdown", begin);
  window.addEventListener("keydown", begin);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    window.removeEventListener("pointerdown", begin);
    window.removeEventListener("keydown", begin);
    document.removeEventListener("visibilitychange", onVisible);
    stopLoops();
    started = false;
  };
}
