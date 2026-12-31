import { describe, expect, it } from "vitest";
import { erroAmigos, juntaMensagens, limpaCodigo, linkConvite, textoConvite } from "@/lib/amigos";
import { HELPS_MAX } from "@/game/data";
import { canHelp, createInitialState, friendHelpKey, helpFriend } from "@/game/logic";
import { parseSave, serializeSave } from "@/game/storage";

describe("código e convite de amigo", () => {
  it("aceita o código digitado de qualquer jeito", () => {
    expect(limpaCodigo(" ab c2 d9 ")).toBe("ABC2D9");
    expect(limpaCodigo("ABC")).toBeNull();
    // Sem 0, O, 1 e I, que se confundem.
    expect(limpaCodigo("ABCD0O")).toBeNull();
  });

  it("monta o link e o texto do WhatsApp", () => {
    expect(linkConvite("ABC2D9", "https://sitiopedevento.online")).toBe(
      "https://sitiopedevento.online/sitio?amigo=ABC2D9",
    );
    expect(textoConvite("Gui", "ABC2D9", "https://x.y")).toContain(
      "https://x.y/sitio?amigo=ABC2D9",
    );
  });

  it("explica os erros do banco", () => {
    expect(erroAmigos({ message: "codigo" })).toContain("código");
    expect(erroAmigos({ message: "algo estranho" })).toContain("Tente de novo");
  });

  it("junta mensagens sem repetir e em ordem", () => {
    const m = (id: number) => ({ id, minha: false, texto: String(id), criadoEm: "" });
    expect(juntaMensagens([m(1), m(3)], [m(3), m(2)]).map((x) => x.id)).toEqual([1, 2, 3]);
  });
});

describe("ajudar a fazenda de um amigo", () => {
  const plot = { id: "p1", kind: "plot" as const, crop: "trigo" as const };

  it("usa as ajudas do Zé e só ajuda plantação e bicho", () => {
    const s = createInitialState();
    const res = helpFriend(s, "amigo-1", plot, 0);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.neighbor.helps).toBe(HELPS_MAX - 1);
    expect(helpFriend(res.state, "amigo-1", plot, 0).ok).toBe(false);
    // O mesmo id em outro amigo é outra ajuda.
    expect(helpFriend(res.state, "amigo-2", plot, 0).ok).toBe(true);
    expect(canHelp({ kind: "plot", crop: null })).toBe(false);
  });

  it("a ajuda no amigo continua salva depois de recarregar", () => {
    const res = helpFriend(createInitialState(), "amigo-1", plot, 0);
    if (!res.ok) throw new Error(res.reason);
    const back = parseSave(serializeSave(res.state));
    expect(back?.neighbor.helpedIds).toContain(friendHelpKey("amigo-1", "p1"));
  });
});
