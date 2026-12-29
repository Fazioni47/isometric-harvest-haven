import { CATALOGO } from "../catalog";

interface Props {
  escolhido: string;
  onEscolher: (id: string) => void;
}

/** Itens do catálogo, com a cor e o tamanho em células. */
export function CatalogPanel({ escolhido, onEscolher }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto rounded-2xl bg-white/90 p-2 shadow-lg backdrop-blur">
      {CATALOGO.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onEscolher(item.id)}
          className={[
            "flex shrink-0 items-center gap-2 rounded-xl border-2 px-3 py-2 text-left text-sm",
            escolhido === item.id
              ? "border-violet-600 bg-violet-50"
              : "border-transparent bg-stone-100",
          ].join(" ")}
        >
          <span className="h-8 w-8 rounded-md" style={{ background: item.cor }} />
          <span>
            <b className="block leading-tight text-stone-800">{item.nome}</b>
            <small className="text-stone-500">
              {item.largura} x {item.profundidade} células
              {item.exigeParede ? " · encosta na parede" : ""}
            </small>
          </span>
        </button>
      ))}
    </div>
  );
}
