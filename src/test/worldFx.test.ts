import { describe, expect, it } from "vitest";
import { newGame, type FarmObject, type GameState } from "@/game/logic";
import { worldFx } from "@/game/worldFx";

const with_ = (s: GameState, objects: FarmObject[]): GameState => ({ ...s, objects });
const plot = (id: string, extra: Partial<FarmObject> = {}): FarmObject => ({
  id,
  kind: "plot",
  col: 1,
  row: 1,
  flip: false,
  crop: null,
  plantedAt: null,
  lastCollect: null,
  watered: false,
  ...extra,
});

describe("efeitos do mapa (partículas e pulinhos)", () => {
  const base = newGame(1_000);

  it("não solta nada na primeira tela nem quando nada mudou", () => {
    expect(worldFx(null, base)).toEqual([]);
    expect(worldFx(base, base)).toEqual([]);
  });

  it("arar, plantar, regar e colher viram efeitos no canteiro certo", () => {
    const a = with_(base, [...base.objects]);
    const arado = with_(a, [...a.objects, plot("novo")]);
    expect(worldFx(a, arado)).toEqual([{ type: "arar", id: "novo", col: 1, row: 1 }]);
    const plantado = with_(a, [...a.objects, plot("novo", { crop: "trigo", plantedAt: 2_000 })]);
    expect(worldFx(arado, plantado).map((e) => e.type)).toEqual(["plantar"]);
    const regado = with_(a, [
      ...a.objects,
      plot("novo", { crop: "trigo", plantedAt: 2_000, watered: true }),
    ]);
    expect(worldFx(plantado, regado).map((e) => e.type)).toEqual(["regar"]);
    const colhido = with_(a, [...a.objects, plot("novo")]);
    expect(worldFx(regado, colhido)).toEqual([
      { type: "colher", id: "novo", col: 1, row: 1, crop: "trigo" },
    ]);
  });

  it("peça nova ou mudada de lugar entra com pulinho; recolher dá sacudida", () => {
    const vaca: FarmObject = { ...plot("v1"), kind: "vaca", col: 3, row: 3 };
    const a = with_(base, [...base.objects]);
    const b = with_(a, [...a.objects, vaca]);
    expect(worldFx(a, b)).toEqual([{ type: "chegar", id: "v1", col: 3, row: 3 }]);
    const movida = with_(a, [...a.objects, { ...vaca, col: 4 }]);
    expect(worldFx(b, movida).map((e) => e.type)).toEqual(["chegar"]);
    const recolhida = with_(a, [...a.objects, { ...vaca, lastCollect: 9_000 }]);
    expect(worldFx(b, recolhida).map((e) => e.type)).toEqual(["recolher"]);
  });

  it("trocar de fazenda (vizinho) não vira chuva de efeitos", () => {
    const outra = with_(
      base,
      base.objects.map((o, i) => ({ ...o, id: `x${i}` })),
    );
    expect(worldFx(base, outra)).toEqual([]);
  });
});
