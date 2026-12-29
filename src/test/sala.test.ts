import { describe, expect, it } from "vitest";
import {
  clone,
  CORES,
  diff,
  nameFromEmail,
  newCode,
  normalizeCode,
  patch,
  pickColor,
} from "@/lib/sala";

describe("código da sala", () => {
  it("gera 4 letras que não se confundem", () => {
    let i = 0;
    const seq = [0, 0.99, 0.5, 0.25];
    const c = newCode(() => seq[i++] ?? 0);
    expect(c).toHaveLength(4);
    expect(c).not.toMatch(/[IO01]/);
    expect(normalizeCode(c)).toBe(c);
  });
  it("aceita o código digitado de vários jeitos e o link inteiro", () => {
    expect(normalizeCode(" ab-cd ")).toBe("ABCD");
    expect(normalizeCode("https://jogo.fazioni.app/fazioni?sala=XY23")).toBe("XY23");
    expect(normalizeCode("ABC")).toBeNull();
    expect(normalizeCode("AB0D")).toBeNull();
    expect(normalizeCode("")).toBeNull();
  });
});

describe("jogadores", () => {
  it("dá uma cor livre a cada um", () => {
    expect(pickColor([])).toBe(CORES[0] as string);
    expect(pickColor([CORES[0] as string, CORES[2] as string])).toBe(CORES[1]);
  });
  it("tira o nome do e-mail", () => {
    expect(nameFromEmail("guilherme.fazioni@x.com")).toBe("Guilherme");
    expect(nameFromEmail("ana_92@x")).toBe("Ana");
    expect(nameFromEmail(null)).toBe("");
  });
});

describe("diff e patch", () => {
  it("leva um estado ao outro só com o que mudou", () => {
    const a = {
      money: 10,
      st: { grill: [{ t: 1 }, { t: 2 }] },
      stock: { frango: 3, coxa: 1 },
      lst: [1, 2],
    };
    const b = clone(a) as typeof a & { novo?: number };
    b.money = 12;
    (b.st.grill[1] as { t: number }).t = 5;
    delete (b.stock as Record<string, number>)["coxa"];
    b.lst.push(3);
    b.novo = 7;
    const ops = diff(a, b);
    expect(ops).toHaveLength(5);
    const c = patch(clone(a), ops);
    expect(c).toEqual(b);
  });
  it("não manda nada quando é igual e respeita o que é pulado", () => {
    const a = { sound: true, money: 1 };
    expect(diff(a, clone(a))).toEqual([]);
    const ops = diff(a, { sound: false, money: 2 }, [], [], (p) => p[0] === "sound");
    expect(ops).toEqual([{ p: ["money"], v: 2 }]);
  });
  it("troca a raiz inteira e cria o caminho que falta", () => {
    expect(patch({ a: 1 }, [{ p: [], v: { b: 2 } }])).toEqual({ b: 2 });
    expect(patch({}, [{ p: ["x", "y"], v: 1 }])).toEqual({ x: { y: 1 } });
    expect(patch({}, [{ p: ["x", "y"], x: 1 }])).toEqual({});
  });
});

describe("ponte dentro do jogo", () => {
  it("entra no bloco do jogo antes da partida", async () => {
    const { insertBridge } = await import("@/lib/fazioni");
    const html = "<script>\n{\nlet S;\nwindow.claude?.hot?.ready?a():start();\n}\n</script>";
    const out = insertBridge(html, "/*ponte*/");
    expect(out.indexOf("/*ponte*/")).toBeLessThan(out.indexOf("window.claude?.hot?.ready?"));
    expect(out.indexOf("/*ponte*/")).toBeGreaterThan(out.indexOf("let S;"));
    expect(insertBridge("<script>{x}</script>", "P")).toBe("<script>{xP\n}</script>");
  });
});
