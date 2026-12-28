import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ShopDialog, type ShopTab, type SpecialsView } from "@/components/game/ShopDialog";
import { createInitialState } from "@/game/logic";
import { useState } from "react";

const noSpecials: SpecialsView = {
  owned: [],
  looks: [],
  signedIn: false,
  payEnabled: false,
  onBuy: vi.fn(),
  onToggle: vi.fn(),
};

function Harness({ specials = noSpecials }: { specials?: SpecialsView }) {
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
      specials={specials}
    />
  );
}

describe("loja nova", () => {
  it("tem um botão de fechar próprio, fora da fileira de abas", () => {
    const onOpenChange = vi.fn();
    render(
      <ShopDialog
        open
        onOpenChange={onOpenChange}
        tab="sementes"
        onTabChange={() => {}}
        state={createInitialState()}
        plantMode={false}
        onPickSeed={vi.fn()}
        onPickStructure={vi.fn()}
        onBuyExpansion={vi.fn()}
        specials={noSpecials}
      />,
    );
    const close = screen.getByRole("button", { name: "Fechar a loja" });
    expect(close.closest("[role=tablist]")).toBeNull();
    fireEvent.click(close);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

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

  it("itens especiais: sem login pede para entrar, sem chave mostra em breve", () => {
    const { unmount } = render(<Harness />);
    fireEvent.click(screen.getByRole("tab", { name: "✨ Especiais" }));
    expect(screen.getByText("Fazenda de Inverno")).toBeTruthy();
    expect(screen.getAllByText("R$ 9,90").length).toBe(3);
    expect(screen.getAllByText("Entre na conta para comprar").length).toBeGreaterThan(0);
    unmount();
    render(<Harness specials={{ ...noSpecials, signedIn: true }} />);
    fireEvent.click(screen.getByRole("tab", { name: "✨ Especiais" }));
    expect(screen.getAllByText("Pagamento em breve").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Comprar com Pix/ })).toBeNull();
  });

  it("itens especiais: compra pelo Pix e liga o que já é seu", () => {
    const onBuy = vi.fn();
    const onToggle = vi.fn();
    render(
      <Harness
        specials={{
          ...noSpecials,
          signedIn: true,
          payEnabled: true,
          owned: ["tema_inverno"],
          onBuy,
          onToggle,
        }}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "✨ Especiais" }));
    fireEvent.click(screen.getByRole("tab", { name: "Temas" }));
    fireEvent.click(screen.getByRole("button", { name: "Usar Fazenda de Inverno" }));
    expect(onToggle).toHaveBeenCalledWith("tema_inverno");
    fireEvent.click(screen.getByRole("button", { name: "Comprar com Pix Festa Junina" }));
    expect(onBuy).toHaveBeenCalledWith("tema_junina");
  });
});
