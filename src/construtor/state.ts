import { itemDoCatalogo } from "./catalog";
import { criarGrade, indice, TAMANHO_PADRAO } from "./grid";
import {
  areaOcupada,
  arestasDeTras,
  arestasInternas,
  TEXTO_MOTIVO,
  verificarLugar,
} from "./placement";
import { aplicarZonas } from "./rooms";
import { arestaH, arestaV, arestaValida } from "./walls";
import type { ArestaId, Cena, Grade, Objeto, Rotacao } from "./types";

/** Resultado de uma ação: a cena nova, ou o motivo de não poder. */
export type Resultado = { ok: true; cena: Cena } | { ok: false; erro: string };

const ok = (cena: Cena): Resultado => ({ ok: true, cena });
const erro = (texto: string): Resultado => ({ ok: false, erro: texto });

/** Refaz a ocupação de cada célula a partir da lista de objetos. */
export function ocupar(g: Grade, objetos: Objeto[]): Grade {
  const celulas = g.celulas.map((c) => ({ ...c, ocupadaPorId: null as string | null }));
  for (const o of objetos)
    for (const [x, y] of areaOcupada(itemDoCatalogo(o.itemId), o.x, o.y, o.rot))
      celulas[indice(g, x, y)]!.ocupadaPorId = o.id;
  return { ...g, celulas };
}

/** Monta a cena coerente: zonas pelos cômodos e ocupação pelos objetos. */
function montar(grade: Grade, paredes: ArestaId[], objetos: Objeto[], proximoId: number): Cena {
  return { grade: ocupar(aplicarZonas(grade, paredes), objetos), paredes, objetos, proximoId };
}

export function cenaVazia(tamanho = TAMANHO_PADRAO): Cena {
  return montar(criarGrade(tamanho, tamanho), [], [], 1);
}

/** Retângulo de paredes em volta das células x0..x1, y0..y1. */
export function paredesDoRetangulo(x0: number, y0: number, x1: number, y1: number): ArestaId[] {
  const out: ArestaId[] = [];
  for (let x = x0; x <= x1; x++) out.push(arestaH(x, y0), arestaH(x, y1 + 1));
  for (let y = y0; y <= y1; y++) out.push(arestaV(x0, y), arestaV(x1 + 1, y));
  return out;
}

/** Cena de exemplo: salão fechado com uma câmara fria no canto, para testar na hora. */
export function cenaExemplo(): Cena {
  const paredes = new Set([...paredesDoRetangulo(1, 1, 18, 18), ...paredesDoRetangulo(1, 1, 6, 4)]);
  // sem vãos: portas ainda não existem, e um vão juntaria os cômodos
  return montar(criarGrade(), [...paredes], [], 1);
}

export function colocar(cena: Cena, itemId: string, x: number, y: number, rot: Rotacao): Resultado {
  const item = itemDoCatalogo(itemId);
  const v = verificarLugar(cena, item, x, y, rot);
  if (!v.ok) return erro(TEXTO_MOTIVO[v.motivo]);
  const novo: Objeto = { id: `obj${cena.proximoId}`, itemId, x, y, rot };
  return ok(montar(cena.grade, cena.paredes, [...cena.objetos, novo], cena.proximoId + 1));
}

export function mover(cena: Cena, id: string, x: number, y: number, rot?: Rotacao): Resultado {
  const o = cena.objetos.find((q) => q.id === id);
  if (!o) return erro("Esse objeto não existe mais.");
  const r = rot ?? o.rot;
  const v = verificarLugar(cena, itemDoCatalogo(o.itemId), x, y, r, id);
  if (!v.ok) return erro(TEXTO_MOTIVO[v.motivo]);
  const objetos = cena.objetos.map((q) => (q.id === id ? { ...q, x, y, rot: r } : q));
  return ok(montar(cena.grade, cena.paredes, objetos, cena.proximoId));
}

/** Gira 90° no lugar. Se não couber, tenta as outras rotações em sequência. */
export function girar(cena: Cena, id: string): Resultado {
  const o = cena.objetos.find((q) => q.id === id);
  if (!o) return erro("Esse objeto não existe mais.");
  let ultimo = "Não cabe girado aqui.";
  for (let k = 1; k < 4; k++) {
    const r = ((o.rot + k) % 4) as Rotacao;
    const res = mover(cena, id, o.x, o.y, r);
    if (res.ok) return res;
    ultimo = res.erro;
  }
  return erro(ultimo);
}

export function apagarObjeto(cena: Cena, id: string): Resultado {
  if (!cena.objetos.some((o) => o.id === id)) return erro("Esse objeto não existe mais.");
  return ok(
    montar(
      cena.grade,
      cena.paredes,
      cena.objetos.filter((o) => o.id !== id),
      cena.proximoId,
    ),
  );
}

/** Põe paredes nas arestas. Pula as que já existem e recusa as que cortariam um móvel. */
export function adicionarParedes(cena: Cena, arestas: ArestaId[]): Resultado {
  const atuais = new Set(cena.paredes);
  const internas = new Set(
    cena.objetos.flatMap((o) => arestasInternas(itemDoCatalogo(o.itemId), o.x, o.y, o.rot)),
  );
  const novas = arestas.filter((a) => arestaValida(cena.grade, a) && !atuais.has(a));
  if (novas.some((a) => internas.has(a))) return erro("A parede passaria por cima de um móvel.");
  if (!novas.length) return erro("Já tem parede aí.");
  return ok(montar(cena.grade, [...cena.paredes, ...novas], cena.objetos, cena.proximoId));
}

export function apagarParede(cena: Cena, aresta: ArestaId): Resultado {
  if (!cena.paredes.includes(aresta)) return erro("Não tem parede aí.");
  const presa = cena.objetos.find((o) => {
    const item = itemDoCatalogo(o.itemId);
    return item.exigeParede && arestasDeTras(item, o.x, o.y, o.rot).includes(aresta);
  });
  if (presa)
    return erro(
      `O ${itemDoCatalogo(presa.itemId).nome.toLowerCase()} está encostado nessa parede.`,
    );
  return ok(
    montar(
      cena.grade,
      cena.paredes.filter((a) => a !== aresta),
      cena.objetos,
      cena.proximoId,
    ),
  );
}
