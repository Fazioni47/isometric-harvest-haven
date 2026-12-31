import { useEffect, useMemo, useState } from "react";
import { ASSETS } from "@/config/assetsConfig";
import { CROPS, HELPS_MAX, HELP_COINS, HELP_XP, STRUCTURES, formatTime } from "@/game/data";
import {
  canHelp,
  friendHelpKey,
  helpNextIn,
  helpsNow,
  type FarmObject,
  type GameState,
} from "@/game/logic";
import { parseSave } from "@/game/storage";
import { fazendaDoAmigo, type Amigo } from "@/lib/amigos";
import { IsoMap, type TileClick } from "./IsoMap";

interface Props {
  amigo: Amigo;
  /** O meu jogo: as ajudas que ainda tenho e onde já ajudei. */
  state: GameState;
  now: number;
  onHelp: (obj: FarmObject, x: number, y: number) => void;
  onChat: () => void;
}

const RELOAD_MS = 60_000;

/**
 * Fazenda de um amigo de verdade, lida do save dele na conta. Só para ver e ajudar como no Zé:
 * a ajuda rende para quem ajuda e não muda nada na fazenda do amigo.
 */
export function FriendFarmView({ amigo, state, now, onHelp, onChat }: Props) {
  const [farm, setFarm] = useState<GameState | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let vivo = true;
    const carrega = () =>
      fazendaDoAmigo(amigo.id).then(
        (texto) => {
          if (!vivo) return;
          const s = texto ? parseSave(texto) : null;
          setFarm(s);
          setErro(s ? "" : `${amigo.nome} ainda não salvou a fazenda na conta.`);
        },
        (e: Error) => vivo && setErro(e.message),
      );
    void carrega();
    const t = window.setInterval(carrega, RELOAD_MS);
    return () => {
      vivo = false;
      window.clearInterval(t);
    };
  }, [amigo.id, amigo.nome]);

  const helped = state.neighbor.helpedIds;
  const ajudou = (obj: FarmObject) => helped.includes(friendHelpKey(amigo.id, obj.id));
  const { helps } = helpsNow(state, now);
  const next = helpNextIn(state, now);

  const marks = useMemo(() => {
    const url = ASSETS.i_vizinho.imageUrl;
    const out: Record<string, string | null> = {};
    for (const o of farm?.objects ?? [])
      out[o.id] = canHelp(o) && !helped.includes(friendHelpKey(amigo.id, o.id)) ? url : null;
    return out;
  }, [farm, helped, amigo.id]);

  const click = ({ obj, clientX, clientY }: TileClick) => {
    if (obj) onHelp(obj, clientX, clientY);
  };
  const canSweep = (obj: FarmObject) => canHelp(obj) && !ajudou(obj) && helps > 0;

  const bubble = (obj: FarmObject) => {
    const name =
      obj.kind === "plot"
        ? obj.crop
          ? CROPS[obj.crop].name
          : "Canteiro"
        : (STRUCTURES[obj.kind]?.name ?? "");
    let sub = "Só para olhar.";
    if (canHelp(obj)) {
      const verb = obj.kind === "plot" ? "regar" : "alimentar";
      sub = ajudou(obj)
        ? "Você já ajudou aqui nesta rodada."
        : `Toque para ${verb}: +${HELP_COINS} moedas e +${HELP_XP} XP`;
    }
    return (
      <div className="animate-pop min-w-40 max-w-56 rounded-2xl border-2 border-wood-dark bg-card px-3 py-2 text-center shadow-lg">
        <div className="font-display text-base font-extrabold leading-tight">
          {name} de {amigo.nome}
        </div>
        <div className="text-xs font-bold text-muted-foreground">{sub}</div>
      </div>
    );
  };

  return (
    <>
      {farm && (
        <IsoMap
          engine="dom"
          state={farm}
          now={now}
          ghost={null}
          selectedId={null}
          pinnedId={null}
          pickSprites
          onTileClick={click}
          canSweep={canSweep}
          onSweep={click}
          renderBubble={bubble}
          // Sem os visuais pagos: o save do amigo não prova o que ele comprou.
          marks={marks}
        />
      )}
      <aside
        aria-label={`Fazenda de ${amigo.nome}`}
        className="pointer-events-none absolute left-2 top-[calc(124px+env(safe-area-inset-top))] z-20 w-56 sm:left-3 sm:top-[calc(100px+env(safe-area-inset-top))] sm:w-64"
      >
        <div className="glossy pointer-events-auto rounded-2xl border-2 border-wood-dark bg-card p-2 shadow-lg">
          <div className="font-display text-sm font-extrabold leading-tight sm:text-base">
            Fazenda de {amigo.nome}
          </div>
          {erro ? (
            <p className="text-[11px] font-bold leading-tight text-muted-foreground sm:text-xs">
              {erro}
            </p>
          ) : (
            <p className="text-[11px] font-bold leading-tight text-muted-foreground sm:text-xs">
              {farm ? "Regue as plantas e alimente os bichos do seu amigo." : "Abrindo a fazenda…"}
            </p>
          )}
          <div className="mt-1 flex items-center gap-1 text-xs font-extrabold">
            <span>
              Ajudas {helps}/{HELPS_MAX}
            </span>
            {next > 0 && (
              <span className="font-bold text-muted-foreground">· +1 em {formatTime(next)}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onChat}
            className="glossy mt-1.5 w-full rounded-lg border-2 border-ink/40 bg-primary px-2 py-1 font-display text-xs font-extrabold text-primary-foreground"
          >
            💬 Conversar com {amigo.nome}
          </button>
        </div>
      </aside>
    </>
  );
}
