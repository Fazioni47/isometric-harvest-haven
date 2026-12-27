import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ASSETS } from "@/config/assetsConfig";
import { NEW_ART } from "@/config/sitioArt";
import { STRUCTURES, STRUCTURE_ORDER } from "@/game/data";
import { emptyStats } from "@/game/logic";

describe("artes novas do Sítio", () => {
  it("has every image file in public/sitio-arte", () => {
    for (const art of Object.values(NEW_ART)) {
      expect(existsSync(`public${art.url}`), art.url).toBe(true);
    }
  });

  it("gives every shop item a picture", () => {
    for (const id of STRUCTURE_ORDER) {
      const def = STRUCTURES[id];
      expect(ASSETS[def.asset], id).toBeDefined();
      if (def.produce) expect(ASSETS[def.produce.readyAsset], id).toBeDefined();
    }
  });

  it("lists every item once and counts purchases for the new ones", () => {
    expect(new Set(STRUCTURE_ORDER).size).toBe(Object.keys(STRUCTURES).length);
    const stats = emptyStats();
    expect(stats.bought.galinha).toBe(0);
    expect(stats.bought.laranjeira).toBe(0);
  });
});
