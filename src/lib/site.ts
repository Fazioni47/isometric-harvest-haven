// Each game has its own address. The opening screen shows only the game of the address it
// was opened at; any other address (the Lovable preview, localhost) shows both games.
export type Site = "sitio" | "fazioni" | "todos";

const SITIO_HOSTS = ["sitiopedevento.online", "www.sitiopedevento.online"];
const FAZIONI_HOSTS = ["jogo.fazioni.app", "www.jogo.fazioni.app"];

export function siteForHost(host: string | null | undefined): Site {
  const h = (host ?? "").split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, "");
  if (SITIO_HOSTS.includes(h)) return "sitio";
  if (FAZIONI_HOSTS.includes(h)) return "fazioni";
  return "todos";
}
