import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Amigo, Mensagem } from "@/lib/amigos";

// As funções do banco viram falsas: o teste confere só o que a janela faz com elas.
const banco = vi.hoisted(() => ({
  meuPerfil: vi.fn(),
  listaAmigos: vi.fn(),
  adicionar: vi.fn(),
  remover: vi.fn(),
  conversa: vi.fn(),
  enviar: vi.fn(),
}));
vi.mock("@/lib/amigos", async (orig) => ({ ...(await orig<object>()), ...banco }));

import { FriendsDialog, useAmigos } from "@/components/game/FriendsDialog";

const ana: Amigo = {
  id: "a1",
  nome: "Ana",
  codigo: "ANA234",
  estado: "amigo",
  nivel: 7,
  xp: 900,
  naoLidas: 2,
};
const beto: Amigo = {
  ...ana,
  id: "b1",
  nome: "Beto",
  codigo: "BET234",
  estado: "pedido",
  naoLidas: 0,
};

function Janela(props: { chatId?: string | null; onVisit?: (a: Amigo) => void; codigo?: string }) {
  const amigos = useAmigos(true);
  return (
    <FriendsDialog
      open
      onOpenChange={() => {}}
      logado
      amigos={amigos}
      codigoInicial={props.codigo ?? null}
      chatId={props.chatId ?? null}
      onChat={() => {}}
      onVisit={props.onVisit ?? (() => {})}
    />
  );
}

beforeEach(() => {
  for (const f of Object.values(banco)) f.mockReset();
  banco.listaAmigos.mockResolvedValue([beto, ana]);
});

describe("janela dos amigos", () => {
  it("sem nome ainda, pede o nome de fazendeiro", async () => {
    banco.meuPerfil
      .mockResolvedValueOnce(null)
      .mockResolvedValue({ nome: "Gui", codigo: "GUI234" });
    render(<Janela />);
    const campo = await screen.findByPlaceholderText("Ex.: Gui da Roça");
    fireEvent.change(campo, { target: { value: "Gui" } });
    fireEvent.click(screen.getByText("Salvar"));
    expect(await screen.findByText("GUI234")).toBeTruthy();
    expect(banco.meuPerfil).toHaveBeenCalledWith("Gui");
  });

  it("mostra o código, o convite do WhatsApp, pedidos e amigos", async () => {
    banco.meuPerfil.mockResolvedValue({ nome: "Gui", codigo: "GUI234" });
    const onVisit = vi.fn();
    render(<Janela onVisit={onVisit} codigo="ZZZ234" />);
    expect(await screen.findByText("GUI234")).toBeTruthy();
    const whats = screen.getByText("Convidar pelo WhatsApp").closest("a")!;
    expect(decodeURIComponent(whats.href)).toContain("/sitio?amigo=GUI234");
    // O código do link de convite já vem no campo.
    expect((screen.getByLabelText("Código do amigo") as HTMLInputElement).value).toBe("ZZZ234");
    expect(screen.getByText("Querem ser seus amigos")).toBeTruthy();

    banco.adicionar.mockResolvedValue("Beto");
    fireEvent.click(screen.getByText("Aceitar"));
    await waitFor(() => expect(banco.adicionar).toHaveBeenCalledWith("BET234"));

    fireEvent.click(screen.getByText("Visitar"));
    expect(onVisit).toHaveBeenCalledWith(ana);
  });

  it("conversa: lê, manda e mostra a mensagem como o banco devolveu", async () => {
    banco.meuPerfil.mockResolvedValue({ nome: "Gui", codigo: "GUI234" });
    const oi: Mensagem = { id: 1, minha: false, texto: "oi Gui", criadoEm: "" };
    banco.conversa.mockResolvedValue([oi]);
    banco.enviar.mockResolvedValue({ id: 2, minha: true, texto: "seu ***", criadoEm: "" });
    render(<Janela chatId="a1" />);
    expect(await screen.findByText("oi Gui")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Mensagem"), { target: { value: "seu bobo" } });
    await act(async () => {
      fireEvent.click(screen.getByText("Enviar"));
    });
    expect(banco.enviar).toHaveBeenCalledWith("a1", "seu bobo");
    expect(await screen.findByText("seu ***")).toBeTruthy();
  });
});
