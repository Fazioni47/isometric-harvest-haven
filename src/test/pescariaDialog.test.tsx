import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { PescariaDialog } from "@/components/game/PescariaDialog";
import { FISHES } from "@/game/data";
import { createInitialState, landFish } from "@/game/logic";

// No jsdom nada tem tamanho (todos os retângulos são 0), então o anzol está "em cima" de todos os
// peixes: o toque fisga o maior, o do fundo. Serve para testar o caminho da fisgada até o prêmio.
const NOON = new Date(2027, 0, 1, 12).getTime();

afterEach(() => vi.useRealTimers());

describe("janela da pescaria de lado", () => {
  it("lança com as iscas escolhidas, fisga o peixe do fundo e mostra o prêmio", () => {
    vi.useFakeTimers();
    const state = { ...createInitialState(), coins: 100 };
    const onCast = vi.fn(() => true);
    const onLand = vi.fn((fish: keyof typeof FISHES) => landFish(state, fish));
    render(
      <PescariaDialog
        state={state}
        now={NOON}
        tema="normal"
        onClose={() => {}}
        onCast={onCast}
        onLand={onLand}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Minhoca/ }));
    fireEvent.click(screen.getByRole("button", { name: /Lançar a linha/ }));
    expect(onCast).toHaveBeenCalledWith(["minhoca"]);

    fireEvent.pointerDown(screen.getByRole("button", { name: /anzol passar/ }));
    expect(onLand).toHaveBeenCalledWith("tucunare");
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(screen.getByText("Que peixão! Um Tucunaré!")).toBeTruthy();
    expect(screen.getByText("Novo no álbum!")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Lançar de novo/ })).toBeTruthy();
  });

  it("sem lançar, tocar na água não pesca nada", () => {
    const onLand = vi.fn();
    render(
      <PescariaDialog
        state={createInitialState()}
        now={NOON}
        tema="tema_inverno"
        onClose={() => {}}
        onCast={() => true}
        onLand={onLand}
      />,
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: /lance a linha/ }));
    expect(onLand).not.toHaveBeenCalled();
  });
});
