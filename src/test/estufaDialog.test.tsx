import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EstufaDialog } from "@/components/game/EstufaDialog";
import { CROP_ORDER, xpForLevel } from "@/game/data";
import { HYBRIDS, HYBRID_ORDER } from "@/game/cross";
import { createInitialState, place, startCross, type GameState } from "@/game/logic";

const T0 = 5_000_000;

function farm(): { state: GameState; id: string } {
  const base = createInitialState();
  const state: GameState = {
    ...base,
    level: 12,
    xp: xpForLevel(12),
    coins: 10_000,
    stats: {
      ...base.stats,
      harvested: Object.fromEntries(
        CROP_ORDER.map((c) => [c, c === "melancia" ? 0 : 2]),
      ) as GameState["stats"]["harvested"],
    },
    cross: { found: ["espiga_verde"], harvested: { espiga_verde: 1 } },
  };
  const res = place(state, "estufa", 0, 0, T0);
  if (!res.ok) throw new Error(res.reason);
  return { state: res.state, id: res.state.objects.find((o) => o.kind === "estufa")!.id };
}

describe("janela da Estufa do Cruzamento", () => {
  it("escolhe duas plantas colhidas e cruza", () => {
    const { state, id } = farm();
    const onStart = vi.fn();
    render(
      <EstufaDialog
        state={state}
        estufaId={id}
        now={T0}
        onClose={vi.fn()}
        onStart={onStart}
        onCollect={vi.fn()}
      />,
    );
    // Só aparecem plantas já colhidas (a Melancia ainda não).
    expect(screen.getByRole("button", { name: /Trigo/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Espiga Verde/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Melancia$/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Trigo$/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Milho$/ }));
    // Maçã Dourada ainda não foi descoberta: aparece como planta misteriosa.
    expect(screen.getByText("uma planta misteriosa!")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Cruzar ·/ }));
    expect(onStart).toHaveBeenCalledWith("trigo", "milho");
  });

  it("dupla que não cruza avisa, e o álbum mostra descobertas e dicas", () => {
    const { state, id } = farm();
    render(
      <EstufaDialog
        state={state}
        estufaId={id}
        now={T0}
        onClose={vi.fn()}
        onStart={vi.fn()}
        onCollect={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Trigo$/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Tomate$/ }));
    expect(screen.getByText(/não cruzam/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: `Álbum 1/${HYBRID_ORDER.length}` }));
    expect(screen.getByText("Espiga Verde")).toBeTruthy();
    expect(screen.getAllByText("???").length).toBe(HYBRID_ORDER.length - 1);
    expect(screen.getByText("Dica: Trigo + ?")).toBeTruthy();
  });

  it("mostra o tempo que falta e o botão de colher quando fica pronta", () => {
    const { state, id } = farm();
    const res = startCross(state, id, "espinafre", "trigo", T0);
    if (!res.ok) throw new Error(res.reason);
    const onCollect = vi.fn();
    const { rerender } = render(
      <EstufaDialog
        state={res.state}
        estufaId={id}
        now={T0 + 60_000}
        onClose={vi.fn()}
        onStart={vi.fn()}
        onCollect={onCollect}
      />,
    );
    expect(screen.getByText(/Pronta em/)).toBeTruthy();
    rerender(
      <EstufaDialog
        state={res.state}
        estufaId={id}
        now={T0 + HYBRIDS.espiga_verde.growMs}
        onClose={vi.fn()}
        onStart={vi.fn()}
        onCollect={onCollect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Colher" }));
    expect(onCollect).toHaveBeenCalled();
  });
});
