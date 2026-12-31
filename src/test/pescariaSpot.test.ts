import { describe, expect, it } from "vitest";
import { fishingSpot, isFishingSpot } from "@/game/worldLook";
import { inBounds, worldToTile } from "@/game/iso";

describe("laguinho da pescaria no fundo", () => {
  it("o laguinho fica fora do terreno em todos os tamanhos e o toque nele é reconhecido", () => {
    for (const size of [10, 18, 30]) {
      const s = fishingSpot(size);
      const t = worldToTile(s.x, s.y);
      expect(inBounds(t.col, t.row, size)).toBe(false);
      expect(isFishingSpot(t.col, t.row, size)).toBe(true);
      const far = worldToTile(s.x + s.rx * 3, s.y);
      expect(isFishingSpot(far.col, far.row, size)).toBe(false);
    }
  });
});
