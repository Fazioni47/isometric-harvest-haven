import type { Site } from "./site";

// Cada endereço vira um "app" próprio na tela inicial do celular, com nome, ícone e cores do
// seu jogo. O manifesto (/manifest.webmanifest) e as marcações da Apple no cabeçalho saem daqui.
export interface AppInfo {
  name: string;
  shortName: string;
  description: string;
  icon: string;
  themeColor: string;
  background: string;
}

const SITIO: AppInfo = {
  name: "Sítio Pé de Vento",
  shortName: "Sítio",
  description: "Are, plante e colha na sua fazenda.",
  icon: "sitio",
  // Verde-escuro das bordas do jogo: no iPhone a faixa do relógio e a de baixo somem no cenário.
  themeColor: "#133116",
  background: "#133116",
};

const FAZIONI: AppInfo = {
  name: "Fazioni: Mercado e Assadão",
  shortName: "Fazioni",
  description: "Cuide do mercado e do assadão.",
  icon: "fazioni",
  themeColor: "#f39a2b",
  background: "#ffd68c",
};

export function appFor(site: Site): AppInfo {
  return site === "fazioni" ? FAZIONI : SITIO;
}

export function manifestFor(site: Site) {
  const app = appFor(site);
  return {
    name: app.name,
    short_name: app.shortName,
    description: app.description,
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    // Na Tela de Início abre em tela cheia (no iPhone vira "standalone" com a barra por cima).
    display: "fullscreen",
    display_override: ["fullscreen", "standalone"],
    orientation: "any",
    theme_color: app.themeColor,
    background_color: app.background,
    icons: [
      { src: `/app/${app.icon}-192.png`, sizes: "192x192", type: "image/png" },
      { src: `/app/${app.icon}-512.png`, sizes: "512x512", type: "image/png" },
      {
        src: `/app/${app.icon}-512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

/** Marcações do cabeçalho que fazem o iPhone abrir o jogo em tela cheia, como um app. */
export function appHead(site: Site) {
  const app = appFor(site);
  return {
    meta: [
      { name: "theme-color", content: app.themeColor },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: app.shortName },
      { name: "application-name", content: app.shortName },
    ],
    links: [
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", sizes: "180x180", href: `/app/${app.icon}-180.png` },
    ],
  };
}
