// Each game has its own address. The opening screen shows only the game of the address it
// was opened at; any other address (the Lovable preview, localhost) shows both games.
export type Site = "sitio" | "fazioni" | "todos";

const SITIO_HOSTS = ["sitiopedevento.online", "www.sitiopedevento.online"];
const FAZIONI_HOSTS = ["jogo.fazioni.app", "www.jogo.fazioni.app"];

// Maquetes 3D: planta.fazioni.app abre só a lista de maquetes (arquivos em public/plantas).
const PLANTA_HOSTS = ["planta.fazioni.app", "www.planta.fazioni.app"];
export const PLANTAS_HOME = "/plantas/index.html";

const firstHost = (host: string | null | undefined) =>
  (host ?? "").split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, "");

/** No endereço das maquetes, toda página do site leva para a lista de maquetes. */
export function isPlantaHost(host: string | null | undefined): boolean {
  return PLANTA_HOSTS.includes(firstHost(host));
}

export function siteForHost(host: string | null | undefined): Site {
  const h = firstHost(host);
  if (SITIO_HOSTS.includes(h)) return "sitio";
  if (FAZIONI_HOSTS.includes(h)) return "fazioni";
  return "todos";
}

/** Endereços de cada jogo: no endereço de um jogo, os do outro voltam para a tela de entrada. */
const SITIO_PATHS = ["/sitio", "/sitio-beta", "/beta"];
const FAZIONI_PATHS = ["/fazioni", "/jogos/fazioni", "/assados", "/kart"];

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
