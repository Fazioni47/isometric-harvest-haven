import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { approximateRegion, projectGlobe } from "@/lib/journey";
import { FarmEntrance } from "@/components/game/FarmEntrance";

vi.mock("@/components/game/FarmGame", () => ({ FarmGame: () => <div>Fazenda aberta</div> }));
let success: PositionCallback;
let failure: PositionErrorCallback;
const location = vi.fn((ok: PositionCallback, error: PositionErrorCallback) => { success = ok; failure = error; });
function setup(reduced = false) {
  Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() }) });
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition: location } });
  render(<FarmEntrance />);
}
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("viagem opcional", () => {
  it("não pede localização antes do clique e permite pular", () => {
    setup(); expect(location).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Pular introdução" }));
    expect(screen.getByText("Fazenda aberta")).toBeInTheDocument();
    expect(location).not.toHaveBeenCalled();
  });
  it("viaja para um destino imaginário quando a permissão é negada", () => {
    setup(); fireEvent.click(screen.getByRole("button", { name: "Viajar até minha região" }));
    expect(location).toHaveBeenCalledTimes(1);
    act(() => failure({ code: 1 } as GeolocationPositionError));
    expect(screen.getByText("Tudo bem não compartilhar. Vamos a um cantinho imaginário!")).toBeInTheDocument();
  });
  it("usa somente a região na viagem após a permissão", () => {
    setup(); fireEvent.click(screen.getByRole("button", { name: "Viajar até minha região" }));
    act(() => success({ coords: { latitude: -23.5505, longitude: -46.6333 } } as GeolocationPosition));
    expect(screen.getByText("SUA REGIÃO · DESTINO APROXIMADO")).toBeInTheDocument();
    expect(screen.queryByText(/23\.5505|46\.6333/)).not.toBeInTheDocument();
  });
  it("ignora uma resposta de localização que chega depois de pular", () => {
    setup(); fireEvent.click(screen.getByRole("button", { name: "Viajar até minha região" }));
    fireEvent.click(screen.getByRole("button", { name: "Pular introdução" }));
    act(() => success({ coords: { latitude: 35, longitude: 140 } } as GeolocationPosition));
    expect(screen.getByText("Fazenda aberta")).toBeInTheDocument();
  });
  it("permite viajar sem localização e pausar", () => {
    setup(); fireEvent.click(screen.getByRole("button", { name: "Viajar sem localização" }));
    expect(location).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Pausar viagem" }));
    expect(screen.getByRole("button", { name: "Continuar viagem" })).toBeInTheDocument();
  });
  it("não anima a viagem quando há preferência por movimento reduzido", () => {
    setup(true); fireEvent.click(screen.getByRole("button", { name: "Viajar sem localização" }));
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("Viagem sem animação, respeitando sua preferência de movimento.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Entrar na fazenda" }));
    expect(screen.getByText("Fazenda aberta")).toBeInTheDocument();
  });
  it("não mostra coordenadas precisas na região aproximada", () => {
    expect(approximateRegion(-23.5505, -46.6333)).toEqual({ latitude: -25, longitude: -45 });
  });
  it("centraliza a região escolhida na ilustração do planeta", () => {
    const point = { latitude: 35, longitude: 140 };
    expect(projectGlobe(point, point)).toMatchObject({ x: 250, y: 250, visible: true });
  });
});
