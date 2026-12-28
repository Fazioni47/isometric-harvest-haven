import { describe, expect, it } from "vitest";
import { spriteAt, type SpriteRect } from "@/components/game/spriteHit";

// Arte de teste 100 x 100: só a metade esquerda tem tinta.
const halfLeft = (_url: string, u: number) => (u < 0.5 ? 255 : 0);
const square = () => 1;
const rect = (cx: number, extra: Partial<SpriteRect> = {}): SpriteRect => ({
  url: "/a.webp",
  cx,
  bottom: 100,
  width: 100,
  flip: false,
  ...extra,
});

describe("toque pelo desenho da peça", () => {
  it("acerta a peça onde tem tinta e ignora a parte transparente", () => {
    const items = [{ obj: "arvore", rect: rect(50) }];
    expect(spriteAt(items, 20, 50, halfLeft, square).obj).toBe("arvore");
    expect(spriteAt(items, 80, 50, halfLeft, square).obj).toBeNull();
    expect(spriteAt(items, 20, 150, halfLeft, square).obj).toBeNull();
  });

  it("a da frente ganha, mas o vão transparente dela deixa tocar a de trás", () => {
    const items = [
      { obj: "frente", rect: rect(50) },
      { obj: "atras", rect: rect(0) },
    ];
    expect(spriteAt(items, 20, 50, halfLeft, square).obj).toBe("frente");
    // x = 30 fica na metade direita (sem tinta) da de trás, mas na esquerda da da frente.
    expect(spriteAt(items, 30, 50, halfLeft, square).obj).toBe("frente");
    // x = -30: só a de trás passa por ali, e na metade com tinta.
    expect(spriteAt(items, -30, 50, halfLeft, square).obj).toBe("atras");
  });

  it("peça espelhada usa o desenho espelhado", () => {
    const items = [{ obj: "vaca", rect: rect(50, { flip: true }) }];
    expect(spriteAt(items, 80, 50, halfLeft, square).obj).toBe("vaca");
    expect(spriteAt(items, 20, 50, halfLeft, square).obj).toBeNull();
  });

  it("arte ainda sem cópia avisa para usar o jeito antigo", () => {
    const items = [{ obj: "x", rect: rect(50) }];
    const res = spriteAt(items, 20, 50, () => null, () => null);
    expect(res).toEqual({ obj: null, unknown: true });
  });
});
