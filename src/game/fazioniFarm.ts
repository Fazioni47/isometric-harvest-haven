import { CASH_PRICE, CROPS, GRID_SIZE, STRUCTURES, type CropId, type StructureId } from "./data";
import { HYBRIDS, type HybridId } from "./cross";
import { SPECIALS } from "./specials";
import { TILE_W, tileTop } from "./iso";

/**
 * Fazenda do Fazioni (30/12/2026, pedido do Guilherme): a fazenda modelo do Sítio, como a fazenda
 * do criador que aparecia na Mini Fazenda. Tem a maior expansão (30x30 desde 30/12/2026), todos os itens da loja,
 * os bichos de Notas Verdes, a Estufa com uma híbrida e todos os visuais pagos (Pix). É só para
 * olhar: o visitante não colhe nem mexe em nada. O bonequinho do Guilherme anda pelos caminhos.
 *
 * O mapa é desenhado em texto: cada quadrado tem 2 letras (veja CODES), linha = row, coluna = col.
 * Construções 2x2 ficam no canto de cima (menor col e row) e os outros 3 quadrados levam "##".
 */
export const FAZIONI_MAP = [
  "............................CTflesesalalCTtvtvmimiCTbjbjtoto",
  "..CA####....CE####..SIMO##..CTmgesesalalCTtvtvmimiCTbjbjtoto",
  "..######PO..######..CX####..CTepwtwtmomoCTmdmdceceCTpmpmabab",
  "..######....######..........CTmgwtwtmomoCTmdmdceceCTpmpmabab",
  "..rsrsrsflBFmgmgmg....fecmflCTCTCTCTCTCTCTCTCTCTCTCTCTCTCTCT",
  "............................CTmgbtbtgigiCTmemerprpCTlrlruvuv",
  "CTCTCTCTCTCTCTCTCTCTCTCTCTCTCTflbtbtgigiCTmemerprpCTlrlruvuv",
  "............................CTepcbcbrvrvCTtltlaxaxCToqoqwtwt",
  "..EF##..CH##....EB##..TRSE..CTflcbcbrvrvCTtltlaxaxCToqoqwtwt",
  "..####..####....####........CTCTCTCTCTCTCTCTCTCTCTCTCTCTCTCT",
  "............................CTflmomomimiCTababgigiCTmomogigi",
  "..flmgflmg....h1..h2..h3....CTmgmomomimiCTababgigiCTmomogigi",
  "....ep......fe..h4..h5..fe..CTepcecetotoCTmemeesesCTwtwtmimi",
  "............................CTmgcecetotoCTmemeesesCTwtwtmimi",
  "rsflrsflrsflrsflrsflrsflrsflCTflmgflmgflmgflmgflmgflmgflmgfl",
  "PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP",
  "GL##..AP##..CQ##..CU##..CL..CT..............................",
  "####..####..####..####..CG..CT..la..li..ba..cj..co..ma..pe..",
  "..........................f|CT..............................",
  "g1..g2..o1....p1....v1..v2f|CT..av..mc..jb..ba..cj..co..ma..",
  "..gd......o2....p2........f|CT..............................",
  "pa..ga..cr............bu..f|CTflCTCTCTCTCTCTCTCTCTCTCTCTCT..",
  "..pr......................f|CTmgcf..............pq..pq..cf..",
  "..................fe....ctf|CTfl....lglgpnlg................",
  "CC......c1..c2............f|CTmg............................",
  "..dg..............hv......f|CTfl..............fe..cm..fe....",
  "......az..............lh..f|CTmgcf......................cf..",
  "....fe......pv............f|CTflfl....fl....fl....fl....fl..",
  "f-f-f-f-f-f-ptf-f-f-f-f-f-ckCTmg............................",
  "mgrsmgrsmgrsmgrsmgrsmgrsmgrsCTrsmgrsmgrsmgrsmgrsmgrsmgrsmgrs",
] as const;

type Code = { kind: StructureId; flip?: boolean } | { crop: CropId };

const CODES: Record<string, Code> = {
  // Plantações (todas prontas para colher)
  gi: { crop: "girassol" },
  mi: { crop: "milho" },
  wt: { crop: "trigo" },
  ab: { crop: "abobora" },
  ce: { crop: "cenoura" },
  to: { crop: "tomate" },
  mo: { crop: "morango" },
  me: { crop: "melancia" },
  es: { crop: "espinafre" },
  al: { crop: "alface" },
  tv: { crop: "trevo_da_sorte" },
  md: { crop: "margarida" },
  bj: { crop: "berinjela" },
  pm: { crop: "pimenta" },
  bt: { crop: "batata" },
  cb: { crop: "cebola" },
  rv: { crop: "rosa_vermelha" },
  rp: { crop: "repolho" },
  tl: { crop: "tulipa" },
  ax: { crop: "abacaxi" },
  lr: { crop: "lirio" },
  uv: { crop: "uva" },
  oq: { crop: "orquidea" },
  // Construções 2x2
  MO: { kind: "moinho" },
  CE: { kind: "celeiro" },
  CA: { kind: "casa" },
  EF: { kind: "estufa" },
  CH: { kind: "colheitadeira" },
  EB: { kind: "estabulo" },
  GL: { kind: "galinheiro" },
  AP: { kind: "aprisco" },
  CQ: { kind: "chiqueiro" },
  CU: { kind: "curral" },
  // Construções 1x1
  SI: { kind: "silo" },
  CX: { kind: "caixa_dagua" },
  PO: { kind: "poco" },
  TR: { kind: "trator" },
  SE: { kind: "semeadeira" },
  BF: { kind: "barraca_feira" },
  CC: { kind: "casinha_cachorro" },
  CL: { kind: "coelheira" },
  CG: { kind: "casa_gato" },
  // Árvores
  la: { kind: "laranjeira" },
  li: { kind: "limoeiro" },
  ba: { kind: "bananeira" },
  cj: { kind: "cerejeira" },
  co: { kind: "coqueiro" },
  ma: { kind: "mangueira" },
  pe: { kind: "pessegueiro" },
  av: { kind: "abacateiro" },
  mc: { kind: "macieira" },
  jb: { kind: "jabuticabeira" },
  // Decorações
  PP: { kind: "piso_pedra" },
  CT: { kind: "caminho_terra" },
  fl: { kind: "flores" },
  mg: { kind: "margaridas" },
  rs: { kind: "rosas" },
  "f-": { kind: "cerca_branca" },
  "f|": { kind: "cerca_branca", flip: true },
  ck: { kind: "cerca_canto" },
  pt: { kind: "porteira" },
  cm: { kind: "carrinho_mao" },
  fe: { kind: "feno" },
  pq: { kind: "piquenique" },
  lg: { kind: "lagoa" },
  pn: { kind: "ponte" },
  cf: { kind: "cerejeira_flor" },
  ep: { kind: "espantalho" },
  // Bichos
  g1: { kind: "galinha" },
  g2: { kind: "galinha_marrom" },
  gd: { kind: "galinha_dourada" },
  pa: { kind: "pato" },
  ga: { kind: "ganso" },
  pr: { kind: "peru" },
  c1: { kind: "coelho" },
  c2: { kind: "coelho_marrom" },
  o1: { kind: "ovelha" },
  o2: { kind: "ovelha_negra" },
  cr: { kind: "cabra" },
  dg: { kind: "cachorro" },
  ct: { kind: "gato" },
  p1: { kind: "porco" },
  p2: { kind: "porco_preto" },
  hv: { kind: "colmeia" },
  v1: { kind: "vaca" },
  v2: { kind: "vaca_marrom" },
  bu: { kind: "bufalo" },
  h1: { kind: "cavalo" },
  h2: { kind: "cavalo_pintado" },
  h3: { kind: "cavalo_branco" },
  h4: { kind: "cavalo_preto" },
  h5: { kind: "potrinho" },
  az: { kind: "avestruz" },
  pv: { kind: "pavao" },
  lh: { kind: "lhama" },
};

export interface FazioniPiece {
  id: string;
  kind: "plot" | StructureId;
  col: number;
  row: number;
  crop?: CropId;
  flip?: boolean;
}

/** Lê o mapa de texto. Exportado para o teste conferir que nada se sobrepõe. */
export function parseFazioniMap(map: readonly string[] = FAZIONI_MAP): FazioniPiece[] {
  const out: FazioniPiece[] = [];
  map.forEach((line, row) => {
    for (let col = 0; col * 2 < line.length; col++) {
      const code = line.slice(col * 2, col * 2 + 2);
      if (code === ".." || code === "##") continue;
      const def = CODES[code];
      if (!def) throw new Error(`Código desconhecido "${code}" em ${col},${row}`);
      const id = `fz-${col}-${row}`;
      if ("crop" in def) out.push({ id, kind: "plot", col, row, crop: def.crop });
      else out.push({ id, kind: def.kind, col, row, ...(def.flip ? { flip: true } : {}) });
    }
  });
  return out;
}

export const FAZIONI_FARM: FazioniPiece[] = parseFazioniMap();
export const FAZIONI_SIZE = GRID_SIZE;

/** Híbrida que está pronta dentro da Estufa: a mais rara do álbum. */
export const FAZIONI_HYBRID: HybridId = "fruta_arco_iris";

/** Todos os visuais pagos de construções e bichos ficam ligados nesta fazenda. */
export const FAZIONI_LOOKS: string[] = SPECIALS.filter((s) => s.target !== "cenario").map(
  (s) => s.id,
);

/** O item é pago (Notas Verdes na loja, ou um visual comprado no Pix)? */
export function isPaidPiece(kind: "plot" | StructureId): "notas" | "pix" | null {
  if (kind === "plot") return null;
  if (CASH_PRICE[kind]) return "notas";
  if (SPECIALS.some((s) => s.target === kind)) return "pix";
  return null;
}

/** Nome do que foi tocado, para o balão. */
export function pieceName(p: FazioniPiece): string {
  if (p.kind === "plot") return p.crop ? CROPS[p.crop].name : "Canteiro";
  if (p.kind === "estufa") return `${STRUCTURES.estufa.name}: ${HYBRIDS[FAZIONI_HYBRID].name}`;
  const look = SPECIALS.find((s) => s.target === p.kind);
  return look?.name ?? STRUCTURES[p.kind].name;
}

/** Números da fazenda para o painel (canteiros, bichos e itens diferentes). */
export function fazioniStats(pieces: FazioniPiece[] = FAZIONI_FARM) {
  const kinds = new Set(pieces.filter((p) => p.kind !== "plot").map((p) => p.kind));
  return {
    plots: pieces.filter((p) => p.kind === "plot").length,
    animals: pieces.filter((p) => p.kind !== "plot" && STRUCTURES[p.kind].tab === "animais").length,
    items: kinds.size,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Bonequinho que anda pelos caminhos                                                          */
/* ------------------------------------------------------------------------------------------ */

export interface WalkPoint {
  col: number;
  row: number;
  /** Parada neste ponto antes de seguir, em milissegundos. */
  pauseMs?: number;
}

export interface WalkPath {
  points: WalkPoint[];
  /** Quadrados por segundo. */
  speed: number;
}

export interface WalkPose {
  /** Quadrado (pode ser fracionado): o pé fica no centro dele. */
  col: number;
  row: number;
  /** Andando para a esquerda da tela: o desenho vira. */
  flip: boolean;
  /** 0 parado; andando, o número do passo (1, 2, 3...), que vai trocando o desenho. */
  frame: number;
}

/**
 * Volta pela fazenda: entra pela porteira, passeia pela lavoura, sobe até a sede, desce até o pasto
 * e o pomar e volta para a porteira.
 */
export const FAZIONI_WALK: WalkPath = {
  speed: 1.2,
  points: [
    { col: 29, row: 15, pauseMs: 2500 },
    { col: 14, row: 15 },
    { col: 14, row: 9 },
    { col: 29, row: 9, pauseMs: 2000 },
    { col: 14, row: 9 },
    { col: 14, row: 6 },
    { col: 0, row: 6, pauseMs: 2000 },
    { col: 14, row: 6 },
    { col: 14, row: 28, pauseMs: 2000 },
    { col: 14, row: 15 },
  ],
};

const STEP_MS = 190;

/** Onde o bonequinho está no instante t (ms). A volta se repete sem fim. */
export function walkerAt(path: WalkPath, t: number): WalkPose {
  const pts = path.points;
  const first = pts[0];
  if (!first) return { col: 0, row: 0, flip: false, frame: 0 };
  const legs = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length] ?? a;
    const len = Math.abs(b.col - a.col) + Math.abs(b.row - a.row);
    return { a, b, pause: a.pauseMs ?? 0, walk: (len / path.speed) * 1000 };
  });
  const total = legs.reduce((s, l) => s + l.pause + l.walk, 0);
  if (total <= 0) return { col: first.col, row: first.row, flip: false, frame: 0 };
  let left = ((t % total) + total) % total;
  let lastFlip = false;
  for (const l of legs) {
    const dCol = l.b.col - l.a.col;
    const dRow = l.b.row - l.a.row;
    // Na tela, mais col vai para a direita e mais row vai para a esquerda.
    const flip = dCol - dRow < 0;
    if (left < l.pause) return { col: l.a.col, row: l.a.row, flip: lastFlip, frame: 0 };
    left -= l.pause;
    if (left < l.walk) {
      const k = l.walk > 0 ? left / l.walk : 1;
      const frame = 1 + Math.floor(left / STEP_MS);
      return { col: l.a.col + dCol * k, row: l.a.row + dRow * k, flip, frame };
    }
    left -= l.walk;
    lastFlip = flip;
  }
  return { col: first.col, row: first.row, flip: lastFlip, frame: 0 };
}

/**
 * Desenhos do bonequinho do Guilherme: a opção 4 que ele escolheu (30/12/2026), feita no ElevenLabs
 * (Nano Banana 3) com o Zé de referência, e a caminhada de 4 passos feita depois a partir dela, com o
 * fundo branco tirado. O primeiro desenho é o parado (pernas juntas); os outros são os passos.
 */
export const BONECO_FRAMES: string[] = [
  "/sitio-arte/fazioni/boneco.webp",
  "/sitio-arte/fazioni/passo_1.webp",
  "/sitio-arte/fazioni/passo_2.webp",
  "/sitio-arte/fazioni/passo_3.webp",
  "/sitio-arte/fazioni/passo_4.webp",
];
export const BONECO_ROSTO = "/sitio-arte/fazioni/rosto.webp";

/** Bonequinho que anda pelo mapa: desenhos (o parado e depois os passos, em ordem) e o caminho. */
export interface Walker {
  frames: string[];
  path: WalkPath;
  /** Largura do desenho, em larguras de quadrado. */
  scale: number;
}

export const FAZIONI_WALKER: Walker = { frames: BONECO_FRAMES, path: FAZIONI_WALK, scale: 0.5 };

/** Proporção dos desenhos do bonequinho (380x740). */
export const WALKER_RATIO = 740 / 380;
/** O pé fica um pouco acima da base do desenho (a sombra embaixo dele). */
export const WALKER_FOOT = 24 / 740;

/** Desenho do passo: 0 é o parado, os outros dão a volta pelos passos. */
export function frameUrl(walker: Walker, frame: number): string {
  const steps = walker.frames.length - 1;
  if (frame <= 0 || steps < 1) return walker.frames[0] ?? "";
  return walker.frames[1 + ((frame - 1) % steps)] ?? walker.frames[0] ?? "";
}

/** Onde e como desenhar o bonequinho no instante t: pé no centro do quadrado. */
export function walkerPlacement(walker: Walker, t: number) {
  const pose = walkerAt(walker.path, t);
  const foot = tileTop(pose.col + 0.5, pose.row + 0.5);
  const width = TILE_W * walker.scale;
  const height = width * WALKER_RATIO;
  return {
    pose,
    x: foot.x,
    y: foot.y + height * WALKER_FOOT,
    width,
    height,
    url: frameUrl(walker, pose.frame),
    // Na frente do que está no mesmo quadrado (o caminho), atrás do que vem depois.
    depth: 11 + 2 * (Math.floor(pose.col + 0.5) + Math.floor(pose.row + 0.5)),
  };
}
