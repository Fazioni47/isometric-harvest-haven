import { beforeEach, describe, expect, it } from "vitest";
import { MAX_BACKUPS, addBackup, dailyBackup, listBackups } from "@/lib/saveBackups";
import { SAVE_KEYS, applyRemote } from "@/lib/cloudSave";
import { clearGame, loadGame, serializeSave } from "@/game/storage";
import { newGame } from "@/game/logic";

const DAY = 86_400_000;

describe("cópias de segurança dos saves", () => {
  beforeEach(() => window.localStorage.clear());

  it("guarda as mais novas primeiro, sem repetir, e no máximo 6", () => {
    for (let i = 0; i < 9; i++) addBackup("sitio", `save ${i}`, "diaria", i * DAY);
    addBackup("sitio", "save 8", "diaria", 10 * DAY);
    const list = listBackups("sitio");
    expect(list.length).toBe(MAX_BACKUPS);
    expect(list[0]?.data).toBe("save 8");
    expect(list.at(-1)?.data).toBe("save 3");
  });

  it("faz uma cópia por dia ao abrir o jogo", () => {
    window.localStorage.setItem(SAVE_KEYS.sitio, "fazenda A");
    dailyBackup("sitio", 0);
    window.localStorage.setItem(SAVE_KEYS.sitio, "fazenda B");
    dailyBackup("sitio", 3_600_000);
    expect(listBackups("sitio").map((b) => b.data)).toEqual(["fazenda A"]);
    dailyBackup("sitio", DAY + 1);
    expect(listBackups("sitio").map((b) => b.data)).toEqual(["fazenda B", "fazenda A"]);
  });

  it("antes de trazer o save da conta, guarda o do aparelho", () => {
    window.localStorage.setItem(SAVE_KEYS.sitio, "do aparelho");
    applyRemote("u1", "sitio", "da conta");
    expect(window.localStorage.getItem(SAVE_KEYS.sitio)).toBe("da conta");
    expect(listBackups("sitio")[0]).toMatchObject({
      data: "do aparelho",
      reason: "antes-da-conta",
    });
  });

  it("um save que não abriu nunca some, e recomeçar guarda o anterior", () => {
    window.localStorage.setItem(SAVE_KEYS.sitio, "{quebrado");
    loadGame();
    expect(listBackups("sitio")[0]).toMatchObject({ data: "{quebrado", reason: "nao-abriu" });
    const farm = serializeSave(newGame(0));
    window.localStorage.setItem(SAVE_KEYS.sitio, farm);
    clearGame();
    expect(window.localStorage.getItem(SAVE_KEYS.sitio)).toBeNull();
    expect(listBackups("sitio")[0]).toMatchObject({ data: farm, reason: "recomecar" });
  });

  it("os jogos têm cópias separadas", () => {
    addBackup("fazioni", "mercado", "diaria", 0);
    expect(listBackups("sitio")).toEqual([]);
    expect(listBackups("fazioni").length).toBe(1);
  });
});
