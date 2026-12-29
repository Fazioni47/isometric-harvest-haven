import { describe, expect, it } from "vitest";
import { criarGrade, indice } from "@/construtor/grid";
import { arestaEntre, arestaH, arestasDoTraco, arestaV } from "@/construtor/walls";
import { detectarComodos } from "@/construtor/rooms";
import { itemDoCatalogo } from "@/construtor/catalog";
import { areaOcupada, arestasDeTras, verificarLugar } from "@/construtor/placement";
import { desfazer, iniciar, registrar } from "@/construtor/history";
import {
  adicionarParedes,
  apagarObjeto,
  apagarParede,
  cenaExemplo,
  cenaVazia,
  colocar,
  girar,
  mover,
  paredesDoRetangulo,
} from "@/construtor/state";
import type { Cena } from "@/construtor/types";

const okCena = (r: ReturnType<typeof colocar>): Cena => {
  if (!r.ok) throw new Error(r.erro);
  return r.cena;
};

describe("construtor: grade e paredes", () => {
  it("cria 20 x 20 células com piso, zona e ocupadaPorId", () => {
    const g = criarGrade();
    expect(g.celulas).toHaveLength(400);
    expect(g.celulas[0]).toEqual({ piso: "ceramica", zona: "externo", ocupadaPorId: null });
  });

  it("parede fica na aresta entre duas células", () => {
    expect(arestaEntre(2, 3, 3, 3)).toBe(arestaV(3, 3));
    expect(arestaEntre(2, 3, 2, 4)).toBe(arestaH(2, 4));
    expect(arestasDoTraco([1, 1], [4, 2])).toEqual([arestaH(1, 1), arestaH(2, 1), arestaH(3, 1)]);
    expect(arestasDoTraco([5, 1], [5, 3])).toEqual([arestaV(5, 1), arestaV(5, 2)]);
  });

  it("detecta cômodo fechado: o maior é o salão e o menor é câmara fria", () => {
    const g = criarGrade();
    const paredes = [...paredesDoRetangulo(1, 1, 10, 10), ...paredesDoRetangulo(12, 1, 14, 3)];
    const fechados = detectarComodos(g, paredes).filter((c) => c.fechado);
    expect(fechados).toHaveLength(2);
    expect(fechados.find((c) => c.zona === "salao")!.celulas).toHaveLength(100);
    expect(fechados.find((c) => c.zona === "camara_fria")!.celulas).toHaveLength(9);
  });

  it("uma porta aberta junta a câmara ao salão", () => {
    const g = criarGrade();
    const paredes = new Set([
      ...paredesDoRetangulo(1, 1, 10, 10),
      ...paredesDoRetangulo(1, 1, 3, 3),
    ]);
    expect(detectarComodos(g, paredes).filter((c) => c.fechado)).toHaveLength(2);
    paredes.delete(arestaH(2, 4));
    expect(detectarComodos(g, paredes).filter((c) => c.fechado)).toHaveLength(1);
  });

  it("o exemplo tem salão e câmara fria", () => {
    const c = cenaExemplo();
    const zonas = new Set(c.grade.celulas.map((q) => q.zona));
    expect(zonas.has("salao")).toBe(true);
    expect(zonas.has("camara_fria")).toBe(true);
  });
});

describe("construtor: colocar, girar e colisão", () => {
  it("gôndola 2x1 ocupa duas células e gira para 1x2", () => {
    const g = itemDoCatalogo("gondola");
    expect(areaOcupada(g, 3, 3, 0)).toEqual([
      [3, 3],
      [4, 3],
    ]);
    expect(areaOcupada(g, 3, 3, 1)).toEqual([
      [3, 3],
      [3, 4],
    ]);
  });

  it("marca ocupadaPorId e bloqueia sobreposição", () => {
    let c = cenaVazia();
    c = okCena(colocar(c, "caixa", 5, 5, 0));
    const id = c.objetos[0]!.id;
    for (const [x, y] of [
      [5, 5],
      [6, 5],
      [5, 6],
      [6, 6],
    ])
      expect(c.grade.celulas[indice(c.grade, x!, y!)]!.ocupadaPorId).toBe(id);
    const r = colocar(c, "gondola", 6, 6, 0);
    expect(r.ok).toBe(false);
  });

  it("não deixa sair do terreno", () => {
    expect(colocar(cenaVazia(), "balcao_refrigerado", 18, 0, 0).ok).toBe(false);
  });

  it("balcão refrigerado só entra encostado na parede", () => {
    const vazia = cenaVazia();
    expect(colocar(vazia, "balcao_refrigerado", 2, 2, 0).ok).toBe(false);
    const comParede = okCena(adicionarParedes(vazia, arestasDoTraco([2, 2], [5, 2])));
    expect(arestasDeTras(itemDoCatalogo("balcao_refrigerado"), 2, 2, 0)).toEqual([
      arestaH(2, 2),
      arestaH(3, 2),
      arestaH(4, 2),
    ]);
    expect(colocar(comParede, "balcao_refrigerado", 2, 2, 0).ok).toBe(true);
    // de costas para o outro lado não encosta
    expect(colocar(comParede, "balcao_refrigerado", 2, 2, 2).ok).toBe(false);
  });

  it("parede no meio do móvel bloqueia", () => {
    const c = okCena(adicionarParedes(cenaVazia(), [arestaV(4, 3)]));
    expect(verificarLugar(c, itemDoCatalogo("gondola"), 3, 3, 0)).toEqual({
      ok: false,
      motivo: "parede_no_meio",
    });
  });

  it("não levanta parede por cima de um móvel nem apaga a parede de um balcão", () => {
    let c = okCena(adicionarParedes(cenaVazia(), arestasDoTraco([2, 2], [5, 2])));
    c = okCena(colocar(c, "balcao_refrigerado", 2, 2, 0));
    expect(apagarParede(c, arestaH(3, 2)).ok).toBe(false);
    c = okCena(colocar(c, "gondola", 8, 8, 0));
    expect(adicionarParedes(c, [arestaV(9, 8)]).ok).toBe(false);
  });

  it("gira 90° e move, e apaga", () => {
    let c = okCena(colocar(cenaVazia(), "gondola", 5, 5, 0));
    const id = c.objetos[0]!.id;
    c = okCena(girar(c, id));
    expect(c.objetos[0]!.rot).toBe(1);
    c = okCena(mover(c, id, 10, 10));
    expect(c.grade.celulas[indice(c.grade, 5, 5)]!.ocupadaPorId).toBeNull();
    expect(c.grade.celulas[indice(c.grade, 10, 11)]!.ocupadaPorId).toBe(id);
    c = okCena(apagarObjeto(c, id));
    expect(c.objetos).toHaveLength(0);
  });
});

describe("construtor: histórico", () => {
  it("desfaz na ordem certa", () => {
    const a = cenaVazia();
    const b = okCena(colocar(a, "caixa", 1, 1, 0));
    const c = okCena(colocar(b, "gondola", 5, 5, 0));
    let h = registrar(registrar(iniciar(a), b), c);
    expect(h.atual.objetos).toHaveLength(2);
    h = desfazer(h);
    expect(h.atual.objetos).toHaveLength(1);
    h = desfazer(h);
    expect(h.atual.objetos).toHaveLength(0);
    expect(desfazer(h)).toBe(h);
  });
});
