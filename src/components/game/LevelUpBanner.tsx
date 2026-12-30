import { useEffect } from "react";
import { sfx } from "@/game/audio";
import type { AssetKey } from "@/config/assetsConfig";
import { CROPS, STRUCTURES, titleForLevel } from "@/game/data";
import { ShopArt } from "./ShopArt";
import { CashIcon } from "./icons";
import { GuideParty } from "./FazioniGuide";

const COLORS = ["var(--gold)", "var(--barn)", "var(--cash)", "var(--xp)", "var(--tool-move)"];

export function LevelUpBanner({ level, onClose }: { level: number; onClose: () => void }) {
  useEffect(() => {
    sfx.levelUp();
    const t = window.setTimeout(onClose, 7000);
    return () => window.clearTimeout(t);
  }, [onClose]);

  const unlocked: { name: string; asset: AssetKey; tiles: number }[] = [
    ...Object.values(CROPS)
      .filter((c) => c.level === level)
      .map((c) => ({ name: c.name, asset: `${c.id}_4` as AssetKey, tiles: 1 })),
    ...Object.values(STRUCTURES)
      .filter((s) => s.level === level)
      .map((s) => ({ name: s.name, asset: s.asset, tiles: s.w })),
  ];
  const title = titleForLevel(level);
  const newTitle = title !== titleForLevel(level - 1);

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden px-4">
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
      <button
        type="button"
        onClick={onClose}
        className="animate-banner pointer-events-auto relative max-w-sm rounded-3xl border-4 border-wood-dark bg-card px-6 pb-4 pt-12 text-center shadow-2xl"
      >
        <GuideParty className="absolute -left-8 -top-16 h-28 sm:-left-14 sm:-top-20 sm:h-36" />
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
              Novidades na loja
            </div>
            <ul className="mt-1 flex flex-wrap justify-center gap-2">
              {unlocked.map((u) => (
                <li
                  key={u.name}
                  className="flex w-28 flex-col items-center justify-end rounded-2xl border-2 border-border bg-secondary p-2 text-xs font-extrabold"
                >
                  <div className="flex h-16 items-end overflow-hidden">
                    <ShopArt
                      assetKey={u.asset}
                      tiles={u.tiles}
                      zoom={u.tiles === 2 ? 0.34 : 0.55}
                    />
                  </div>
                  {u.name}
                </li>
              ))}
            </ul>
          </>
        )}
        <span className="glossy mt-3 inline-block rounded-xl border-2 border-ink/40 bg-primary px-5 py-1.5 font-display font-extrabold text-primary-foreground">
          Continuar
        </span>
      </button>
    </div>
  );
}
