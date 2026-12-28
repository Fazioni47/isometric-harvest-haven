import { tileTop } from "./iso";

/**
 * Câmera do mapa em Phaser (/sitio-beta): limites do terreno, elástico na borda, embalo ao
 * soltar o dedo e zoom suave. Funções puras, usadas pelo IsoMap quando o desenho é o Phaser.
 */
export interface View {
  x: number;
  y: number;
  z: number;
}

export interface Range {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/** Espaço acima do terreno para as construções altas e abaixo para a cerca da frente. */
const TOP_ROOM = 140;
const BOTTOM_ROOM = 30;

/**
 * Até onde o mapa pode ir: o meio da tela fica sempre sobre o terreno, então dá para chegar
 * até a borda dele, mas nunca perdê-lo de vista.
 */
export function viewRange(size: number, z: number, w: number, h: number): Range {
  const left = tileTop(0, size).x;
  const right = tileTop(size, 0).x;
  const top = tileTop(0, 0).y - TOP_ROOM;
  const bottom = tileTop(size, size).y + BOTTOM_ROOM;
  return {
    minX: w / 2 - z * right,
    maxX: w / 2 - z * left,
    minY: h / 2 - z * bottom,
    maxY: h / 2 - z * top,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Retângulo do cenário pintado, em coordenadas do mapa. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Menor zoom em que o cenário ainda cobre a tela inteira (sem aparecer a borda dele). */
export function coverZoom(rect: Rect, w: number, h: number): number {
  return Math.max(w / rect.w, h / rect.h);
}

/** Até onde a câmera pode ir sem que a borda do cenário entre na tela. */
export function coverRange(rect: Rect, z: number, w: number, h: number): Range {
  let minX = w - z * (rect.x + rect.w);
  let maxX = -z * rect.x;
  let minY = h - z * (rect.y + rect.h);
  let maxY = -z * rect.y;
  if (minX > maxX) minX = maxX = (minX + maxX) / 2;
  if (minY > maxY) minY = maxY = (minY + maxY) / 2;
  return { minX, maxX, minY, maxY };
}

/**
 * Junta os limites do terreno com os do cenário: onde os dois se cruzam, vale o cruzamento; se
 * não se cruzam num eixo, vale o do cenário, porque a borda dele nunca pode aparecer.
 */
export function withinScenery(terrain: Range, cover: Range): Range {
  const axis = (a0: number, a1: number, b0: number, b1: number): [number, number] => {
    const lo = Math.max(a0, b0);
    const hi = Math.min(a1, b1);
    return lo <= hi ? [lo, hi] : [b0, b1];
  };
  const [minX, maxX] = axis(terrain.minX, terrain.maxX, cover.minX, cover.maxX);
  const [minY, maxY] = axis(terrain.minY, terrain.maxY, cover.minY, cover.maxY);
  return { minX, maxX, minY, maxY };
}

/** Prende a câmera dentro dos limites. */
export function clampView(v: View, r: Range): View {
  return { x: clamp(v.x, r.minX, r.maxX), y: clamp(v.y, r.minY, r.maxY), z: v.z };
}

/** Passando do limite, o mapa vai cada vez menos, como um elástico (até `max` pontos). */
export function rubber(value: number, min: number, max: number, limit = 90): number {
  const pull = (d: number) => limit * (1 - 1 / ((d * 0.55) / limit + 1));
  if (value < min) return min - pull(min - value);
  if (value > max) return max + pull(value - max);
  return value;
}

export function rubberView(v: View, r: Range): View {
  return { x: rubber(v.x, r.minX, r.maxX), y: rubber(v.y, r.minY, r.maxY), z: v.z };
}

/** Velocidade do dedo (pontos por ms) a partir dos últimos movimentos, olhando só os 100 ms finais. */
export function releaseVelocity(samples: { t: number; x: number; y: number }[]): {
  vx: number;
  vy: number;
} {
  const last = samples.at(-1);
  if (!last) return { vx: 0, vy: 0 };
  const first = samples.find((s) => last.t - s.t <= 100) ?? last;
  const dt = last.t - first.t;
  if (dt < 8) return { vx: 0, vy: 0 };
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

/** Atrito do embalo por quadro de 16 ms. */
export const FRICTION = 0.93;
/** Abaixo disso (pontos por ms) o embalo para. */
export const STOP_SPEED = 0.02;
/** Rapidez com que o elástico puxa de volta e o zoom chega ao alvo (parte do caminho por quadro). */
export const SPRING = 0.22;

/**
 * Um passo do embalo: anda com a velocidade, perde força pelo atrito, e fora do limite freia
 * mais e é puxado de volta.
 */
export function momentumStep(
  v: View,
  vel: { vx: number; vy: number },
  dt: number,
  r: Range,
): { view: View; vel: { vx: number; vy: number }; done: boolean } {
  const f = FRICTION ** (dt / 16);
  let { vx, vy } = vel;
  let x = v.x + vx * dt;
  let y = v.y + vy * dt;
  const outX = x < r.minX || x > r.maxX;
  const outY = y < r.minY || y > r.maxY;
  vx *= outX ? f * f * f : f;
  vy *= outY ? f * f * f : f;
  const s = 1 - (1 - SPRING) ** (dt / 16);
  if (outX) x += (clamp(x, r.minX, r.maxX) - x) * s;
  if (outY) y += (clamp(y, r.minY, r.maxY) - y) * s;
  const slow = Math.hypot(vx, vy) < STOP_SPEED;
  const home =
    Math.abs(clamp(x, r.minX, r.maxX) - x) < 0.5 && Math.abs(clamp(y, r.minY, r.maxY) - y) < 0.5;
  if (slow) {
    vx = 0;
    vy = 0;
  }
  return { view: { x, y, z: v.z }, vel: { vx, vy }, done: slow && home };
}

/** Um passo do zoom suave até `target`, mantendo o ponto (px, py) da tela no mesmo lugar. */
export function zoomStep(
  v: View,
  target: number,
  px: number,
  py: number,
  dt: number,
): { view: View; done: boolean } {
  const s = 1 - (1 - SPRING) ** (dt / 16);
  const close = Math.abs(target - v.z) / target < 0.004;
  const z = close ? target : v.z + (target - v.z) * s;
  const k = z / v.z;
  return { view: { x: px - (px - v.x) * k, y: py - (py - v.y) * k, z }, done: close };
}
