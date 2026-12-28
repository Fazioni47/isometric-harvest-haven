import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopArt } from "@/components/game/ShopArt";

describe("arte da loja", () => {
  it("encaixa a imagem inteira no card, do coelho ao celeiro", () => {
    for (const key of ["coelho_marrom", "celeiro", "arvore"] as const) {
      const { container, unmount } = render(<ShopArt assetKey={key} zoom={0.5} />);
      const img = container.querySelector("img");
      expect(img).not.toBeNull();
      expect(img?.className).toContain("object-contain");
      expect(container.querySelector("[style*='zoom']")).toBeNull();
      unmount();
    }
  });
});
