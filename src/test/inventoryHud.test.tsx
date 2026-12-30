import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BottomHud, type Tool } from "@/components/game/BottomHud";
import { InventoryDialog } from "@/components/game/InventoryDialog";
import { createInitialState, place, store, type GameState, type Result } from "@/game/logic";

const ok = (r: Result): GameState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};

function Hud({ onInventory = vi.fn() }: { onInventory?: () => void }) {
  const [tool, setTool] = useState<Tool>("select");
  return (
    <BottomHud
      classic
      tool={tool}
      shopOpen={false}
      visiting={false}
      level={20}
      fuel={10}
      fuelMax={20}
      friends={[]}
      missionsOpen={false}
      missionsBadge={0}
      giftReady={false}
      onTool={setTool}
      onMachine={(m) => setTool(m)}
      onShop={vi.fn()}
      onMissions={vi.fn()}
      onGift={vi.fn()}
      onFriend={vi.fn()}
      onInventory={onInventory}
      inventoryCount={2}
    />
  );
}

describe("seta com o leque e baú de inventário", () => {
  it("a seta abre o leque; com uma ferramenta escolhida, um toque volta para a seta", () => {
    render(<Hud />);
    const arrow = screen.getByRole("button", { name: /^Seta/ });
    expect(screen.queryByRole("button", { name: "Regador (3)" })).toBeNull();
    fireEvent.click(arrow);
    fireEvent.click(screen.getByRole("button", { name: "Regador (3)" }));
    expect(screen.queryByRole("button", { name: "Regador (3)" })).toBeNull();
    fireEvent.click(arrow);
    // Voltou para a seta comum, sem abrir o leque.
    expect(screen.queryByRole("button", { name: "Regador (3)" })).toBeNull();
    expect(arrow.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(arrow);
    expect(screen.getByRole("button", { name: "Mover e girar (5)" })).toBeTruthy();
  });

  it("o baú abre o inventário e mostra quantos itens tem", () => {
    const onInventory = vi.fn();
    render(<Hud onInventory={onInventory} />);
    const chest = screen.getByRole("button", { name: "Baú: guardar itens sem vender" });
    expect(chest.textContent).toContain("2");
    fireEvent.click(chest);
    expect(onInventory).toHaveBeenCalled();
  });

  it("a janela do baú lista os itens guardados e coloca de volta", () => {
    let s: GameState = { ...createInitialState(), coins: 50_000, xp: 1_000_000, level: 20 };
    s = ok(place(s, "laranjeira", 2, 2, 0));
    s = ok(place(s, "laranjeira", 4, 4, 0));
    for (const o of s.objects.filter((x) => x.kind === "laranjeira")) s = ok(store(s, o.id));
    const onPlace = vi.fn();
    const onStoreMode = vi.fn();
    render(
      <InventoryDialog
        open
        state={s}
        onOpenChange={vi.fn()}
        onPlace={onPlace}
        onStoreMode={onStoreMode}
      />,
    );
    expect(screen.getByText("Laranjeira")).toBeTruthy();
    expect(screen.getByText("x2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Colocar" }));
    expect(onPlace).toHaveBeenCalledWith("laranjeira");
    fireEvent.click(screen.getByRole("button", { name: "Guardar itens da fazenda" }));
    expect(onStoreMode).toHaveBeenCalled();
  });
});
