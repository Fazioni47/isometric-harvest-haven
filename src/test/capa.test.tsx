import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FarmEntrance } from "@/components/game/FarmEntrance";
import { DOOR_MS } from "@/components/game/SitioCover";

vi.mock("@/components/game/FarmGame", () => ({ FarmGame: () => <div>Fazenda aberta</div> }));
vi.mock("@/components/account/CloudGate", () => ({
  CloudGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const location = vi.fn();
function setup(reduced = false, through = false) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  });
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: location },
  });
  const onEnter = vi.fn();
  render(<FarmEntrance through={through} onEnter={onEnter} />);
  return onEnter;
}
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("capa do celeiro", () => {
  it("mostra a capa com o nome e não pede localização", () => {
    setup();
    expect(screen.getByText("Pé de Vento")).toBeInTheDocument();
    expect(screen.queryByText("Fazenda aberta")).not.toBeInTheDocument();
    expect(location).not.toHaveBeenCalled();
  });
  it("abre a porta e só depois entra na fazenda", () => {
    vi.useFakeTimers();
    const onEnter = setup();
    fireEvent.click(screen.getByRole("button", { name: /Entrar na fazenda/ }));
    expect(document.querySelector(".capa-entrando")).not.toBeNull();
    expect(onEnter).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(DOOR_MS));
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
  it("entra na hora quando há preferência por movimento reduzido", () => {
    const onEnter = setup(true);
    fireEvent.click(screen.getByRole("button", { name: /Entrar na fazenda/ }));
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
  it("um segundo toque não entra duas vezes", () => {
    vi.useFakeTimers();
    const onEnter = setup();
    const button = screen.getByRole("button", { name: /Entrar na fazenda/ });
    fireEvent.click(button);
    fireEvent.click(button);
    act(() => vi.advanceTimersByTime(DOOR_MS * 2));
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
  it("depois da porta abre a fazenda com a luz do celeiro", () => {
    setup(false, true);
    expect(screen.getByText("Fazenda aberta")).toBeInTheDocument();
    expect(document.querySelector(".capa-chegada")).not.toBeNull();
  });
});
