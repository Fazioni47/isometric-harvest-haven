// Desenha o bonequinho provisório do Guilherme (Fazenda do Fazioni) em SVG.
// Uso: node scripts/sitio-boneco.mjs /tmp/boneco  (depois converter cada SVG para WebP).
import { writeFileSync, mkdirSync } from "node:fs";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const INK = "#3b2610";
const SKIN = "#f2c08e", SKIN_D = "#d99a62";
const GREEN = "#2f9a3c", GREEN_D = "#1f6e2a", GREEN_L = "#59c25e";
const ORANGE = "#f39221", ORANGE_D = "#c96a0c";
const JEANS = "#3f6fb8", JEANS_D = "#2c5291";
const BOOT = "#7a4a22", BOOT_D = "#55311a";
const HAIR = "#4a2c16";
const sw = 3;

function leg(x, swing, front) {
  // perna de x (quadril) até o pé, com balanço
  const fx = x + swing;
  const c = front ? JEANS : JEANS_D;
  return `
  <path d="M${x - 9} 122 L${x + 9} 122 L${fx + 8} 176 L${fx - 8} 176 Z" fill="${c}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
  <path d="M${fx - 10} 172 h20 q6 0 6 7 v6 h-29 v-6 q0 -7 3 -7 z" fill="${front ? BOOT : BOOT_D}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}
function arm(side, swing, front) {
  // braço grosso com contorno: ombro, cotovelo e mão; swing leva a mão para frente/trás
  const sx = 60 + side * 22, sy = 78;
  const ex = 60 + side * 29 + swing * 0.5, ey = 100;
  const hx = 60 + side * 28 + swing, hy = 118;
  const d = `M${sx} ${sy} Q${ex + side * 2} ${ey - 6} ${ex} ${ey} T${hx} ${hy - 4}`;
  const c = front ? GREEN : GREEN_D;
  return `
  <path d="${d}" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${hx}" cy="${hy}" r="7.5" fill="${front ? SKIN : SKIN_D}" stroke="${INK}" stroke-width="${sw}"/>`;
}
function body() {
  return `
  <path d="M33 80 Q35 70 48 68 L72 68 Q85 70 87 80 L84 126 Q60 132 36 126 Z" fill="${GREEN}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
  <path d="M38 80 Q40 74 49 72 L55 72 L52 124 Q44 123 37 121 Z" fill="${GREEN_L}" opacity="0.45"/>
  <path d="M49 68 L60 80 L71 68 Z" fill="${ORANGE}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M60 80 v14" stroke="${INK}" stroke-width="2"/>
  <circle cx="60" cy="86" r="1.8" fill="${INK}"/>
  <circle cx="60" cy="92" r="1.8" fill="${INK}"/>
  <rect x="36" y="116" width="48" height="8" rx="2" fill="${BOOT}" stroke="${INK}" stroke-width="2.5"/>
  <rect x="55" y="115" width="10" height="10" rx="2" fill="#f6d36b" stroke="${INK}" stroke-width="2"/>
  <path d="M68 84 h10 v10 h-10 z" fill="${GREEN_D}" stroke="${INK}" stroke-width="2"/>
  <text x="73" y="93" font-family="Arial Black, Arial, sans-serif" font-size="9" font-weight="900" fill="${ORANGE}" text-anchor="middle">F</text>`;
}
function head(blink) {
  const eyes = blink
    ? `<path d="M50 50 q3 2 6 0 M64 50 q3 2 6 0" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="53" cy="49" rx="3.2" ry="4.2" fill="${INK}"/><ellipse cx="67" cy="49" rx="3.2" ry="4.2" fill="${INK}"/>
       <circle cx="54.2" cy="47.6" r="1.2" fill="#fff"/><circle cx="68.2" cy="47.6" r="1.2" fill="#fff"/>`;
  return `
  <rect x="53" y="60" width="14" height="10" fill="${SKIN_D}" stroke="${INK}" stroke-width="2.5"/>
  <ellipse cx="38" cy="50" rx="5" ry="7" fill="${SKIN}" stroke="${INK}" stroke-width="${sw}"/>
  <ellipse cx="82" cy="50" rx="5" ry="7" fill="${SKIN}" stroke="${INK}" stroke-width="${sw}"/>
  <path d="M38 44 Q38 66 60 67 Q82 66 82 44 Q82 26 60 26 Q38 26 38 44 Z" fill="${SKIN}" stroke="${INK}" stroke-width="${sw}"/>
  <path d="M40 40 Q42 32 50 33 L46 42 Z M80 40 Q78 32 70 33 L74 42 Z" fill="${HAIR}"/>
  ${eyes}
  <path d="M49 42 q4 -3 8 -1 M63 41 q4 -2 8 1" stroke="${HAIR}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="54" rx="3.4" ry="2.6" fill="${SKIN_D}"/>
  <ellipse cx="47" cy="57" rx="4.5" ry="2.6" fill="#f08a7a" opacity="0.55"/>
  <ellipse cx="73" cy="57" rx="4.5" ry="2.6" fill="#f08a7a" opacity="0.55"/>
  <path d="M52 58 Q60 66 68 58 Q60 61 52 58 Z" fill="#8c2f1f" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <!-- boné verde com aba laranja -->
  <path d="M36 40 Q36 16 60 15 Q84 16 84 40 Q60 34 36 40 Z" fill="${GREEN}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
  <path d="M44 22 Q52 17 60 17 L58 34 Q48 35 40 38 Q40 28 44 22 Z" fill="${GREEN_L}" opacity="0.5"/>
  <path d="M36 40 Q60 33 84 40 Q100 41 104 46 Q86 48 60 43 Q46 43 36 44 Z" fill="${ORANGE}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>
  <circle cx="60" cy="16" r="3" fill="${ORANGE}" stroke="${INK}" stroke-width="2"/>
  <circle cx="60" cy="28" r="7.5" fill="#fff" stroke="${INK}" stroke-width="2"/>
  <text x="60" y="32.5" font-family="Arial Black, Arial, sans-serif" font-size="12" font-weight="900" fill="${GREEN_D}" text-anchor="middle">F</text>`;
}
function figure(step) {
  // step: 0 parado, 1 passo A, -1 passo B
  const s = step * 9;
  const back = step >= 0 ? leg(52, -s, false) + leg(68, s, true) : leg(68, s, false) + leg(52, -s, true);
  return `
  <ellipse cx="60" cy="188" rx="30" ry="7" fill="#000" opacity="0.22"/>
  <g transform="translate(0 ${step === 0 ? 0 : -2})">
  ${arm(-1, s * 0.9, step <= 0)}
  ${back}
  ${body()}
  ${arm(1, -s * 0.9, step >= 0)}
  ${head(false)}
  </g>`;
}
const svg = (inner, vb = "0 0 120 196", w = 240, h = 392) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${inner}</svg>\n`;
writeFileSync(`${out}/boneco_a.svg`, svg(figure(1)));
writeFileSync(`${out}/boneco_b.svg`, svg(figure(-1)));
writeFileSync(`${out}/boneco.svg`, svg(figure(0)));
// Retrato para a barra de amigos: cabeça e ombros.
writeFileSync(`${out}/rosto.svg`, svg(`<g>${body()}${head(false)}</g>`, "14 4 100 100", 252, 252));
