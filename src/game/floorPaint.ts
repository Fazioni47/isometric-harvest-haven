/**
 * Chão pintado em pedacinhos (30/12/2026). A primeira versão do chão emendado (FloorLayer em SVG)
 * usava máscara e recorte do tamanho do mundo inteiro. No iPhone o Safari transforma cada máscara
 * numa imagem do tamanho do que ela cobre, na escala da tela: na Fazenda do Fazioni, com caminhos
 * de ponta a ponta, isso passava de centenas de MB e a página caía ("Um problema ocorreu
 * repetidamente"). Agora cada quadrado de chão vira uma imagem pequena, pintada uma vez num canvas,
 * com a mesma textura, beirada ondulada e cantos de antes; o total de pixels tem teto.
 */
import { ORIGIN_X, ORIGIN_Y, tileTop } from "./iso";
import {
  FLOOR_STYLE,
  FLOOR_TEX_PX,
  FLOOR_TEX_TILES,
  type FloorKind,
  type FloorShapes,
} from "./floors";

type Pt = { x: number; y: number };
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Um quadrado de chão: o losango (um pouco maior, para não abrir fresta) e a caixa da imagem. */
export interface FloorPiece {
  key: string;
  kind: FloorKind;
  diamond: Pt[];
  box: Box;
}

/** Teto de pixels somando todas as imagens do chão (cerca de 40 MB na memória). */
export const FLOOR_MAX_PIXELS = 10_000_000;
/** Pixels da imagem por ponto do mundo: nítido no zoom normal de um celular. */
export const FLOOR_MAX_SCALE = 2.5;
const FLOOR_MIN_SCALE = 1;
/** Folga em volta do losango, para a borda suavizada não ser cortada. */
const PAD = 2;

/** Textura no chão isométrico: 1 quadrado do mundo = FLOOR_TEX_PX / FLOOR_TEX_TILES pontos. */
const K = FLOOR_TEX_TILES / FLOOR_TEX_PX;
export const FLOOR_TEX_MATRIX: [number, number, number, number, number, number] = [
  48 * K,
  24 * K,
  -48 * K,
  24 * K,
  ORIGIN_X,
  ORIGIN_Y,
];

/** O mesmo losango que o SVG usava (diamondPoints com -0.6): cobre a emenda entre vizinhos. */
export function floorDiamond(col: number, row: number): Pt[] {
  const t = tileTop(col, row);
  const r = tileTop(col + 1, row);
  const b = tileTop(col + 1, row + 1);
  const l = tileTop(col, row + 1);
  return [
    { x: t.x, y: t.y - 0.6 },
    { x: r.x + 1.2, y: r.y },
    { x: b.x, y: b.y + 0.6 },
    { x: l.x - 1.2, y: l.y },
  ];
}

export function boxOf(pts: Pt[], grow = 0): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    if (p.x < x0) x0 = p.x;
    if (p.y < y0) y0 = p.y;
    if (p.x > x1) x1 = p.x;
    if (p.y > y1) y1 = p.y;
  }
  return { x0: x0 - grow, y0: y0 - grow, x1: x1 + grow, y1: y1 + grow };
}

const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Quadrados de chão na ordem de pintura (por tipo, como as camadas do SVG) e a escala das imagens. */
export function floorPieces(shapes: FloorShapes): { pieces: FloorPiece[]; scale: number } {
  const kinds: FloorKind[] = [];
  for (const t of shapes.tiles) if (!kinds.includes(t.kind)) kinds.push(t.kind);
  const pieces: FloorPiece[] = [];
  for (const kind of kinds) {
    for (const t of shapes.tiles) {
      if (t.kind !== kind) continue;
      const diamond = floorDiamond(t.col, t.row);
      const box = boxOf(diamond, PAD);
      box.x0 = Math.floor(box.x0);
      box.y0 = Math.floor(box.y0);
      box.x1 = Math.ceil(box.x1);
      box.y1 = Math.ceil(box.y1);
      pieces.push({ key: `${kind}:${t.col},${t.row}`, kind, diamond, box });
    }
  }
  let area = 0;
  for (const p of pieces) area += (p.box.x1 - p.box.x0) * (p.box.y1 - p.box.y0);
  const scale =
    area > 0
      ? Math.min(FLOOR_MAX_SCALE, Math.max(FLOOR_MIN_SCALE, Math.sqrt(FLOOR_MAX_PIXELS / area)))
      : FLOOR_MAX_SCALE;
  return { pieces, scale };
}

const textures = new Map<string, Promise<HTMLImageElement | null>>();

function loadTexture(url: string): Promise<HTMLImageElement | null> {
  let p = textures.get(url);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    textures.set(url, p);
  }
  return p;
}

function trace(ctx: CanvasRenderingContext2D, pts: Pt[], close: boolean) {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  if (close) ctx.closePath();
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), "image/png");
    } catch {
      resolve(null);
    }
  });
}

export interface FloorImage {
  key: string;
  box: Box;
  url: string;
}

/**
 * Imagens já pintadas, por quadrado e vizinhança: ao colocar um caminho só os quadrados em volta
 * são pintados de novo, e voltar a uma fazenda já vista não pinta nada.
 */
const painted = new Map<string, string>();
const PAINTED_MAX = 2500;

function remember(key: string, url: string) {
  painted.delete(key);
  painted.set(key, url);
  while (painted.size > PAINTED_MAX) {
    const oldest = painted.keys().next().value;
    if (oldest === undefined) break;
    const u = painted.get(oldest);
    painted.delete(oldest);
    if (u) URL.revokeObjectURL(u);
  }
}

/** Tudo de que a imagem de um quadrado depende: tipo, lugar e o chão em volta (até 2 quadrados). */
function pieceKey(
  piece: FloorPiece,
  col: number,
  row: number,
  kindAt: Map<string, string>,
  scale: number,
): string {
  const near: string[] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      near.push(kindAt.get(`${col + dc},${row + dr}`)?.slice(0, 3) ?? "");
    }
  }
  return `${scale}|${piece.key}|${near.join(",")}`;
}

/** Quantas imagens novas pintar antes de mostrar (o chão aparece aos poucos, sem travar). */
const BATCH = 12;

/**
 * Pinta cada quadrado de chão numa imagem pequena e chama `onUpdate` com a lista (na ordem de
 * pintura) conforme as imagens ficam prontas. `objects` são as peças de chão e as pontes da
 * fazenda; `stop()` interrompe no meio. Enquanto um quadrado é pintado de novo, continua a imagem
 * que estava na tela (`shown`), para o chão não piscar.
 */
export async function paintFloor(
  shapes: FloorShapes,
  objects: { kind: string; col: number; row: number }[],
  onUpdate: (images: FloorImage[]) => void,
  stop: () => boolean = () => false,
  shown: FloorImage[] = [],
): Promise<void> {
  if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") return;
  const { pieces, scale: rawScale } = floorPieces(shapes);
  if (!pieces.length) {
    onUpdate([]);
    return;
  }
  // Escala em degraus, para um caminho a mais não pintar o chão inteiro de novo.
  const scale = Math.floor(rawScale * 4) / 4;
  const kindAt = new Map<string, string>();
  for (const o of objects) kindAt.set(`${o.col},${o.row}`, o.kind);
  // O terreiro ocupa quadrados sem objeto próprio: entra na chave pelo que foi pintado.
  for (const t of shapes.tiles) kindAt.set(`${t.col},${t.row}`, t.kind);
  const keys = pieces.map((p) => {
    const [col, row] = p.key
      .slice(p.key.indexOf(":") + 1)
      .split(",")
      .map(Number) as [number, number];
    return pieceKey(p, col, row, kindAt, scale);
  });
  const urls: (string | undefined)[] = keys.map((k) => painted.get(k));
  const before = new Map<string, string>(shown.map((im) => [im.key, im.url] as const));
  const list = () => {
    const out: FloorImage[] = [];
    pieces.forEach((p, i) => {
      const url = urls[i] ?? before.get(p.key);
      if (url) out.push({ key: p.key, box: p.box, url });
    });
    return out;
  };
  onUpdate(list());
  const todo = pieces.map((_, i) => i).filter((i) => !urls[i]);
  if (!todo.length) return;

  // Por tipo: o que cada quadrado precisa conferir (com a caixa já calculada).
  type Line = { pts: Pt[]; box: Box };
  type Corner = { x: number; y: number; r: number; box: Box };
  const lines = new Map<FloorKind, Line[]>();
  const bites = new Map<FloorKind, Line[]>();
  const corners = new Map<FloorKind, Corner[]>();
  for (const l of shapes.lines) {
    const arr = lines.get(l.kind) ?? [];
    arr.push({ pts: l.pts, box: boxOf(l.pts, FLOOR_STYLE[l.kind].edgeWidth + 1) });
    lines.set(l.kind, arr);
  }
  for (const b of shapes.bites) {
    const arr = bites.get(b.kind) ?? [];
    arr.push({ pts: b.pts, box: boxOf(b.pts, 1) });
    bites.set(b.kind, arr);
  }
  for (const c of shapes.corners) {
    const arr = corners.get(c.kind) ?? [];
    const g = c.r + FLOOR_STYLE[c.kind].edgeWidth + 1;
    arr.push({
      x: c.x,
      y: c.y,
      r: c.r,
      box: { x0: c.x - g, y0: c.y - g, x1: c.x + g, y1: c.y + g },
    });
    corners.set(c.kind, arr);
  }

  const kinds = [...new Set(todo.map((i) => pieces[i]!.kind))];
  const tex = new Map<FloorKind, HTMLImageElement | null>();
  await Promise.all(
    kinds.map(async (kind) => {
      tex.set(kind, await loadTexture(FLOOR_STYLE[kind].texture));
    }),
  );

  const canvas = document.createElement("canvas");
  try {
    let fresh = 0;
    for (const i of todo) {
      if (stop()) return;
      const piece = pieces[i]!;
      const { box, kind } = piece;
      const st = FLOOR_STYLE[kind];
      canvas.width = Math.max(1, Math.ceil((box.x1 - box.x0) * scale));
      canvas.height = Math.max(1, Math.ceil((box.y1 - box.y0) * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(scale, 0, 0, scale, -box.x0 * scale, -box.y0 * scale);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      ctx.save();
      trace(ctx, piece.diamond, true);
      ctx.clip();
      const img = tex.get(kind);
      const pattern = img ? ctx.createPattern(img, "repeat") : null;
      if (pattern && typeof DOMMatrix !== "undefined") {
        pattern.setTransform(new DOMMatrix(FLOOR_TEX_MATRIX));
      }
      ctx.fillStyle = pattern ?? st.edge;
      ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);

      // Sombra da grama na beirada (na lagoa, o barro da margem)
      ctx.strokeStyle = st.edge;
      ctx.globalAlpha = st.edgeAlpha;
      ctx.lineWidth = st.edgeWidth * 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const l of lines.get(kind) ?? []) {
        if (!hits(l.box, box)) continue;
        trace(ctx, l.pts, false);
        ctx.stroke();
      }
      for (const c of corners.get(kind) ?? []) {
        if (!hits(c.box, box)) continue;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // A grama "morde" a borda e arredonda os cantos (o que a máscara fazia no SVG).
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000";
      for (const b of bites.get(kind) ?? []) {
        if (!hits(b.box, box)) continue;
        trace(ctx, b.pts, true);
        ctx.fill();
      }
      for (const c of corners.get(kind) ?? []) {
        if (!hits(c.box, box)) continue;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const blob = await toBlob(canvas);
      if (!blob) continue;
      const url = URL.createObjectURL(blob);
      remember(keys[i]!, url);
      urls[i] = url;
      fresh++;
      if (fresh % BATCH === 0 && !stop()) onUpdate(list());
    }
    if (!stop()) onUpdate(list());
  } finally {
    // Libera a memória do canvas na hora (o Safari demora a recolher).
    canvas.width = 0;
    canvas.height = 0;
  }
}
