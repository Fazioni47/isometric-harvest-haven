import { describe, expect, it } from "vitest";
import {
  GUIDE_STEPS,
  advanceGuide,
  guideCounts,
  guideStepDone,
  guideStepIndex,
  restartGuide,
  skipGuide,
} from "@/game/guide";
import { CROPS } from "@/game/data";
import { createInitialState, harvest, newGame, plow, type GameState } from "@/game/logic";
import { parseSave } from "@/game/storage";

const must = (r: { ok: boolean; state?: GameState }) => {
  if (!r.ok || !r.state) throw new Error("falhou");
  return r.state;
};

describe("Fazioni guia", () => {
  it("fazenda nova começa no primeiro passo e passa com o botão", () => {
    const s = newGame(1_000_000);
    expect(guideStepIndex(s)).toBe(0);
    expect(GUIDE_STEPS[0]!.button).toBeTruthy();
    expect(guideStepIndex(advanceGuide(s))).toBe(1);
  });

  it("colher, arar e plantar terminam quando o jogador faz", () => {
    const now = 1_000_000;
    let s = advanceGuide(newGame(now));
    const step = (st: GameState) => GUIDE_STEPS[guideStepIndex(st)!]!;
    const done = (st: GameState) =>
      guideStepDone(step(st), guideCounts(st), st.guide!.base, { shopOpen: false });
    expect(step(s).id).toBe("colher");
    expect(done(s)).toBe(false);
    const ripe = s.objects.find((o) => o.crop === "trigo")!;
    s = must(harvest(s, ripe.id, now));
    expect(done(s)).toBe(true);
    s = advanceGuide(s);
    expect(step(s).id).toBe("arar");
    expect(done(s)).toBe(false);
    s = must(plow(s, 8, 8));
    expect(done(s)).toBe(true);
    s = advanceGuide(s);
    expect(step(s).id).toBe("plantar");
    expect(guideStepDone(step(s), guideCounts(s), s.guide!.base, { shopOpen: true })).toBe(false);
  });

  it("a loja termina ao abrir e o último botão encerra o tutorial", () => {
    let s = newGame(0);
    while (GUIDE_STEPS[guideStepIndex(s)!]!.id !== "loja") s = advanceGuide(s);
    const loja = GUIDE_STEPS[guideStepIndex(s)!]!;
    expect(guideStepDone(loja, guideCounts(s), s.guide!.base, { shopOpen: true })).toBe(true);
    for (let i = 0; i < GUIDE_STEPS.length; i++) s = advanceGuide(s);
    expect(s.tutorialDone).toBe(true);
    expect(guideStepIndex(s)).toBeNull();
  });

  it("jogador antigo que já colheu não vê o tutorial; pular e rever funcionam", () => {
    const old = createInitialState();
    old.stats.harvested.trigo = 3;
    expect(guideStepIndex(old)).toBeNull();
    expect(guideStepIndex(restartGuide(old))).toBe(0);
    expect(guideStepIndex(skipGuide(newGame(0)))).toBeNull();
  });

  it("o passo fica salvo", () => {
    const s = advanceGuide(advanceGuide(newGame(0)));
    const back = parseSave(JSON.stringify(s));
    expect(back && guideStepIndex(back)).toBe(2);
    expect(back?.guide?.base).toEqual(s.guide?.base);
  });

  it("o Trigo do texto bate com o tempo do jogo", () => {
    expect(CROPS.trigo.growMs).toBe(20 * 60_000);
  });
});
