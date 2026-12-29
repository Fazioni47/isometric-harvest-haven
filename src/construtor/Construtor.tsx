import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { itemDoCatalogo, CATALOGO } from "./catalog";
import { indice } from "./grid";
import { desfazer, iniciar, podeDesfazer, registrar, type Historico } from "./history";
import { rotacaoQueEncosta, tamanhoGirado, verificarLugar } from "./placement";
import { detectarComodos, NOME_ZONA } from "./rooms";
import {
  adicionarParedes,
  apagarObjeto,
  apagarParede,
  cenaExemplo,
  cenaVazia,
  colocar,
  girar,
  mover,
  type Resultado,
} from "./state";
import { arestaH, arestasDoTraco, arestaV, fimDoTraco } from "./walls";
import { Scene, type Fantasma, type Toque } from "./scene/Scene";
import { BottomBar, type Modo } from "./ui/BottomBar";
import { CatalogPanel } from "./ui/CatalogPanel";
import type { Cena, Rotacao } from "./types";

const CHAVE = "construtor-mercado-v1";
const DICA: Record<Modo, string> = {
  selecionar: "Toque num móvel para escolher. Com ele escolhido, arraste para mover.",
  parede:
    "Arraste pelas linhas da grade para levantar uma parede. A câmera gira com dois dedos ou o botão direito.",
  colocar:
    "Escolha um item e toque no chão. No celular, toque de novo no mesmo lugar para confirmar.",
  apagar: "Toque num móvel ou numa parede para apagar.",
};

function carregar(): Cena {
  try {
    const s = localStorage.getItem(CHAVE);
    if (s) {
      const c = JSON.parse(s) as Cena;
      if (c?.grade?.celulas?.length === c.grade.largura * c.grade.altura) return c;
    }
  } catch {
    /* sem salvamento: começa pelo exemplo */
  }
  return cenaExemplo();
}

interface Arraste {
  id: string;
  dx: number;
  dy: number;
  x: number;
  y: number;
}

export default function Construtor() {
  const [hist, setHist] = useState<Historico<Cena>>(() => iniciar(carregar()));
  const cena = hist.atual;
  const [modo, setModo] = useState<Modo>("selecionar");
  const [itemId, setItemId] = useState(CATALOGO[0]!.id);
  const [rot, setRot] = useState<Rotacao>(0);
  const [mira, setMira] = useState<{ x: number; y: number } | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [arraste, setArraste] = useState<Arraste | null>(null);
  const [traco, setTraco] = useState<{ a: [number, number]; b: [number, number] } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [baixas, setBaixas] = useState(false);
  const [voltas, setVoltas] = useState(0);
  const controles = useRef<{ enabled: boolean } | null>(null);
  const inicio = useRef<Toque | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(cena));
    } catch {
      /* armazenamento cheio ou bloqueado: segue sem salvar */
    }
  }, [cena]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2600);
    return () => clearTimeout(t);
  }, [aviso]);

  const aplicar = useCallback((res: Resultado) => {
    if (res.ok) {
      setHist((h) => registrar(h, res.cena));
      return true;
    }
    setAviso(res.erro);
    return false;
  }, []);

  const item = itemDoCatalogo(itemId);
  const rotEfetiva = mira ? rotacaoQueEncosta(cena, item, mira.x, mira.y, rot) : rot;

  const fantasma: Fantasma | null = useMemo(() => {
    if (modo === "colocar" && mira)
      return {
        itemId,
        x: mira.x,
        y: mira.y,
        rot: rotEfetiva,
        ok: verificarLugar(cena, item, mira.x, mira.y, rotEfetiva).ok,
      };
    if (arraste) {
      const o = cena.objetos.find((q) => q.id === arraste.id);
      if (!o) return null;
      const ok = verificarLugar(
        cena,
        itemDoCatalogo(o.itemId),
        arraste.x,
        arraste.y,
        o.rot,
        o.id,
      ).ok;
      return { itemId: o.itemId, x: arraste.x, y: arraste.y, rot: o.rot, ok };
    }
    return null;
  }, [modo, mira, itemId, rotEfetiva, cena, item, arraste]);

  const cantoDoItem = (x: number, z: number) => {
    const [w, d] = tamanhoGirado(item, rot);
    return { x: Math.round(x - w / 2), y: Math.round(z - d / 2) };
  };

  const trocarModo = (m: Modo) => {
    setModo(m);
    setMira(null);
    setTraco(null);
    setArraste(null);
    if (m !== "selecionar") setSelecionado(null);
  };

  const onGirar = () => {
    if (selecionado) aplicar(girar(cena, selecionado));
    else if (modo === "colocar") setRot((r) => ((r + 1) % 4) as Rotacao);
  };
  const onApagar = () => {
    if (selecionado) {
      if (aplicar(apagarObjeto(cena, selecionado))) setSelecionado(null);
    } else trocarModo(modo === "apagar" ? "selecionar" : "apagar");
  };
  const onDesfazer = () => {
    setHist((h) => desfazer(h));
    setSelecionado(null);
    setArraste(null);
  };

  /** Parede mais perto de um ponto do chão, se o toque caiu perto de uma linha da grade. */
  const paredePerto = (x: number, z: number) => {
    const dz = Math.abs(z - Math.round(z)),
      dx = Math.abs(x - Math.round(x));
    const h = arestaH(Math.floor(x), Math.round(z)),
      v = arestaV(Math.round(x), Math.floor(z));
    const cand = [
      [dz, h],
      [dx, v],
    ].filter(([d, id]) => (d as number) < 0.3 && cena.paredes.includes(id as string)) as [
      number,
      string,
    ][];
    cand.sort((a, b) => a[0] - b[0]);
    return cand[0]?.[1] ?? null;
  };

  const objetoNoPonto = (x: number, z: number) => {
    const cx = Math.floor(x),
      cy = Math.floor(z);
    if (cx < 0 || cy < 0 || cx >= cena.grade.largura || cy >= cena.grade.altura) return null;
    return cena.grade.celulas[indice(cena.grade, cx, cy)]!.ocupadaPorId;
  };

  const onToque = (t: Toque) => {
    const libera = () => {
      if (controles.current) controles.current.enabled = true;
    };
    const prende = () => {
      if (controles.current) controles.current.enabled = false;
    };
    if (t.tipo === "down") {
      inicio.current = t;
      if (modo === "parede") {
        const a: [number, number] = [Math.round(t.x), Math.round(t.z)];
        setTraco({ a, b: a });
        prende();
      } else if (modo === "selecionar") {
        const id = t.objId ?? objetoNoPonto(t.x, t.z);
        if (id && id === selecionado) {
          const o = cena.objetos.find((q) => q.id === id)!;
          setArraste({ id, dx: Math.floor(t.x) - o.x, dy: Math.floor(t.z) - o.y, x: o.x, y: o.y });
          prende();
        }
      }
      return;
    }
    if (t.tipo === "move") {
      if (modo === "parede" && traco)
        setTraco({ a: traco.a, b: fimDoTraco(traco.a, [Math.round(t.x), Math.round(t.z)]) });
      else if (arraste)
        setArraste({
          ...arraste,
          x: Math.floor(t.x) - arraste.dx,
          y: Math.floor(t.z) - arraste.dy,
        });
      else if (modo === "colocar" && t.pointerType === "mouse") setMira(cantoDoItem(t.x, t.z));
      return;
    }
    // up
    const ini = inicio.current;
    inicio.current = null;
    libera();
    const toqueCurto = ini
      ? Math.hypot(t.clientX - ini.clientX, t.clientY - ini.clientY) < 8
      : true;
    if (modo === "parede") {
      if (traco) {
        const arestas = arestasDoTraco(traco.a, traco.b);
        if (arestas.length) aplicar(adicionarParedes(cena, arestas));
      }
      setTraco(null);
      return;
    }
    if (arraste) {
      const o = cena.objetos.find((q) => q.id === arraste.id);
      if (o && (o.x !== arraste.x || o.y !== arraste.y))
        aplicar(mover(cena, arraste.id, arraste.x, arraste.y));
      setArraste(null);
      return;
    }
    if (!toqueCurto) return; // foi para girar a câmera
    if (modo === "selecionar") {
      setSelecionado(t.objId ?? objetoNoPonto(t.x, t.z));
    } else if (modo === "colocar") {
      const alvo = cantoDoItem(t.x, t.z);
      const confirmar =
        t.pointerType === "mouse" || (mira && mira.x === alvo.x && mira.y === alvo.y);
      setMira(alvo);
      if (confirmar)
        aplicar(
          colocar(cena, itemId, alvo.x, alvo.y, rotacaoQueEncosta(cena, item, alvo.x, alvo.y, rot)),
        );
    } else if (modo === "apagar") {
      const id = t.objId ?? objetoNoPonto(t.x, t.z);
      if (id) aplicar(apagarObjeto(cena, id));
      else {
        const p = paredePerto(t.x, t.z);
        if (p) aplicar(apagarParede(cena, p));
      }
    }
  };

  // teclado no computador: R gira, Delete apaga, Ctrl+Z desfaz, Esc solta
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "r" || e.key === "R") onGirar();
      else if (e.key === "Delete" || e.key === "Backspace") {
        if (selecionado) onApagar();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        onDesfazer();
      } else if (e.key === "Escape") {
        setSelecionado(null);
        setMira(null);
      }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  });

  const comodos = useMemo(
    () => detectarComodos(cena.grade, cena.paredes).filter((c) => c.fechado),
    [cena],
  );
  const selObj = cena.objetos.find((o) => o.id === selecionado);
  const zonaSel = selObj ? cena.grade.celulas[indice(cena.grade, selObj.x, selObj.y)]!.zona : null;

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-sky-200 font-sans">
      <Scene
        cena={cena}
        selecionado={selecionado}
        fantasma={fantasma}
        traco={traco}
        paredesBaixas={baixas}
        modoApagar={modo === "apagar"}
        travarRotacao={modo === "parede" || (modo === "selecionar" && !!selecionado)}
        voltas={voltas}
        onToque={onToque}
        controlesRef={controles}
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto max-w-[70%] rounded-2xl bg-white/90 px-3 py-2 shadow">
          <b className="block text-sm text-stone-800">Construtor do mercado · protótipo</b>
          <span className="text-xs text-stone-600">{DICA[modo]}</span>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-stone-600">
            {comodos.length === 0 && (
              <span>Feche paredes em volta de uma área para criar um cômodo.</span>
            )}
            {comodos.map((c) => (
              <span key={c.id}>
                <span
                  className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle"
                  style={{ background: c.zona === "salao" ? "#e0d2b6" : "#bcd9ec" }}
                />
                {NOME_ZONA[c.zona]}: {c.celulas.length} m²
              </span>
            ))}
          </div>
        </div>
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              aria-label="Girar a câmera para a esquerda"
              className="flex-1 rounded-xl bg-white/90 px-3 py-1.5 text-sm font-semibold shadow"
              onClick={() => setVoltas((v) => v - 1)}
            >
              ⟲
            </button>
            <button
              type="button"
              aria-label="Girar a câmera para a direita"
              className="flex-1 rounded-xl bg-white/90 px-3 py-1.5 text-sm font-semibold shadow"
              onClick={() => setVoltas((v) => v + 1)}
            >
              ⟳
            </button>
          </div>
          <button
            type="button"
            className="rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold shadow"
            onClick={() => setBaixas((b) => !b)}
          >
            {baixas ? "Paredes altas" : "Paredes baixas"}
          </button>
          <button
            type="button"
            className="rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold shadow"
            onClick={() => aplicar({ ok: true, cena: cenaVazia() })}
          >
            Terreno vazio
          </button>
          <button
            type="button"
            className="rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold shadow"
            onClick={() => aplicar({ ok: true, cena: cenaExemplo() })}
          >
            Exemplo
          </button>
        </div>
      </header>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:mx-auto sm:max-w-2xl">
        {aviso && (
          <div className="self-center rounded-xl bg-stone-900/85 px-3 py-1.5 text-sm text-white">
            {aviso}
          </div>
        )}
        {selObj && (
          <div className="self-center rounded-xl bg-white/90 px-3 py-1.5 text-xs text-stone-700 shadow">
            <b>{itemDoCatalogo(selObj.itemId).nome}</b> · {zonaSel ? NOME_ZONA[zonaSel] : ""} ·
            arraste para mover
          </div>
        )}
        {modo === "colocar" && (
          <>
            <CatalogPanel
              escolhido={itemId}
              onEscolher={(id) => {
                setItemId(id);
                setMira(null);
              }}
            />
            {mira && fantasma && (
              <button
                type="button"
                className={`self-center rounded-xl px-4 py-2 text-sm font-bold text-white shadow ${fantasma.ok ? "bg-green-600" : "bg-red-500"}`}
                onClick={() => aplicar(colocar(cena, itemId, mira.x, mira.y, rotEfetiva))}
              >
                {fantasma.ok ? "Colocar aqui" : "Lugar bloqueado"}
              </button>
            )}
          </>
        )}
        <BottomBar
          modo={modo}
          onModo={trocarModo}
          onGirar={onGirar}
          onApagar={onApagar}
          onDesfazer={onDesfazer}
          podeGirar={!!selecionado || modo === "colocar"}
          podeDesfazer={podeDesfazer(hist)}
        />
      </div>
    </div>
  );
}
