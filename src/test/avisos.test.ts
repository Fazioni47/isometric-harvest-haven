import { expect, test } from "vitest";
import { nextAviso } from "@/lib/avisos";
import { newGame } from "@/game/logic";
import { CROPS } from "@/game/data";
test("next aviso", () => {
  const now = 1_000_000_000_000;
  const s = { ...newGame(now), objects: [
    { id: "a", kind: "plot" as const, col: 0, row: 0, flip: false, crop: "morango" as const, plantedAt: now, lastCollect: null, watered: true },
    { id: "b", kind: "plot" as const, col: 1, row: 0, flip: false, crop: "morango" as const, plantedAt: now + 1000, lastCollect: null, watered: true },
    { id: "c", kind: "plot" as const, col: 2, row: 0, flip: false, crop: "trigo" as const, plantedAt: now - CROPS.trigo.growMs, lastCollect: null, watered: true },
  ] };
  const n = nextAviso(s, now)!;
  expect(n.at).toBe(now + CROPS.morango.growMs);
  expect(n.body).toBe("Hora de colher: Morango!");
  expect(nextAviso({ ...s, objects: [s.objects[2]!] }, now)).toBe(null);
});
