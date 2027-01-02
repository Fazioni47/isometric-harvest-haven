import { useEffect, useRef } from "react";
import { sfx } from "@/game/audio";
import type { AssetKey } from "@/config/assetsConfig";
import { CROPS, STRUCTURES, titleForLevel } from "@/game/data";
import { ShopArt } from "./ShopArt";
import { CashIcon } from "./icons";
import { GuideParty } from "./FazioniGuide";

const COLORS = ["var(--gold)", "var(--barn)", "var(--cash)", "var(--xp)", "var(--tool-move)"];

export function LevelUpBanner({ level, onClose }: { level: number; onClose: () => void }) {
  // Fecha sozinho em 7 s, a não ser que a pessoa toque no quadro (para rolar as novidades).
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    sfx.levelUp();
    timer.current = window.setTimeout(onClose, 7000);
    return () => window.clearTimeout(timer.current);
  }, [onClose]);

  const unlocked: { name: string; asset: AssetKey; tiles: number }[] = [
    ...Object.values(CROPS)
      .filter((c) => c.level === level)
      .map((c) => ({ name: c.name, asset: `${c.id}_4` as AssetKey, tiles: 1 })),
    ...Object.values(STRUCTURES)
      .filter((s) => s.level === level && !s.hidden)
      .map((s) => ({ name: s.name, asset: s.asset, tiles: s.w })),
  ];
  const title = titleForLevel(level);
  const newTitle = title !== titleForLevel(level - 1);

  return (
    // Cabe na área segura do iPhone: em cima sobra lugar para a fita e o Fazioni pulando, e as
    // novidades rolam por dentro do quadro (no nível 2 são 14 itens) (01/01/2027).
    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-[calc(env(safe-area-inset-top)+4.5rem)]">
      <div className="sunburst" aria-hidden="true" />
      <div aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className="confetti"
            style={{
              left: `${(i * 37) % 100}%`,
              background: COLORS[i % COLORS.length],
              animationDelay: `${(i % 9) * 0.13}s`,
            }}
          />
        ))}
      </div>
      <div
        onClick={onClose}
        onPointerDown={() => window.clearTimeout(timer.current)}
        className="animate-banner pointer-events-auto relative flex max-h-full w-full max-w-sm cursor-pointer flex-col rounded-3xl border-4 border-wood-dark bg-card px-5 pb-4 pt-12 text-center shadow-2xl"
      >
        <GuideParty className="absolute -left-4 -top-16 h-28 sm:-left-14 sm:-top-20 sm:h-36" />
        <span className="ribbon glossy font-display text-2xl font-extrabold">
          <span className="text-outline">Nível {level}!</span>
        </span>
        {newTitle && (
          <div className="font-display text-lg font-extrabold leading-tight">
            Agora você é {title}
          </div>
        )}
        <div className="mt-1 flex items-center justify-center gap-1.5 text-sm font-extrabold">
          +1 Nota Verde <CashIcon />
        </div>
        {unlocked.length > 0 && (
          <>
            <div className="mt-3 text-sm font-extrabold text-muted-foreground">
              Novidades na loja ({unlocked.length})
            </div>
            <ul className="-mx-1 mt-1 grid min-h-0 grid-cols-3 gap-2 overflow-y-auto overscroll-contain px-1 pb-1 sm:grid-cols-4">
              {unlocked.map((u) => (
                <li
                  key={u.name}
                  className="flex flex-col items-center justify-end rounded-2xl border-2 border-border bg-secondary p-1.5 text-[11px] font-extrabold leading-tight"
                >
                  <div className="flex h-14 items-end overflow-hidden">
                    <ShopArt assetKey={u.asset} tiles={u.tiles} zoom={u.tiles === 2 ? 0.3 : 0.48} />
                  </div>
                  {u.name}
                </li>
              ))}
            </ul>
          </>
        )}
        {/* O toque sobe até o quadro, que fecha: um clique só chama onClose uma vez. */}
        <button
          type="button"
          className="glossy mx-auto mt-3 inline-block shrink-0 rounded-xl border-2 border-ink/40 bg-primary px-5 py-1.5 font-display font-extrabold text-primary-foreground"
        >
          Continuar
        </button>
      </div>
    </div>
  );
}
