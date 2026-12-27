import { describe, expect, it } from "vitest";
import { planSync } from "@/lib/cloudSave";

describe("account save sync", () => {
  it("does nothing when neither side has a game", () => {
    expect(planSync(null, null, null)).toBe("none");
  });
  it("uploads a device game the account does not have yet", () => {
    expect(planSync("a", null, null)).toBe("push");
  });
  it("brings the account game to a device without one", () => {
    expect(planSync(null, null, "a")).toBe("pull");
  });
  it("brings newer account progress when this device did not play since the last sync", () => {
    expect(planSync("a", "a", "b")).toBe("pull");
  });
  it("uploads device progress when the account did not change since the last sync", () => {
    expect(planSync("b", "a", "a")).toBe("push");
  });
  it("asks the player when both changed", () => {
    expect(planSync("b", "a", "c")).toBe("conflict");
    expect(planSync("b", null, "c")).toBe("conflict");
  });
  it("treats equal saves as in sync", () => {
    expect(planSync("a", null, "a")).toBe("same");
  });
});
