import { cloud } from "@/lib/cloud";

// Amigos de verdade do Sítio (2026-12-31). Tudo passa por funções do banco (sitio_*) que
// conferem quem pede; as tabelas ficam fechadas para os jogadores. SQL em docs/amigos.md.

export interface Perfil {
  nome: string;
  codigo: string;
}

export interface Amigo {
  id: string;
  nome: string;
  codigo: string;
  /** amigo: os dois se adicionaram. pedido: ele me adicionou. enviado: eu adicionei. */
  estado: "amigo" | "pedido" | "enviado";
  nivel: number | null;
  xp: number | null;
  naoLidas: number;
}

export interface Mensagem {
  id: number;
  minha: boolean;
  texto: string;
  criadoEm: string;
}

const CODIGO = /^[A-HJ-NP-Z2-9]{6}$/;

/** Código de amigo como o jogador digitou ou colou (aceita minúsculas e espaços). */
export function limpaCodigo(texto: string): string | null {
  const c = texto.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return CODIGO.test(c) ? c : null;
}

/** Endereço do convite: abre o Sítio já com o código para adicionar. */
export function linkConvite(codigo: string, origem: string): string {
  return `${origem}/sitio?amigo=${codigo}`;
}

/** Texto pronto para mandar no WhatsApp. */
export function textoConvite(nome: string, codigo: string, origem: string): string {
  return `${nome} te chamou para ser vizinho no Sítio Pé de Vento! Meu código de amigo é ${codigo}. Entre por aqui: ${linkConvite(codigo, origem)}`;
}

/** Erros que as funções do banco levantam, em português de jogo. */
const ERROS: Record<string, string> = {
  login: "Entre na sua conta para ter amigos.",
  nome_tamanho: "O nome precisa ter de 2 a 16 letras.",
  nome_feio: "Escolha outro nome, sem palavrão.",
  nome_reservado: "Esse nome é do criador do jogo. Escolha outro.",
  sem_perfil: "Escolha seu nome de fazendeiro primeiro.",
  codigo: "Não achei ninguém com esse código.",
  voce: "Esse é o seu próprio código.",
  muitos: "Sua lista de amigos está cheia.",
  amigo: "Vocês ainda não são amigos: os dois precisam se adicionar.",
  tamanho: "A mensagem precisa ter de 1 a 200 letras.",
  rapido: "Calma! Espere um pouquinho antes de mandar mais mensagens.",
};

export function erroAmigos(error: { message?: string } | null | undefined): string {
  const m = error?.message ?? "";
  if (m in ERROS) return ERROS[m]!;
  if (m.toLowerCase().includes("fetch")) return "Sem conexão agora. Tente de novo.";
  return "Não deu certo agora. Tente de novo.";
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const sb = cloud();
  if (!sb) throw new Error(ERROS["login"]);
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw new Error(erroAmigos(error));
  return data as T;
}

/** Lê o perfil; com um nome, cria (ganha o código) ou troca o nome. */
export async function meuPerfil(nome?: string): Promise<Perfil | null> {
  const rows = await rpc<Perfil[]>("sitio_meu_perfil", nome === undefined ? {} : { p_nome: nome });
  return rows[0] ?? null;
}

/** Adiciona pelo código e devolve o nome do amigo. */
export const adicionar = (codigo: string) => rpc<string>("sitio_adicionar", { p_codigo: codigo });

export const remover = (id: string, bloquear = false) =>
  rpc<null>("sitio_remover", { p_amigo: id, p_bloquear: bloquear });

export async function listaAmigos(): Promise<Amigo[]> {
  const rows = await rpc<
    {
      id: string;
      nome: string;
      codigo: string;
      estado: Amigo["estado"];
      nivel: number | null;
      xp: number | null;
      nao_lidas: number;
    }[]
  >("sitio_amigos");
  return rows.map((r) => ({ ...r, naoLidas: r.nao_lidas }));
}

/** O save do Sítio do amigo (texto, como fica no aparelho), ou null se ele nunca salvou. */
export const fazendaDoAmigo = (id: string) => rpc<string | null>("sitio_fazenda", { p_amigo: id });

type Linha = { id: number; minha: boolean; texto: string; criado_em: string };
const mensagem = (r: Linha): Mensagem => ({
  id: r.id,
  minha: r.minha,
  texto: r.texto,
  criadoEm: r.criado_em,
});

/** Mensagens depois de `depois`, da mais velha para a mais nova; marca as recebidas como lidas. */
export async function conversa(id: string, depois = 0): Promise<Mensagem[]> {
  const rows = await rpc<Linha[]>("sitio_conversa", { p_amigo: id, p_depois: depois });
  return rows.map(mensagem).reverse();
}

/** Manda a mensagem e devolve como ficou (palavrões trocados por ***). */
export async function enviar(id: string, texto: string): Promise<Mensagem> {
  const rows = await rpc<Linha[]>("sitio_enviar", { p_amigo: id, p_texto: texto });
  return mensagem(rows[0]!);
}

/** Junta mensagens novas às que já estão na tela, sem repetir. */
export function juntaMensagens(antigas: Mensagem[], novas: Mensagem[]): Mensagem[] {
  const ids = new Set(antigas.map((m) => m.id));
  return [...antigas, ...novas.filter((m) => !ids.has(m.id))].sort((a, b) => a.id - b.id);
}
