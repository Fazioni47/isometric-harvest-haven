// Each game has its own address. The opening screen shows only the game of the address it
// was opened at; any other address (the Lovable preview, localhost) shows both games.
export type Site = "sitio" | "fazioni" | "todos";

const SITIO_HOSTS = ["sitiopedevento.online", "www.sitiopedevento.online"];
const FAZIONI_HOSTS = ["jogo.fazioni.app", "www.jogo.fazioni.app"];

const firstHost = (host: string | null | undefined) =>
  (host ?? "").split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, "");

export function siteForHost(host: string | null | undefined): Site {
  const h = firstHost(host);
  if (SITIO_HOSTS.includes(h)) return "sitio";
  if (FAZIONI_HOSTS.includes(h)) return "fazioni";
  return "todos";
}

/** Endereços de cada jogo: no endereço de um jogo, os do outro voltam para a tela de entrada. */
const SITIO_PATHS = ["/sitio", "/sitio-beta", "/beta"];
const FAZIONI_PATHS = ["/fazioni", "/jogos/fazioni", "/assados", "/kart", "/maquetes", "/montar", "/construtor"];

/** Maquetes 3D prontas (páginas em public/maquetes), em jogo.fazioni.app/maquetes. */
export const MAQUETES_HOME = "/maquetes/index.html";

/** O endereço curto /maquetes leva à lista de maquetes. */
export function isMaquetesShortcut(pathname: string): boolean {
  const path = (pathname.split(/[?#]/)[0] ?? "/").replace(/\/+$/, "");
  return path === "/maquetes";
}

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

/** O caminho pode abrir neste endereço? No preview e no localhost tudo abre. */
export function pathAllowed(site: Site, pathname: string): boolean {
  const path = (pathname.split(/[?#]/)[0] ?? "/").replace(/\/+$/, "") || "/";
  if (site === "sitio") return !FAZIONI_PATHS.some((b) => under(path, b));
  if (site === "fazioni") return !SITIO_PATHS.some((b) => under(path, b));
  return true;
}

/** Endereço de cada jogo, para o sitemap e os links absolutos. */
export const SITE_URL: Record<Exclude<Site, "todos">, string> = {
  sitio: "https://sitiopedevento.online",
  fazioni: "https://jogo.fazioni.app",
};
