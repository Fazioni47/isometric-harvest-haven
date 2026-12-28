import EN from "./en.json";

/**
 * Tradução da versão para o CrazyGames. O jogo é escrito em português; aqui cada texto que
 * aparece na tela (e os rótulos title, aria-label, alt e placeholder) é trocado pelo inglês,
 * pelo dicionário en.json. Textos montados com números ou nomes ({0}, {n}) viram padrões.
 */
export type Lang = "pt" | "en";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const escape = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&");

interface Pattern {
  re: RegExp;
  names: string[];
  out: string;
  weight: number;
}

const exact = new Map<string, string>();
/** Mesmo dicionário sem maiúsculas: nomes aparecem em minúsculas no meio das frases. */
const lower = new Map<string, string>();
const patterns: Pattern[] = [];
for (const [pt, en] of Object.entries(EN as Record<string, string>)) {
  const key = norm(pt);
  if (!/\{(\d+|n)\}/.test(key)) {
    exact.set(key, en);
    if (!lower.has(key.toLowerCase())) lower.set(key.toLowerCase(), en);
    continue;
  }
  const names: string[] = [];
  let source = "";
  let literal = 0;
  for (const part of key.split(/(\{(?:\d+|n)\})/)) {
    const m = /^\{(\d+|n)\}$/.exec(part);
    if (m) {
      const name = m[1]!;
      if (names.includes(name)) source += `\\${names.indexOf(name) + 1}`;
      else {
        names.push(name);
        source += "(.+?)";
      }
    } else {
      source += escape(part).replace(/[{}]/g, "\\$&");
      literal += part.length;
    }
  }
  patterns.push({ re: new RegExp(`^${source}$`), names, out: en, weight: literal });
}
// Os padrões com mais texto fixo vêm primeiro: são os mais específicos.
patterns.sort((a, b) => b.weight - a.weight);

const cache = new Map<string, string>();

/** "1.500" vira "1,500"; "120 mil" vira "120k". */
function numbers(s: string): string | null {
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return s.replace(/\./g, ",");
  const mil = /^(\d[\d.]*) mil$/.exec(s);
  if (mil) return `${mil[1]!.replace(/\./g, ",")}k`;
  return null;
}

function translateCore(text: string, depth: number): string {
  const key = norm(text);
  if (!key) return text;
  const hit = exact.get(key);
  if (hit !== undefined) return hit;
  const low = lower.get(key.toLowerCase());
  if (low !== undefined) {
    const small = key[0] !== undefined && key[0] === key[0].toLowerCase();
    return small ? low.charAt(0).toLowerCase() + low.slice(1) : low;
  }
  const num = numbers(key);
  if (num !== null) return num;
  if (depth > 2) return key;
  for (const p of patterns) {
    const m = p.re.exec(key);
    if (!m) continue;
    let out = p.out;
    p.names.forEach((name, i) => {
      const value = translateCore(m[i + 1]!, depth + 1);
      out = out.split(`{${name}}`).join(value);
    });
    return out;
  }
  return key;
}

/** Traduz um texto inteiro, mantendo os espaços das pontas (o React junta pedaços assim). */
export function translate(text: string): string {
  const cached = cache.get(text);
  if (cached !== undefined) return cached;
  const lead = /^\s*/.exec(text)![0];
  const trail = /\s*$/.exec(text)![0];
  const core = text.slice(lead.length, text.length - trail.length);
  const done = core ? translateCore(core, 0) : core;
  const out = done === norm(core) ? text : lead + done + trail;
  if (cache.size > 5000) cache.clear();
  cache.set(text, out);
  return out;
}

const ATTRS = ["title", "aria-label", "alt", "placeholder"];
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE"]);

interface Seen {
  src: string;
  out: string;
}
const texts = new WeakMap<Text, Seen>();
const attrs = new WeakMap<Element, Map<string, Seen>>();
let lang: Lang = "pt";

function fixText(node: Text) {
  if (node.parentElement && SKIP.has(node.parentElement.tagName)) return;
  const seen = texts.get(node);
  const src = seen && node.data === seen.out ? seen.src : node.data;
  const out = lang === "en" ? translate(src) : src;
  texts.set(node, { src, out });
  if (node.data !== out) node.data = out;
}

function fixAttrs(el: Element) {
  for (const name of ATTRS) {
    const value = el.getAttribute(name);
    if (value === null) continue;
    let map = attrs.get(el);
    if (!map) attrs.set(el, (map = new Map()));
    const seen = map.get(name);
    const src = seen && value === seen.out ? seen.src : value;
    const out = lang === "en" ? translate(src) : src;
    map.set(name, { src, out });
    if (value !== out) el.setAttribute(name, out);
  }
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return fixText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
  if (root.nodeType === Node.ELEMENT_NODE) {
    if (SKIP.has((root as Element).tagName)) return;
    fixAttrs(root as Element);
  }
  const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = it.nextNode(); n; n = it.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) fixText(n as Text);
    else fixAttrs(n as Element);
  }
}

let observer: MutationObserver | null = null;
let titleSrc = "";

/** Liga a tradução da página inteira e acompanha tudo o que o React desenhar depois. */
export function startTranslator(initial: Lang): void {
  titleSrc = document.title;
  setLanguage(initial);
  observer?.disconnect();
  observer = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") fixText(m.target as Text);
      else if (m.type === "attributes") fixAttrs(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS,
  });
}

export function setLanguage(next: Lang): void {
  lang = next;
  document.documentElement.lang = next === "en" ? "en" : "pt-BR";
  document.title = next === "en" ? translate(titleSrc) : titleSrc;
  walk(document.body);
}

export const currentLanguage = (): Lang => lang;

/** Idioma inicial: o que o jogador escolheu antes ou o do aparelho; inglês na dúvida. */
export function pickLanguage(saved: string | null, locale: string | undefined): Lang {
  if (saved === "pt" || saved === "en") return saved;
  return locale?.toLowerCase().startsWith("pt") ? "pt" : "en";
}
