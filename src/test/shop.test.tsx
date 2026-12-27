import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ShopDialog, type ShopTab } from "@/components/game/ShopDialog";
import { createInitialState } from "@/game/logic";
import { useState } from "react";

function Harness() {
  const [tab, setTab] = useState<ShopTab>("sementes");
  return (
    <ShopDialog
      open
      onOpenChange={() => {}}
      tab={tab}
      onTabChange={setTab}
      state={{ ...createInitialState(), coins: 500, level: 3, xp: 400 }}
      plantMode={false}
      onPickSeed={vi.fn()}
      onPickStructure={vi.fn()}
      onBuyExpansion={vi.fn()}
    />
  );
}

describe("loja nova", () => {
  it("mostra abas, filtros, cartões e paginação", () => {
    render(<Harness />);
    expect(screen.getByText("Trigo")).toBeTruthy();
    expect(screen.getAllByText(/Bloqueado/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("tab", { name: "Grãos" }));
    expect(screen.queryByText("Morango")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Animais" }));
    expect(screen.getByText("Galinha Branca")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    fireEvent.click(screen.getByRole("tab", { name: "Veículos" }));
    expect(screen.getByText("Trator")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Expansão" }));
    expect(screen.getByText("12x12")).toBeTruthy();
  });
});
