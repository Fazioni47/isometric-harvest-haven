import { describe, expect, it } from "vitest";
import { fitShift } from "@/game/safeArea";

const IPHONE = { w: 390, h: 844 };
const NOTCH = { top: 47, right: 0, bottom: 34, left: 0 };

describe("fitShift: balões cabem na área segura", () => {
  it("não mexe no que já cabe", () => {
    expect(fitShift({ left: 100, top: 200, right: 300, bottom: 260 }, IPHONE, NOTCH)).toEqual({
      dx: 0,
      dy: 0,
    });
  });

  it("desce o que ficaria atrás do relógio e abaixo do HUD", () => {
    const box = { left: 100, top: 10, right: 300, bottom: 70 };
    expect(fitShift(box, IPHONE, NOTCH).dy).toBe(47 + 8 - 10);
    expect(fitShift(box, IPHONE, NOTCH, 8, 48).dy).toBe(47 + 48 - 10);
  });

  it("puxa para dentro o que passa da borda direita ou esquerda", () => {
    expect(fitShift({ left: 250, top: 300, right: 410, bottom: 360 }, IPHONE, NOTCH).dx).toBe(
      390 - 8 - 410,
    );
    expect(fitShift({ left: -30, top: 300, right: 130, bottom: 360 }, IPHONE, NOTCH).dx).toBe(38);
  });

  it("sobe o que passaria da barra de baixo", () => {
    expect(fitShift({ left: 10, top: 780, right: 200, bottom: 830 }, IPHONE, NOTCH).dy).toBe(
      844 - 34 - 8 - 830,
    );
  });

  it("maior que a tela fica preso no topo e na esquerda", () => {
    const big = { left: -20, top: -50, right: 500, bottom: 1000 };
    expect(fitShift(big, IPHONE, NOTCH)).toEqual({ dx: 28, dy: 105 });
  });
});
