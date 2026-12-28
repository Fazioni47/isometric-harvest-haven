// Build separado do Sítio para o CrazyGames: uma página só (index.html) com caminhos relativos,
// sem o servidor do site, sem login e sem Pix. Não mexe no build do Lovable (vite.config.ts).
//   bun run build:crazygames  ->  dist-crazygames/ e sitio-crazygames.zip
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const src = fileURLToPath(new URL("./src", import.meta.url));

/** As artes moram em /sitio-arte/ no site; no portal o jogo roda dentro de uma pasta. */
function relativeArt(): Plugin {
  return {
    name: "sitio-arte-relativa",
    enforce: "pre",
    transform(code, id) {
      if (!id.startsWith(src) || !/\.(tsx?|css)$/.test(id)) return null;
      if (!code.includes("/sitio-arte/")) return null;
      return code.replace(/(["'`(])\/sitio-arte\//g, "$1./sitio-arte/");
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL("./crazygames", import.meta.url)),
  base: "./",
  publicDir: false,
  plugins: [relativeArt(), react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@/lib/cloud", replacement: `${src}/crazygames/stubs/cloud.ts` },
      {
        find: "@/lib/specials.functions",
        replacement: `${src}/crazygames/stubs/specials.functions.ts`,
      },
      { find: /^@\//, replacement: `${src}/` },
    ],
  },
  build: {
    outDir: fileURLToPath(new URL("./dist-crazygames", import.meta.url)),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
