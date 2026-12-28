// Junta o build do CrazyGames num único index.html: JS, CSS e artes embutidos.
// O portal só aceita arquivos soltos, e pelo celular é mais fácil enviar um só.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const dir = "dist-crazygames-single";
let html = readFileSync(join(dir, "index.html"), "utf8");

const art: Record<string, string> = {};
const walk = (d: string) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(webp|png|jpg|jpeg|svg)$/.test(f)) {
      const type = f.endsWith(".svg")
        ? "image/svg+xml"
        : f.endsWith(".png")
          ? "image/png"
          : f.endsWith(".webp")
            ? "image/webp"
            : "image/jpeg";
      art[`/${relative("public", p).split("\\").join("/")}`] =
        `data:${type};base64,${readFileSync(p).toString("base64")}`;
    }
  }
};
walk("public/sitio-arte");
// Desenhos antigos guardados no Lovable (/__l5e/...): cópias em crazygames/sprites.
for (const f of readdirSync("src/assets/sprites")) {
  const { url } = JSON.parse(readFileSync(join("src/assets/sprites", f), "utf8")) as {
    url: string;
  };
  const local = join("crazygames/sprites", `${f.replace(".asset.json", "")}.png`);
  if (url.startsWith("/__l5e/") && existsSync(local))
    art[url] = `data:image/png;base64,${readFileSync(local).toString("base64")}`;
}

const safe = (code: string) => code.replace(/<\/script/gi, "<\\/script");
html = html.replace(/<link rel="modulepreload"[^>]*>\s*/g, "");
html = html.replace(
  /<link rel="stylesheet" crossorigin href="\.\/assets\/([^"]+)">/g,
  (_, f) => `<style>${readFileSync(join(dir, "assets", f), "utf8")}</style>`,
);
let main = "";
html = html.replace(
  /<script type="module" crossorigin src="\.\/assets\/([^"]+)"><\/script>/g,
  (_, f) => {
    main = `<script type="module">${safe(readFileSync(join(dir, "assets", f), "utf8"))}</script>`;
    return "";
  },
);
if (!main) throw new Error("Não achei o script do jogo no index.html.");
const boot =
  `<script>window.__ARTE=${JSON.stringify(art)};</script>\n` +
  `<script>${safe(readFileSync("scripts/single-art.js", "utf8"))}</script>\n`;
html = html.replace("</body>", () => `${boot}${main}\n</body>`);
writeFileSync("sitio-crazygames-index.html", html);
const mb = Buffer.byteLength(html) / 1024 / 1024;
console.log(
  `Pronto: sitio-crazygames-index.html (${mb.toFixed(1)} MB, ${Object.keys(art).length} artes)`,
);
