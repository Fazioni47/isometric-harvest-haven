import { expect, test } from "vitest";
import { newGame, buyProtection, speedUp, isWithered, witherAt, type GameState } from "@/game/logic";
import { CROPS } from "@/game/data";
import { parseSave } from "@/game/storage";
const H = 3_600_000;
function farm(now: number): GameState {
  const s = newGame(now);
  return { ...s, cash: 100, witherSince: 0, objects: [
    { id: "p1", kind: "plot", col: 0, row: 0, flip: false, crop: "trigo", plantedAt: now - CROPS.trigo.growMs, lastCollect: null, watered: true },
    { id: "p2", kind: "plot", col: 1, row: 0, flip: false, crop: "melancia", plantedAt: now, lastCollect: null, watered: true },
  ] };
}
test("protection keeps ready plants alive and restarts clock after", () => {
  const t0 = 1_000_000_000_000;
  const s = farm(t0);
  const g = CROPS.trigo.growMs;
  expect(isWithered(s.objects[0]!, t0 + g, s)).toBe(true);
  const r = buyProtection(s, 24, t0 + 1000);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.state.cash).toBe(97);
  expect(isWithered(r.state.objects[0]!, t0 + 23 * H, r.state)).toBe(false);
  expect(witherAt(r.state.objects[0]!, r.state)).toBe(t0 + 1000 + 24 * H + g);
  // extend while active
  const r2 = buyProtection(r.state, 36, t0 + 2 * H);
  if (!r2.ok) throw 0;
  expect(r2.state.protect!.until).toBe(t0 + 1000 + 60 * H);
  // after expiry, new protection keeps alive plants, withered stay withered
  const late = t0 + 1000 + 60 * H + g - 1; // trigo still alive
  const r3 = buyProtection(r2.state, 48, late);
  if (!r3.ok) throw 0;
  expect(isWithered(r3.state.objects[0]!, late + 47 * H, r3.state)).toBe(false);
  // save round trip
  const back = parseSave(JSON.stringify(r3.state))!;
  expect(back.protect).toEqual(r3.state.protect);
  expect(witherAt(back.objects[0]!, back)).toBe(witherAt(r3.state.objects[0]!, r3.state));
});
test("withered before purchase stays withered", () => {
  const t0 = 1_000_000_000_000;
  const s = farm(t0);
  const g = CROPS.trigo.growMs;
  const r = buyProtection(s, 24, t0 + g + 1);
  if (!r.ok) throw 0;
  expect(isWithered(r.state.objects[0]!, t0 + g + 2, r.state)).toBe(true);
});
test("speedups", () => {
  const t0 = 1_000_000_000_000;
  const s = farm(t0);
  const r = speedUp(s, "plantas", t0);
  if (!r.ok) throw 0;
  expect(r.state.objects[1]!.plantedAt).toBe(t0 - 6 * H);
  expect(r.state.cash).toBe(96);
  expect(speedUp(s, "animais", t0).ok).toBe(false);
});
