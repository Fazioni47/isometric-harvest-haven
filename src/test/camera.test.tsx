import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import {
  clampView,
  coverRange,
  coverZoom,
  momentumStep,
  releaseVelocity,
  rubber,
  viewRange,
  withinScenery,
  zoomStep,
} from "@/game/camera";
import { IsoMap } from "@/components/game/IsoMap";
import { forestRect, sceneryRect } from "@/game/worldLook";
import { MATA } from "@/config/sitioArt";
import { existsSync } from "node:fs";
import { farmCenter } from "@/game/iso";
import { newGame } from "@/game/logic";

describe("câmera do mapa em Phaser", () => {
  const r = viewRange(12, 1, 390, 844);

  it("o meio da tela fica sempre sobre o terreno", () => {
    const fora = clampView({ x: 99_999, y: -99_999, z: 1 }, r);
    expect(fora.x).toBe(r.maxX);
    expect(fora.y).toBe(r.minY);
    const c = farmCenter(12);
    // Mapa centrado está dentro dos limites.
    const centro = { x: 195 - c.x, y: 422 - c.y, z: 1 };
    expect(clampView(centro, r)).toEqual(centro);
  });

  it("na borda o mapa vai cada vez menos (elástico) e nunca passa do máximo", () => {
    expect(rubber(50, 0, 100)).toBe(50);
    const a = rubber(140, 0, 100);
    const b = rubber(400, 0, 100);
    expect(a).toBeGreaterThan(100);
    expect(b).toBeGreaterThan(a);
    expect(b - 100).toBeLessThan(90);
    expect(rubber(-10_000, 0, 100)).toBeGreaterThan(-90);
  });

  it("solto com o dedo em movimento, o mapa desliza, freia e para dentro dos limites", () => {
    const vel0 = releaseVelocity([
      { t: 0, x: 0, y: 0 },
      { t: 50, x: 50, y: 0 },
      { t: 100, x: 100, y: 0 },
    ]);
    expect(vel0.vx).toBeCloseTo(1);
    let v = { x: r.minX + 10, y: r.minY + 10, z: 1 };
    let vel = { vx: -2, vy: 0 };
    let moved = 0;
    for (let i = 0; i < 600; i++) {
      const res = momentumStep(v, vel, 16, r);
      moved += Math.abs(res.view.x - v.x);
      v = res.view;
      vel = res.vel;
      if (res.done) break;
    }
    expect(moved).toBeGreaterThan(20);
    expect(Math.abs(v.x - clampView(v, r).x)).toBeLessThan(0.5);
    expect(vel.vx).toBe(0);
  });

  it("o zoom suave chega ao alvo sem mexer no ponto que estava sob o dedo", () => {
    let v = { x: 0, y: 0, z: 1 };
    const px = 200;
    const world = (px - v.x) / v.z;
    for (let i = 0; i < 200; i++) {
      const res = zoomStep(v, 2, px, 300, 16);
      v = res.view;
      if (res.done) break;
    }
    expect(v.z).toBe(2);
    expect((px - v.x) / v.z).toBeCloseTo(world);
  });
});

class RO {
  cb: () => void;
  constructor(cb: () => void) {
    this.cb = cb;
  }
  observe() {
    this.cb();
  }
  disconnect() {}
}
class FakePointer extends MouseEvent {
  pointerId: number;
  pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? "touch";
  }
}

const views = vi.hoisted(() => [] as { x: number; y: number; z: number }[]);
vi.mock("@/components/game/PhaserWorld", () => ({
  default: (p: { view: { x: number; y: number; z: number } }) => {
    views.push(p.view);
    return <div data-testid="phaser-world" />;
  },
}));

describe("arrastar no /sitio-beta", () => {
  it("a borda do cenário nunca entra na tela do celular", () => {
    const rect = sceneryRect(12);
    const z = coverZoom(rect, 390, 844);
    for (const zz of [z, z * 1.5, 2]) {
      const r = coverRange(rect, zz, 390, 844);
      for (const x of [r.minX, r.maxX])
        for (const y of [r.minY, r.maxY]) {
          expect(x + zz * rect.x).toBeLessThanOrEqual(0.001);
          expect(x + zz * (rect.x + rect.w)).toBeGreaterThanOrEqual(390 - 0.001);
          expect(y + zz * rect.y).toBeLessThanOrEqual(0.001);
          expect(y + zz * (rect.y + rect.h)).toBeGreaterThanOrEqual(844 - 0.001);
        }
    }
  });

  it("a mata em volta cobre a tela até no zoom mais afastado, no celular e no PC", () => {
    expect(existsSync(`public${MATA.url}`)).toBe(true);
    for (const size of [12, 16, 20]) {
      const rect = forestRect(size);
      const screens: [number, number][] = [
        [390, 844],
        [1920, 1080],
        [2560, 1440],
      ];
      for (const [w, h] of screens) expect(coverZoom(rect, w, h)).toBeLessThanOrEqual(0.3);
      // A mata envolve o cenário inteiro.
      const sc = sceneryRect(size);
      expect(rect.x).toBeLessThan(sc.x);
      expect(rect.y).toBeLessThan(sc.y);
      expect(rect.x + rect.w).toBeGreaterThan(sc.x + sc.w);
      expect(rect.y + rect.h).toBeGreaterThan(sc.y + sc.h);
    }
  });

  it("jogar o mapa para longe não perde a fazenda de vista", async () => {
    vi.stubGlobal("ResizeObserver", RO);
    vi.stubGlobal("PointerEvent", FakePointer);
    vi.stubGlobal("requestAnimationFrame", undefined);
    HTMLElement.prototype.setPointerCapture = () => {};
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 390 });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      value: 844,
    });
    const state = newGame(1_000);
    const ui = render(
      <IsoMap
        state={state}
        now={2_000}
        ghost={null}
        selectedId={null}
        pinnedId={null}
        pickSprites
        onTileClick={vi.fn()}
        canSweep={() => false}
        onSweep={vi.fn()}
        renderBubble={() => null}
        engine="phaser"
      />,
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    const mapa = ui.getByTestId("mapa");
    // Começa fora da fazenda (canto de cima) para o gesto mover o mapa.
    fireEvent.pointerDown(mapa, { pointerId: 1, clientX: 10, clientY: 10 });
    for (let i = 1; i <= 20; i++)
      fireEvent.pointerMove(mapa, { pointerId: 1, clientX: 10 + i * 300, clientY: 10 });
    // No meio do arrasto o mapa vai até o limite, mas a borda do cenário nunca entra na tela.
    const z = views.at(-1)!.z;
    const cover = coverRange(forestRect(state.size), z, 390, 844);
    const r = withinScenery(viewRange(state.size, z, 390, 844), cover);
    expect(views.at(-1)!.x).toBeLessThanOrEqual(cover.maxX + 0.5);
    fireEvent.pointerUp(mapa, { pointerId: 1, clientX: 6010, clientY: 10 });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    // Solto, volta para dentro: o meio da tela fica sobre o terreno.
    const end = views.at(-1)!;
    expect(end.x).toBeLessThanOrEqual(r.maxX + 0.5);
    expect(clampView(end, r).x).toBeCloseTo(end.x, 0);
    ui.unmount();
    vi.unstubAllGlobals();
  });
});
