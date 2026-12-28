// Depois do build do CrazyGames: copia as artes do jogo para dentro da pasta e gera o zip
// que se envia no portal (index.html na raiz do zip).
import { cpSync, existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const out = "dist-crazygames";
cpSync("public/sitio-arte", join(out, "sitio-arte"), { recursive: true });

let files = 0;
let bytes = 0;
const walk = (d: string) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else {
      files += 1;
      bytes += st.size;
    }
  }
};
walk(out);
console.log(`dist-crazygames: ${files} arquivos, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
if (files > 1500) throw new Error("O CrazyGames aceita no máximo 1500 arquivos.");
if (bytes > 250 * 1024 * 1024) throw new Error("O CrazyGames aceita no máximo 250 MB.");

const zip = "sitio-crazygames.zip";
if (existsSync(zip)) rmSync(zip);
execFileSync("zip", ["-qr", join("..", zip), "."], { cwd: out });
console.log(`Pronto: ${zip}`);
