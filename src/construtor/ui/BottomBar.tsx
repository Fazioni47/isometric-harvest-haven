import { BrickWall, Hand, PackagePlus, RotateCw, Trash2, Undo2 } from "lucide-react";
import type { ReactNode } from "react";

export type Modo = "selecionar" | "parede" | "colocar" | "apagar";

interface Props {
  modo: Modo;
  onModo: (m: Modo) => void;
  onGirar: () => void;
  onApagar: () => void;
  onDesfazer: () => void;
  podeGirar: boolean;
  podeDesfazer: boolean;
}

function Botao({
  ativo,
  desligado,
  onClick,
  icone,
  texto,
  perigo,
}: {
  ativo?: boolean;
  desligado?: boolean;
  onClick: () => void;
  icone: ReactNode;
  texto: string;
  perigo?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desligado}
      className={[
        "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-semibold transition sm:text-xs",
        ativo
          ? perigo
            ? "bg-red-500 text-white"
            : "bg-violet-600 text-white"
          : "bg-white/90 text-stone-700 hover:bg-white active:bg-stone-100",
        desligado ? "opacity-40" : "",
      ].join(" ")}
    >
      {icone}
      <span className="truncate">{texto}</span>
    </button>
  );
}

/** Barra de baixo: as seis ferramentas do construtor, grandes o bastante para o dedo. */
export function BottomBar({
  modo,
  onModo,
  onGirar,
  onApagar,
  onDesfazer,
  podeGirar,
  podeDesfazer,
}: Props) {
  const tam = "h-5 w-5";
  return (
    <nav className="flex gap-1.5 rounded-2xl bg-stone-900/70 p-1.5 shadow-lg backdrop-blur sm:gap-2 sm:p-2">
      <Botao
        ativo={modo === "selecionar"}
        onClick={() => onModo("selecionar")}
        icone={<Hand className={tam} />}
        texto="Selecionar"
      />
      <Botao
        ativo={modo === "parede"}
        onClick={() => onModo("parede")}
        icone={<BrickWall className={tam} />}
        texto="Parede"
      />
      <Botao
        ativo={modo === "colocar"}
        onClick={() => onModo("colocar")}
        icone={<PackagePlus className={tam} />}
        texto="Colocar"
      />
      <Botao
        desligado={!podeGirar}
        onClick={onGirar}
        icone={<RotateCw className={tam} />}
        texto="Girar"
      />
      <Botao
        ativo={modo === "apagar"}
        perigo
        onClick={onApagar}
        icone={<Trash2 className={tam} />}
        texto="Apagar"
      />
      <Botao
        desligado={!podeDesfazer}
        onClick={onDesfazer}
        icone={<Undo2 className={tam} />}
        texto="Desfazer"
      />
    </nav>
  );
}
