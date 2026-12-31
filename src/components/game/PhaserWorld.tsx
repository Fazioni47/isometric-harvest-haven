import { useEffect, useRef } from "react";
import type * as PhaserNS from "phaser";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { MATA } from "@/config/sitioArt";
import { readyFruit } from "./crossArt";
import { walkerPlacement, type Walker } from "@/game/fazioniFarm";
import { ANIMAL_PRODUCTION } from "@/game/data";
import { HH, HW, TILE_W, farmCenter, inBounds, tileTop } from "@/game/iso";
import { isWithered, needsWater, sizeOf, type FarmObject, type GameState } from "@/game/logic";
import type { Looks } from "@/game/specials";
import { CROP_FX_COLOR, worldFx, type WorldFx } from "@/game/worldFx";
import {
  SCENERY_CENTER,
  PAD_COLOR,
  LIGHT,
  SOIL_COLORS,
  alive,
  assetFor,
  depthOf,
  footLift,
  fenceOf,
  isReady,
  liftOf,
  padLayers,
  CROW_URL,
  hasCrow,
  showsCrate,
  sceneryW,
  sceneryH,
  forestRect,
  soilOf,
} from "@/game/worldLook";
import type { Ghost } from "./IsoMap";

/**
 * Mapa do Sítio desenhado pelo Phaser (versão de teste em /sitio-beta). Desenha só o mundo:
 * cenário, terra, plantas, bichos, construções, cerca, avisos e prévia. Toques, zoom, balões e
 * botões continuam no IsoMap, que passa para cá o enquadramento (view) a cada mudança.
 */
export interface WorldSnapshot {
  state: GameState;
  now: number;
  view: { x: number; y: number; z: number };
  looks: Looks;
  marks?: Record<string, string | null> | undefined;
  /** Bonequinho andando (Fazenda do Fazioni). */
  walker?: Walker | undefined;
  /** Fazenda de vitrine: plantações prontas sem brilho nem pulinho. */
  showcase?: boolean | undefined;
  selectedId: string | null;
  hover: { col: number; row: number } | null;
  tapped: { col: number; row: number; at: number } | null;
  ghost: Ghost | null;
  spot: { col: number; row: number } | null;
  ghostValid: boolean;
}

const hex = (c: string) => parseInt(c.replace("#", ""), 16);

/** Losango de um quadrado com recuo, igual ao diamondPoints do mapa em DOM. */
function diamond(col: number, row: number, inset: number, w = 1, h = 1) {
  const t = tileTop(col, row);
  const r = tileTop(col + w, row);
  const b = tileTop(col + w, row + h);
  const l = tileTop(col, row + h);
  return [
    { x: t.x, y: t.y + inset },
    { x: r.x - inset * 2, y: r.y },
    { x: b.x, y: b.y - inset },
    { x: l.x + inset * 2, y: l.y },
  ];
}

/** Arte de cada chave: o endereço da imagem, ou null quando só existe o desenho provisório. */
function urlOf(key: AssetKey): string | null {
  return ASSETS[key]?.imageUrl ?? null;
}

interface ObjView {
  root: PhaserNS.GameObjects.Container;
  img: PhaserNS.GameObjects.Image | PhaserNS.GameObjects.Text;
  /** Sombra projetada no chão (fica fora do container, numa camada só de sombras). */
  cast: PhaserNS.GameObjects.Image | null;
  castKey: string;
  key: string;
  baseY: number;
  anim: "idle" | "ready" | "selected" | null;
  phase: number;
  speed: number;
  /** Hora (da cena) em que a peça chegou ao mapa: cai com um pulinho. */
  enterAt: number;
  /** Hora em que o produto foi recolhido: dá uma sacudida rápida. */
  popAt: number;
  /** Contorno amarelo suave de "pronto para coletar" (só no WebGL). */
  glow: PhaserNS.FX.Glow | null;
}

/** Amarelo do contorno de "pronto para coletar". */
const READY_GLOW = 0xffd84a;

/** Quem pediu menos movimento no aparelho não vê partículas nem pulinhos. */
const calm = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const easeOutBack = (t: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
const easeOutBounce = (t: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

function makeScene(Phaser: typeof PhaserNS) {
  return class FarmScene extends Phaser.Scene {
    snap: WorldSnapshot | null = null;
    dpr = 1;
    loading = new Set<string>();
    failed = new Set<string>();
    scenery: PhaserNS.GameObjects.Image | null = null;
    forest: PhaserNS.GameObjects.TileSprite | null = null;
    soil!: PhaserNS.GameObjects.Graphics;
    fx!: PhaserNS.GameObjects.Graphics;
    marksG!: PhaserNS.GameObjects.Graphics;
    ghostG!: PhaserNS.GameObjects.Graphics;
    tapG!: PhaserNS.GameObjects.Graphics;
    objects = new Map<string, ObjView>();
    fence: PhaserNS.GameObjects.GameObject[] = [];
    fenceSize = -1;
    icons = new Map<string, PhaserNS.GameObjects.Image>();
    ghostImg: PhaserNS.GameObjects.Image | null = null;
    noImg: PhaserNS.GameObjects.Image | null = null;
    last: WorldSnapshot | null = null;
    tapAt = 0;
    walkerImg: PhaserNS.GameObjects.Image | null = null;
    /** Alguma textura terminou de carregar: o próximo sync redesenha tudo. */
    dirty = false;

    constructor() {
      super("farm");
    }

    create() {
      this.load.setCORS("anonymous");
      this.soil = this.add.graphics().setDepth(1);
      this.fx = this.add.graphics().setDepth(2);
      this.marksG = this.add.graphics().setDepth(450);
      this.ghostG = this.add.graphics().setDepth(500);
      this.tapG = this.add.graphics().setDepth(3);
      this.cameras.main.setOrigin(0, 0);
      this.makeFxTextures();
      this.load.on("filecomplete", () => {
        this.dirty = true;
        if (this.snap) this.sync(this.snap);
      });
      this.load.on("loaderror", (file: { key: string }) => {
        this.failed.add(file.key);
        this.loading.delete(file.key);
        this.dirty = true;
        if (this.snap) this.sync(this.snap);
      });
      if (this.snap) this.sync(this.snap);
    }

    /** Garante a textura; devolve true se já dá para usar. */
    need(url: string): boolean {
      if (this.textures.exists(url)) return true;
      if (this.failed.has(url) || this.loading.has(url)) return false;
      this.loading.add(url);
      this.load.image(url, url);
      if (!this.load.isLoading()) this.load.start();
      return false;
    }

    setDpr(dpr: number) {
      this.dpr = dpr;
    }

    applyView() {
      const s = this.snap;
      if (!s) return;
      const cam = this.cameras.main;
      cam.setZoom(s.view.z * this.dpr);
      cam.setScroll(-s.view.x / s.view.z, -s.view.y / s.view.z);
    }

    sync(s: WorldSnapshot) {
      this.snap = s;
      if (!this.soil) return;
      this.applyView();
      // Arrastar e dar zoom só mexem na câmera: o resto fica como está.
      const p = this.last;
      this.last = s;
      if (
        p &&
        p.state === s.state &&
        p.now === s.now &&
        p.looks === s.looks &&
        p.marks === s.marks &&
        p.selectedId === s.selectedId &&
        p.hover === s.hover &&
        p.tapped === s.tapped &&
        p.ghost === s.ghost &&
        p.spot?.col === s.spot?.col &&
        p.spot?.row === s.spot?.row &&
        p.ghostValid === s.ghostValid &&
        !this.dirty
      )
        return;
      this.dirty = false;
      this.drawScenery(s);
      this.drawSoil(s);
      this.drawObjects(s);
      if (p && p.state !== s.state && !calm())
        for (const e of worldFx(p.state, s.state)) this.playFx(e);
      this.drawFence(s.state.size);
      this.drawMarks(s);
      this.drawGhost(s);
    }

    /** Pontinho, folhinha e brilho brancos, pintados com a cor de cada efeito. */
    makeFxTextures() {
      if (this.textures.exists("fx-ponto")) return;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1).fillCircle(5, 5, 5);
      g.generateTexture("fx-ponto", 10, 10);
      g.clear().fillStyle(0xffffff, 1).fillEllipse(7, 4, 14, 7);
      g.generateTexture("fx-folha", 14, 8);
      g.clear().fillStyle(0xffffff, 1);
      g.fillPoints(
        [
          { x: 7, y: 0 },
          { x: 9, y: 5 },
          { x: 14, y: 7 },
          { x: 9, y: 9 },
          { x: 7, y: 14 },
          { x: 5, y: 9 },
          { x: 0, y: 7 },
          { x: 5, y: 5 },
        ],
        true,
      );
      g.generateTexture("fx-brilho", 14, 14);
      g.destroy();
    }

    /** Solta uma rajada de partículas e apaga o emissor quando ela termina. */
    burst(
      texture: string,
      x: number,
      y: number,
      count: number,
      cfg: {
        tint: number | number[];
        speed: [number, number];
        angle: [number, number];
        life: number;
        gravity: number;
        scale: [number, number];
        rotate?: boolean;
      },
    ) {
      const em = this.add.particles(0, 0, texture, {
        emitting: false,
        tint: cfg.tint,
        speed: { min: cfg.speed[0], max: cfg.speed[1] },
        angle: { min: cfg.angle[0], max: cfg.angle[1] },
        lifespan: { min: cfg.life * 0.7, max: cfg.life },
        gravityY: cfg.gravity,
        scale: { start: cfg.scale[0], end: cfg.scale[1] },
        alpha: { start: 1, end: 0 },
        ...(cfg.rotate ? { rotate: { min: 0, max: 360 } } : {}),
      });
      em.setDepth(440);
      em.explode(count, x, y);
      this.time.delayedCall(cfg.life + 150, () => em.destroy());
    }

    /** Efeito de cada jogada: arar, plantar, regar, colher, colocar e recolher. */
    playFx(e: WorldFx) {
      const obj = this.snap?.state.objects.find((o) => o.id === e.id);
      const { w, h } = obj ? sizeOf(obj.kind) : { w: 1, h: 1 };
      const c = tileTop(e.col + w / 2, e.row + h / 2);
      const up: [number, number] = [235, 305];
      switch (e.type) {
        case "arar":
          this.burst("fx-ponto", c.x, c.y, 16, {
            tint: [0x8a5a2b, 0xa8733f, 0x6e4422],
            speed: [50, 120],
            angle: [200, 340],
            life: 600,
            gravity: 260,
            scale: [0.9, 0.2],
          });
          break;
        case "plantar":
          this.burst("fx-ponto", c.x, c.y, 8, {
            tint: 0x4a2c12,
            speed: [30, 80],
            angle: up,
            life: 500,
            gravity: 280,
            scale: [0.6, 0.2],
          });
          this.burst("fx-folha", c.x, c.y - 4, 6, {
            tint: [0x6fcf73, 0x4caf50],
            speed: [40, 90],
            angle: up,
            life: 650,
            gravity: 180,
            scale: [0.8, 0.3],
            rotate: true,
          });
          break;
        case "regar":
          this.burst("fx-ponto", c.x, c.y - 26, 14, {
            tint: [0x4fb3f6, 0x8fd3ff],
            speed: [40, 110],
            angle: [70, 110],
            life: 450,
            gravity: 320,
            scale: [0.55, 0.25],
          });
          break;
        case "colher":
          this.burst("fx-folha", c.x, c.y - 6, 12, {
            tint: [CROP_FX_COLOR[e.crop], 0x6fcf73],
            speed: [70, 170],
            angle: [215, 325],
            life: 800,
            gravity: 260,
            scale: [0.9, 0.3],
            rotate: true,
          });
          this.burst("fx-brilho", c.x, c.y - 14, 8, {
            tint: [0xfff3b0, 0xf5c542],
            speed: [30, 90],
            angle: [0, 360],
            life: 700,
            gravity: -20,
            scale: [0.9, 0],
          });
          break;
        case "chegar": {
          const v = this.objects.get(e.id);
          if (v) v.enterAt = this.time.now;
          const b = tileTop(e.col + w, e.row + h);
          this.time.delayedCall(260, () =>
            this.burst("fx-ponto", b.x, b.y - HH * h * 0.6, 18, {
              tint: [0xd9c79a, 0xbfa874, 0xffffff],
              speed: [40, 100],
              angle: [160, 380],
              life: 520,
              gravity: -10,
              scale: [1.1, 0],
            }),
          );
          break;
        }
        case "recolher": {
          const v = this.objects.get(e.id);
          if (v) v.popAt = this.time.now;
          const top = obj ? liftOf(obj.kind) : 60;
          const b = tileTop(e.col + w, e.row + h);
          this.burst("fx-brilho", b.x, b.y - top * 0.8, 10, {
            tint: [0xfff3b0, 0xf5c542, 0xffffff],
            speed: [40, 120],
            angle: [200, 340],
            life: 750,
            gravity: 60,
            scale: [1, 0],
          });
          break;
        }
      }
    }

    /** Mata que se repete em volta do cenário; some nos temas que têm cenário próprio. */
    drawForest(s: WorldSnapshot) {
      const on = !s.looks.theme?.scene;
      if (!on || !this.need(MATA.url)) {
        this.forest?.setVisible(false);
        return;
      }
      const size = s.state.size;
      const r = forestRect(size);
      if (!this.forest)
        this.forest = this.add.tileSprite(0, 0, r.w, r.h, MATA.url).setOrigin(0, 0).setDepth(-1);
      const tex = this.textures.get(MATA.url).getSourceImage();
      this.forest.setVisible(true).setPosition(r.x, r.y).setSize(r.w, r.h);
      this.forest.setTileScale(
        (sceneryW(size) * MATA.w) / tex.width,
        (sceneryH(size) * MATA.h) / tex.height,
      );
    }

    drawScenery(s: WorldSnapshot) {
      this.drawForest(s);
      const url = s.looks.theme?.scene ?? urlOf("fundo");
      if (!url || !this.need(url)) return;
      const size = s.state.size;
      const c = farmCenter(size);
      const w = sceneryW(size);
      const h = sceneryH(size);
      if (!this.scenery) this.scenery = this.add.image(0, 0, url).setOrigin(0, 0).setDepth(0);
      if (this.scenery.texture.key !== url) this.scenery.setTexture(url);
      this.scenery.setPosition(
        c.x - w * SCENERY_CENTER.x,
        c.y - h * SCENERY_CENTER.y + ASSETS.fundo.offsetY,
      );
      this.scenery.setDisplaySize(w, h);
    }

    drawSoil(s: WorldSnapshot) {
      const g = this.soil;
      g.clear();
      const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
      });
      // Piso gasto sob bichos, construções e enfeites, antes da terra dos canteiros.
      for (const o of s.state.objects)
        for (const l of padLayers(o)) {
          g.fillStyle(hex(PAD_COLOR), l.alpha);
          g.fillPoints(l.pts, true);
        }
      for (const o of s.state.objects) {
        if (o.kind !== "plot") continue;
        const t = tileTop(o.col, o.row);
        const soil = soilOf(o, s.now, s.state.witherSince);
        const c = SOIL_COLORS[soil];
        // Mesmo desenho do PlotGround do mapa em DOM, ponto por ponto.
        const pts = diamond(o.col, o.row, 1);
        const top = { x: t.x, y: t.y + 3 };
        const right = { x: t.x + HW - 6, y: t.y + HH };
        const bottom = { x: t.x, y: t.y + HH * 2 - 3 };
        const left = { x: t.x - HW + 6, y: t.y + HH };
        g.fillStyle(hex(c.base), 1);
        g.fillPoints(pts, true);
        // Sombra do lado de cima: a terra fica mais funda que a grama.
        g.fillStyle(hex(c.shade), 0.35);
        g.fillPoints([top, right, { x: t.x, y: t.y + HH + 5 }, left], true);
        g.lineStyle(2.5, hex(c.furrow), 0.8);
        for (const k of [0.2, 0.4, 0.6, 0.8]) {
          const a = lerp(top, left, k);
          const b = lerp(right, bottom, k);
          g.lineBetween(a.x, a.y, b.x, b.y);
        }
        if (soil === "semeada") {
          g.fillStyle(0x2e1a0a, 0.75);
          for (const k of [0.3, 0.5, 0.7])
            for (const j of [0.25, 0.5, 0.75]) {
              const p = lerp(lerp(top, left, k), lerp(right, bottom, k), j);
              g.fillEllipse(p.x, p.y, 6, 3.6);
            }
        }
        if (soil === "seca") {
          g.lineStyle(1.6, hex(c.furrow), 1);
          g.beginPath();
          g.moveTo(t.x - 22, t.y + HH - 4);
          g.lineTo(t.x - 12, t.y + HH + 1);
          g.lineTo(t.x - 4, t.y + HH - 2);
          g.lineTo(t.x + 5, t.y + HH + 4);
          g.moveTo(t.x + 6, t.y + HH + 8);
          g.lineTo(t.x + 15, t.y + HH + 4);
          g.lineTo(t.x + 22, t.y + HH + 8);
          g.moveTo(t.x - 6, t.y + 10);
          g.lineTo(t.x - 1, t.y + 16);
          g.lineTo(t.x - 5, t.y + 21);
          g.strokePath();
        }
        // Borda de grama clara: a terra parece cavada no gramado.
        g.lineStyle(5, 0x9fd04d, 0.6);
        g.strokePoints(pts, true, true);
        g.lineStyle(2.5, 0x9fd04d, 0.9);
        g.strokePoints(pts, true, true);
        if (isReady(o, s.now, s.state.witherSince, s.state)) {
          g.lineStyle(3, 0xf5c542, 1);
          g.strokePoints(diamond(o.col, o.row, 2), true, true);
        }
      }
      // Brilho do quadrado sob o mouse ou tocado.
      const fx = this.fx;
      fx.clear();
      const glow = (col: number, row: number, a: number) => {
        const t = tileTop(col, row);
        const pts = [
          { x: t.x, y: t.y },
          { x: t.x + HW, y: t.y + HH },
          { x: t.x, y: t.y + HH * 2 },
          { x: t.x - HW, y: t.y + HH },
        ];
        fx.fillStyle(0xffffff, 0.22 * a);
        fx.fillPoints(pts, true);
        fx.lineStyle(2, 0xffffff, 0.85 * a);
        fx.strokePoints(pts, true, true);
      };
      if (s.hover && !s.ghost) glow(s.hover.col, s.hover.row, 1);
      if (s.tapped && !s.ghost && inBounds(s.tapped.col, s.tapped.row, s.state.size)) {
        this.tapAt = s.tapped.at;
      }
    }

    drawObjects(s: WorldSnapshot) {
      const seen = new Set<string>();
      for (const o of s.state.objects) {
        const base = assetFor(o, s.now, s.state.witherSince, s.state);
        if (!base) continue;
        const look = s.looks.kinds[o.kind];
        const key = (look?.art ?? base) as AssetKey;
        seen.add(o.id);
        this.placeObject(o, key, s);
      }
      for (const [id, v] of this.objects)
        if (!seen.has(id)) {
          v.cast?.destroy();
          v.root.destroy();
          this.objects.delete(id);
        }
    }

    placeObject(o: FarmObject, key: AssetKey, s: WorldSnapshot) {
      const { w, h } = sizeOf(o.kind);
      const b = tileTop(o.col + w, o.row + h);
      const asset = ASSETS[key];
      const url = urlOf(key);
      const usable = url ? this.need(url) : false;
      const textKey = usable ? url! : `emoji:${asset?.fallbackEmoji ?? "🌱"}`;
      let v = this.objects.get(o.id);
      if (v && v.key !== textKey) {
        v.cast?.destroy();
        v.root.destroy();
        this.objects.delete(o.id);
        v = undefined;
      }
      if (!v) {
        const root = this.add.container(b.x, b.y);
        let img: PhaserNS.GameObjects.Image | PhaserNS.GameObjects.Text;
        if (usable) {
          img = this.add.image(0, 0, url!).setOrigin(0.5, 1);
        } else {
          img = this.add
            .text(0, 0, asset?.fallbackEmoji ?? "🌱", {
              fontSize: `${Math.round(42 * w * (asset?.scale ?? 1))}px`,
            })
            .setOrigin(0.5, 1);
        }
        root.add(img);
        const k = (o.id.charCodeAt(o.id.length - 1) % 10) / 10;
        v = {
          root,
          img,
          cast: null,
          castKey: "",
          key: textKey,
          baseY: 0,
          anim: null,
          phase: k * 6,
          speed: 1,
          enterAt: 0,
          popAt: 0,
          glow: null,
        };
        this.objects.set(o.id, v);
      }
      v.root.setPosition(b.x, b.y);
      v.root.setDepth(10 + 2 * depthOf(o));
      const life = alive(o, s.now);
      const flip = life ? life.flip : !!o.flip;
      const width = TILE_W * w * (asset?.scale ?? 1);
      v.baseY = asset?.offsetY ?? 0;
      if (v.img instanceof Phaser.GameObjects.Image) {
        const ratio = v.img.height / v.img.width;
        v.img
          .setDisplaySize(width, width * ratio)
          .setFlipX(flip)
          .setY(v.baseY);
        const withered = o.kind === "plot" && isWithered(o, s.now, s.state.witherSince);
        if (withered) v.img.setTint(0x9c8c76);
        else if (o.kind !== "plot") {
          // Luz do alto à esquerda: os cantos de baixo e da direita ficam mais escuros.
          const d = (k: number) => {
            const c = Math.round(255 * (1 - LIGHT.shade * k));
            return (c << 16) | (c << 8) | c;
          };
          const tl = d(0);
          const tr = d(flip ? 0.25 : 0.55);
          const bl = d(flip ? 0.55 : 0.25);
          const br = d(1);
          // No desenho espelhado, os cantos trocam de lado.
          if (flip) v.img.setTint(tr, tl, br, bl);
          else v.img.setTint(tl, tr, bl, br);
        } else v.img.clearTint();
        if (o.kind !== "plot") this.placeCast(v, key, url!, w, b, width, ratio, flip);
      } else {
        v.img.setY(v.baseY);
      }
      v.anim =
        o.id === s.selectedId
          ? "selected"
          : isReady(o, s.now, s.state.witherSince, s.state) && !(s.showcase && o.kind === "plot")
            ? "ready"
            : life
              ? "idle"
              : null;
      this.setGlow(v, v.anim === "ready");
      if (life) v.speed = 2.4 + (o.id.length % 5) * 0.36;
    }

    /**
     * Sombra projetada: a silhueta da arte (sem a base de grama), achatada e inclinada para a
     * direita, desenhada uma vez num canvas e guardada como textura.
     */
    castTexture(url: string, liftSrc: number, flip: boolean): string | null {
      const key = `sombra:${url}:${Math.round(liftSrc)}:${flip ? 1 : 0}`;
      if (this.textures.exists(key)) return key;
      const src = this.textures.get(url).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      const sw = src.width;
      const foot = Math.max(1, Math.round(src.height - liftSrc));
      const nh = Math.max(1, Math.round(foot * LIGHT.flat));
      const shift = Math.round(nh * LIGHT.skew);
      const pad = 8;
      const sil = document.createElement("canvas");
      sil.width = sw;
      sil.height = foot;
      const sc = sil.getContext("2d");
      if (!sc) return null;
      if (flip) {
        sc.translate(sw, 0);
        sc.scale(-1, 1);
      }
      sc.drawImage(src, 0, 0, sw, foot, 0, 0, sw, foot);
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = "source-in";
      sc.fillStyle = "#000";
      sc.fillRect(0, 0, sw, foot);
      const out = document.createElement("canvas");
      out.width = sw + shift + pad * 2;
      out.height = nh + pad * 2;
      const oc = out.getContext("2d");
      if (!oc) return null;
      if ("filter" in oc) oc.filter = "blur(3px)";
      // Cada ponto sobe menos (achatado) e vai para a direita quanto mais alto estiver.
      oc.setTransform(1, 0, -shift / nh, 1, pad + shift, pad);
      oc.drawImage(sil, 0, 0, sw, foot, 0, 0, sw, nh);
      this.textures.addCanvas(key, out);
      return key;
    }

    placeCast(
      v: ObjView,
      assetKey: AssetKey,
      url: string,
      tiles: number,
      b: { x: number; y: number },
      width: number,
      ratio: number,
      flip: boolean,
    ) {
      const img = v.img as PhaserNS.GameObjects.Image;
      const k = width / img.width; // pontos do jogo por pixel da arte
      const lift = footLift(assetKey, tiles);
      const tex = this.castTexture(url, lift / k, flip);
      if (!tex) return;
      if (!v.cast) v.cast = this.add.image(0, 0, tex).setOrigin(0, 1).setDepth(4);
      if (v.castKey !== tex) {
        v.cast.setTexture(tex);
        v.castKey = tex;
      }
      const t = this.textures.get(tex).getSourceImage() as HTMLCanvasElement;
      const pad = 8;
      const top = b.y + (ASSETS[assetKey]?.offsetY ?? 0) - width * ratio;
      const footY = top + (img.height - lift / k) * k;
      v.cast
        .setPosition(b.x - width / 2 - pad * k, footY + pad * k)
        .setDisplaySize(t.width * k, t.height * k)
        .setAlpha(LIGHT.shadowAlpha);
    }

    drawFence(size: number) {
      if (this.fenceSize === size && this.fence.length > 0) return;
      const pending = fenceOf(size).some((f) => {
        const url = urlOf(f.asset);
        return url ? !this.need(url) : false;
      });
      if (pending) return;
      for (const f of this.fence) f.destroy();
      this.fence = [];
      this.fenceSize = size;
      for (const f of fenceOf(size)) {
        const w = f.w ?? 1;
        const b = tileTop(f.col + w, f.row + w);
        const asset = ASSETS[f.asset];
        const url = urlOf(f.asset);
        if (!url) continue;
        const width = TILE_W * w * asset.scale;
        const img = this.add.image(b.x, b.y + asset.offsetY, url).setOrigin(0.5, 1);
        img.setFlipX(!!f.flip);
        const parts = [img];
        if (this.game.renderer.type === Phaser.WEBGL) {
          const sh = this.add.image(b.x + 4, b.y + asset.offsetY + 5, url).setOrigin(0.5, 1);
          sh.setTintFill(0x000000).setAlpha(0.25).setFlipX(!!f.flip);
          parts.unshift(sh);
        }
        for (const i of parts) {
          i.setDisplaySize(width, (width * i.height) / i.width).setDepth(f.z);
          this.fence.push(i);
        }
      }
      // Mourões nos 4 cantos.
      const posts: [number, number, number][] = [
        [0, 0, 6],
        [size, 0, 6],
        [0, size, 6],
        [size, size, 12 + 4 * size],
      ];
      for (const [c, r, z] of posts) {
        const p = tileTop(c, r);
        const g = this.add.graphics().setDepth(z);
        g.setPosition(p.x - 8, p.y - 46);
        g.fillStyle(0xa86a33, 1);
        g.fillPoints(
          [
            { x: 2, y: 6 },
            { x: 8, y: 3 },
            { x: 14, y: 6 },
            { x: 14, y: 48 },
            { x: 8, y: 51 },
            { x: 2, y: 48 },
          ],
          true,
        );
        g.fillStyle(0x8a5426, 1);
        g.fillPoints(
          [
            { x: 8, y: 9 },
            { x: 14, y: 6 },
            { x: 14, y: 48 },
            { x: 8, y: 51 },
          ],
          true,
        );
        g.fillStyle(0xc98a4b, 1);
        g.fillPoints(
          [
            { x: 2, y: 6 },
            { x: 8, y: 3 },
            { x: 14, y: 6 },
            { x: 8, y: 9 },
          ],
          true,
        );
        this.fence.push(g);
      }
    }

    drawMarks(s: WorldSnapshot) {
      const g = this.marksG;
      g.clear();
      const used = new Set<string>();
      const icon = (id: string, url: string, x: number, y: number, size: number) => {
        if (!this.need(url)) return;
        let img = this.icons.get(id);
        if (!img) {
          img = this.add.image(x, y, url).setOrigin(0.5, 0).setDepth(451);
          this.icons.set(id, img);
        }
        if (img.texture.key !== url) img.setTexture(url);
        img
          .setData("y", y)
          .setX(x)
          .setDisplaySize(size, (size * img.height) / img.width);
        used.add(id);
      };
      for (const o of s.state.objects) {
        const { w, h } = sizeOf(o.kind);
        const b = tileTop(o.col + w, o.row + h);
        if (s.marks) {
          const url = s.marks[o.id];
          if (!url) continue;
          const lift = o.kind === "plot" ? HH * 2 + 10 : liftOf(o.kind) + HH * w;
          icon(o.id, url, b.x, b.y - lift, 30);
          continue;
        }
        if (hasCrow(s.state, o.id)) {
          icon(o.id, CROW_URL, b.x, b.y - HH * 2 - 26, 36);
          continue;
        }
        if (needsWater(o, s.now)) {
          // Gotinha pequena no canto de cima do canteiro.
          const t = tileTop(o.col, o.row);
          const bob = Math.sin(this.time.now / 260 + o.col) * 1.5;
          const x = t.x;
          const y = t.y + 9 + bob;
          g.fillStyle(0x4fb3f6, 1);
          g.lineStyle(1.2, 0x1d5f99, 1);
          g.fillCircle(x, y + 3, 4.5);
          g.fillTriangle(x - 4, y + 1.5, x + 4, y + 1.5, x, y - 6);
          g.strokeCircle(x, y + 3, 4.5);
          g.fillStyle(0xffffff, 0.7);
          g.fillEllipse(x - 1.6, y + 2.5, 2.2, 3.6);
          continue;
        }
        const crate =
          o.kind !== "plot" &&
          showsCrate(o.kind) &&
          isReady(o, s.now, s.state.witherSince, s.state);
        const eggs =
          o.kind === "galinheiro" &&
          !!o.housed?.length &&
          isReady(o, s.now, s.state.witherSince, s.state);
        // Bicho de produção pronto: o ícone do produto fica parado acima dele.
        const product =
          o.kind !== "plot" && isReady(o, s.now, s.state.witherSince, s.state)
            ? ANIMAL_PRODUCTION[o.kind]?.icon
            : undefined;
        const fruit = readyFruit(o, isReady(o, s.now, s.state.witherSince, s.state));
        const url = eggs
          ? urlOf("ovo_ouro")
          : crate
            ? urlOf("i_caixa")
            : (product ?? fruit ?? null);
        if (url) icon(o.id, url, b.x, b.y - (liftOf(o.kind) + HH * w), product && !crate ? 28 : 34);
      }
      for (const [id, img] of this.icons)
        if (!used.has(id)) {
          img.destroy();
          this.icons.delete(id);
        }
    }

    /** Liga ou desliga o contorno amarelo de "pronto para coletar", sem mexer a peça. */
    setGlow(v: ObjView, on: boolean) {
      const fx = v.img.preFX;
      if (on && !v.glow && fx) {
        fx.setPadding(10);
        v.glow = fx.addGlow(READY_GLOW, 3, 0, false, 0.1, 8);
      } else if (!on && v.glow) {
        fx?.remove(v.glow);
        v.glow = null;
      }
    }

    drawGhost(s: WorldSnapshot) {
      const g = this.ghostG;
      g.clear();
      const ghost = s.ghost;
      const spot = s.spot;
      if (!ghost || !spot) {
        this.ghostImg?.setVisible(false);
        this.noImg?.setVisible(false);
        return;
      }
      const t = tileTop(spot.col, spot.row);
      const r = tileTop(spot.col + ghost.w, spot.row);
      const b = tileTop(spot.col + ghost.w, spot.row + ghost.h);
      const l = tileTop(spot.col, spot.row + ghost.h);
      const color = s.ghostValid ? 0x7ad151 : 0xe5484d;
      g.fillStyle(color, 0.45);
      g.fillPoints([t, r, b, l], true);
      g.lineStyle(3, color, 1);
      g.strokePoints([t, r, b, l], true, true);
      const url = ghost.assetKey ? urlOf(ghost.assetKey) : null;
      if (url && this.need(url)) {
        const asset = ASSETS[ghost.assetKey!];
        if (!this.ghostImg) this.ghostImg = this.add.image(0, 0, url).setOrigin(0.5, 1);
        if (this.ghostImg.texture.key !== url) this.ghostImg.setTexture(url);
        const width = TILE_W * ghost.w * asset.scale;
        this.ghostImg
          .setVisible(true)
          .setAlpha(0.7)
          .setDepth(501)
          .setPosition(b.x, b.y + asset.offsetY)
          .setDisplaySize(width, (width * this.ghostImg.height) / this.ghostImg.width);
      } else this.ghostImg?.setVisible(false);
      // Lugar proibido: plaquinha de "não pode" em cima da prévia.
      const no = urlOf("i_proibido");
      if (!s.ghostValid && no && this.need(no)) {
        if (!this.noImg) this.noImg = this.add.image(0, 0, no).setDepth(502);
        this.noImg
          .setVisible(true)
          .setPosition(b.x, b.y - HH * ghost.h)
          .setDisplaySize(36, (36 * this.noImg.height) / this.noImg.width);
      } else this.noImg?.setVisible(false);
    }

    /** Bonequinho andando: posição e passo calculados pelo relógio, a cada quadro. */
    drawWalker() {
      const w = this.snap?.walker;
      if (!w) {
        this.walkerImg?.setVisible(false);
        return;
      }
      for (const url of w.frames) this.need(url);
      const p = walkerPlacement(w, Date.now());
      const url = this.textures.exists(p.url)
        ? p.url
        : w.frames.find((f) => this.textures.exists(f));
      if (!url) return;
      if (!this.walkerImg) this.walkerImg = this.add.image(0, 0, url).setOrigin(0.5, 1);
      if (this.walkerImg.texture.key !== url) this.walkerImg.setTexture(url);
      this.walkerImg
        .setVisible(true)
        .setPosition(p.x, p.y)
        .setDisplaySize(p.width, p.height)
        .setFlipX(p.pose.flip)
        .setDepth(p.depth);
    }

    override update(time: number) {
      this.drawWalker();
      for (const v of this.objects.values()) {
        const img = v.img;
        const enter = v.enterAt ? (time - v.enterAt) / 520 : 1;
        if (enter < 1) {
          // Cai do alto, amassa ao tocar o chão e volta ao tamanho.
          const k = easeOutBack(Math.max(0, enter));
          v.root.setScale(1.25 - 0.25 * k, 0.35 + 0.65 * k);
          img
            .setY(v.baseY - 30 * (1 - easeOutBounce(Math.max(0, enter))))
            .setAlpha(Math.min(1, enter * 4));
          continue;
        }
        const pop = v.popAt ? (time - v.popAt) / 380 : 1;
        if (pop < 1) {
          const k = Math.sin(Math.PI * pop);
          v.root.setScale(1 - 0.07 * k, 1 + 0.14 * k);
          img.setY(v.baseY).setAlpha(1);
          continue;
        }
        if (v.anim === "idle") {
          // Respira e dá um pulinho de vez em quando.
          const t = time / 1000 / v.speed + v.phase;
          const hop = Math.max(0, Math.sin(t * Math.PI * 2)) ** 8 * 4;
          v.root.setScale(1, 1 + Math.sin(t * Math.PI * 4) * 0.015);
          img.setY(v.baseY - hop);
        } else if (v.anim === "ready") {
          // Pronto para coletar: fica parado; quem avisa é o contorno amarelo.
          img.setY(v.baseY);
          v.root.setScale(1);
        } else if (v.anim === "selected") {
          v.root.setScale(1);
          img.setY(v.baseY);
          img.setAlpha(0.75 + Math.sin(time / 130) * 0.25);
          continue;
        } else {
          v.root.setScale(1);
          img.setY(v.baseY);
        }
        img.setAlpha(1);
      }
      for (const img of this.icons.values()) img.setY(img.getData("y") as number);
      // O quadrado tocado brilha e apaga devagar.
      const s = this.snap;
      this.tapG.clear();
      if (s?.tapped && this.tapAt) {
        const k = 1 - (Date.now() - this.tapAt) / 600;
        if (k > 0 && !s.ghost) {
          const t = tileTop(s.tapped.col, s.tapped.row);
          const pts = [
            { x: t.x, y: t.y },
            { x: t.x + HW, y: t.y + HH },
            { x: t.x, y: t.y + HH * 2 },
            { x: t.x - HW, y: t.y + HH },
          ];
          this.tapG.fillStyle(0xffffff, 0.25 * k);
          this.tapG.fillPoints(pts, true);
        }
      }
      if (s?.state.objects.some((o) => needsWater(o, s.now))) this.drawMarks(s);
    }
  };
}

type FarmSceneT = InstanceType<ReturnType<typeof makeScene>>;

export default function PhaserWorld(
  props: WorldSnapshot & { width: number; height: number; visible: boolean },
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FarmSceneT | null>(null);
  const gameRef = useRef<PhaserNS.Game | null>(null);
  const snapRef = useRef<WorldSnapshot>(props);
  snapRef.current = props;

  useEffect(() => {
    let dead = false;
    void import("phaser").then((mod) => {
      const Phaser = (mod.default ?? mod) as typeof PhaserNS;
      if (dead || !hostRef.current) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const Scene = makeScene(Phaser);
      const scene = new Scene();
      scene.setDpr(dpr);
      scene.snap = snapRef.current;
      sceneRef.current = scene;
      const host = hostRef.current;
      gameRef.current = new Phaser.Game({
        type: Phaser.AUTO,
        parent: host,
        width: Math.max(1, host.clientWidth * dpr),
        height: Math.max(1, host.clientHeight * dpr),
        transparent: true,
        antialias: true,
        // Mipmaps: as artes ficam lisas também com o mapa afastado.
        render: { mipmapFilter: "LINEAR_MIPMAP_LINEAR" },
        banner: false,
        input: false,
        audio: { noAudio: true },
        // O canvas tem o dobro de pixels nas telas de alta densidade e é mostrado no tamanho
        // da tela, para o desenho ficar nítido no iPhone.
        scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr },
        scene,
      });
    });
    return () => {
      dead = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Tamanho da tela.
  useEffect(() => {
    const game = gameRef.current;
    if (!game || props.width === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.scale.resize(props.width * dpr, props.height * dpr);
    sceneRef.current?.setDpr(dpr);
    sceneRef.current?.applyView();
  }, [props.width, props.height]);

  // Cada mudança do jogo ou do enquadramento vai para a cena.
  useEffect(() => {
    sceneRef.current?.sync(props);
  });

  return (
    <div
      ref={hostRef}
      className="pointer-events-none absolute inset-0"
      style={{ visibility: props.visible ? "visible" : "hidden" }}
      aria-hidden="true"
    />
  );
}
