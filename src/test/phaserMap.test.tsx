import { describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { IsoMap } from "@/components/game/IsoMap";
import { newGame } from "@/game/logic";

// O Phaser precisa de um navegador de verdade; aqui só conferimos a troca de quem desenha.
const seen: { objects: number; z: number }[] = [];
vi.mock("@/components/game/PhaserWorld", () => ({
  default: (p: { state: { objects: unknown[] }; view: { z: number } }) => {
    seen.push({ objects: p.state.objects.length, z: p.view.z });
    return <div data-testid="phaser-world" />;
  },
}));

class RO {
  cb: () => void;
  constructor(cb: () => void) {
    this.cb = cb;
  }
  observe() {
    this.cb();
  }
  disconnect() {}
}

describe("mapa no Phaser (versão de teste)", () => {
  it("o Phaser desenha o mundo e o DOM não desenha a fazenda de novo", async () => {
    vi.stubGlobal("ResizeObserver", RO);
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, value: 390 });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      value: 844,
    });
    const state = newGame(1_000);
    const props = {
      state,
      now: 2_000,
      ghost: null,
      selectedId: null,
      pinnedId: null,
      pickSprites: true,
      onTileClick: vi.fn(),
      canSweep: () => false,
      onSweep: vi.fn(),
      renderBubble: () => null,
    };
    const phaser = render(<IsoMap {...props} engine="phaser" />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(phaser.getByTestId("phaser-world")).toBeTruthy();
    expect(phaser.container.querySelectorAll("img[src*='/galinha.webp']").length).toBe(0);
    expect(seen.at(-1)?.objects).toBe(state.objects.length);
    expect(seen.at(-1)?.z).toBeGreaterThan(0);
    phaser.unmount();

    const dom = render(<IsoMap {...props} />);
    expect(dom.queryByTestId("phaser-world")).toBeNull();
    expect(dom.container.querySelectorAll("img[src*='/galinha.webp']").length).toBe(1);
    // A galinha também projeta a sua sombra no chão (a imagem da sombra é pintada num canvas).
    expect(dom.container.querySelectorAll("[data-sombra='galinha']").length).toBe(1);
  });
});
