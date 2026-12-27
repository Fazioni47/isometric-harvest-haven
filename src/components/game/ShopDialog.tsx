import { Lock, Star } from "lucide-react";
import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CROPS,
  CROP_ORDER,
  EXPANSIONS,
  STRUCTURES,
  STRUCTURE_ORDER,
  MASTERY_GOALS,
  formatTime,
  masteryStars,
  type CropId,
  type ShopSection,
  type StructureId,
} from "@/game/data";
import { nextExpansion, type GameState } from "@/game/logic";
import { Sprite } from "./Sprite";
import { CoinIcon, XpIcon } from "./icons";

export type ShopTab = "sementes" | ShopSection | "expansoes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: ShopTab;
  onTabChange: (tab: ShopTab) => void;
  state: GameState;
  plantMode: boolean;
  onPickSeed: (id: CropId) => void;
  onPickStructure: (id: StructureId) => void;
  onBuyExpansion: () => void;
}

/** Estrelas de maestria da cultura e quanto falta para a próxima. */
function Mastery({ harvested }: { harvested: number }) {
  const stars = masteryStars(harvested);
  const next = MASTERY_GOALS[stars];
  return (
    <div
      className="mt-1 flex items-center justify-center gap-0.5"
      title="Cada estrela rende +5% de moedas nesta cultura"
    >
      {MASTERY_GOALS.map((goal, i) => (
        <Star
          key={goal}
          aria-hidden="true"
          className={`size-4 ${i < stars ? "fill-gold text-gold-deep" : "text-border"}`}
        />
      ))}
      <span className="ml-1">{next ? `${harvested}/${next}` : "Mestre!"}</span>
    </div>
  );
}

interface CardProps {
  name: string;
  preview: ReactNode;
  details: ReactNode;
  cost: number;
  level: number;
  state: GameState;
  action: string;
  onPick: () => void;
}

function ItemCard({ name, preview, details, cost, level, state, action, onPick }: CardProps) {
  const locked = state.level < level;
  const missing = cost - state.coins;
  return (
    <li
      className={`relative flex flex-col items-center gap-1.5 rounded-2xl border-2 border-border bg-secondary p-3 text-center ${
        locked ? "opacity-70" : ""
      }`}
    >
      {!locked && level > 1 && level === state.level && (
        <span className="glossy absolute -left-1.5 -top-1.5 -rotate-12 rounded-lg border-2 border-ink/40 bg-destructive px-1.5 font-display text-xs font-extrabold text-destructive-foreground">
          Novo!
        </span>
      )}
      <div className="flex h-20 items-end justify-center overflow-hidden">
        <div className={locked ? "grayscale" : ""}>{preview}</div>
      </div>
      <h3 className="font-display text-lg font-extrabold leading-tight">{name}</h3>
      <div className="min-h-10 text-xs font-bold text-muted-foreground">{details}</div>
      <div className="flex items-center gap-1 font-display text-lg font-extrabold">
        <CoinIcon className="size-4" /> {cost}
      </div>
      {locked ? (
        <div className="flex w-full items-center justify-center gap-1 rounded-xl border-2 border-border bg-muted px-2 py-2 text-sm font-extrabold text-muted-foreground">
          <Lock className="size-4" /> Nível {level}
        </div>
      ) : (
        <button
          type="button"
          disabled={missing > 0}
          onClick={onPick}
          aria-label={`${action} ${name}`}
          className="glossy w-full rounded-xl border-2 border-ink/40 bg-primary px-2 py-2 font-display text-sm font-extrabold text-primary-foreground transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:translate-y-0 disabled:bg-muted disabled:text-muted-foreground"
        >
          {missing > 0 ? `Faltam ${missing}` : action}
        </button>
      )}
    </li>
  );
}

const GRID_CLASS = "mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3";

export function ShopDialog({
  open,
  onOpenChange,
  tab,
  onTabChange,
  state,
  plantMode,
  onPickSeed,
  onPickStructure,
  onBuyExpansion,
}: Props) {
  const next = nextExpansion(state);
  const structures = (which: ShopSection) =>
    STRUCTURE_ORDER.filter((id) => STRUCTURES[id].tab === which && !STRUCTURES[id].hidden).map((id) => {
      const def = STRUCTURES[id];
      return (
        <ItemCard
          key={id}
          name={def.name}
          preview={
            <div style={{ zoom: def.w === 2 ? 0.42 : 0.5 }}>
              <Sprite assetKey={def.asset} tiles={def.w} />
            </div>
          }
          details={
            <>
              <p>{def.description}</p>
              {def.produce && (
                <p className="mt-0.5 flex items-center justify-center gap-1">
                  +{def.produce.coins} <CoinIcon className="size-3.5" /> +{def.produce.xp}
                  <XpIcon className="size-3.5" />
                </p>
              )}
            </>
          }
          cost={def.cost}
          level={def.level}
          state={state}
          action="Comprar"
          onPick={() => onPickStructure(id)}
        />
      );
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88dvh] max-w-2xl overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 pt-10 sm:p-6 sm:pt-12">
        <div className="awning" aria-hidden="true" />
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-extrabold">Loja do Sítio</DialogTitle>
          <DialogDescription className="font-bold">
            {plantMode
              ? "Escolha a semente para plantar neste canteiro."
              : "Sementes, árvores, animais e decorações para a sua fazenda."}
          </DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => onTabChange(v as ShopTab)}>
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-2xl bg-muted p-1 sm:grid-cols-6">
            {(
              [
                ["sementes", "Sementes"],
                ["arvores", "Árvores"],
                ["animais", "Animais"],
                ["construcoes", "Construções"],
                ["decoracoes", "Decorações"],
                ["expansoes", "📐 Expansões"],
              ] as const
            ).map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="rounded-xl py-2 font-display text-sm font-extrabold data-[state=active]:bg-accent data-[state=active]:text-accent-foreground sm:text-base"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="sementes">
            <ul className={GRID_CLASS}>
              {CROP_ORDER.map((id) => {
                const def = CROPS[id];
                return (
                  <ItemCard
                    key={id}
                    name={def.name}
                    preview={
                      <div style={{ zoom: 0.8 }}>
                        <Sprite assetKey={`${id}_4`} />
                      </div>
                    }
                    details={
                      <>
                        <p>Cresce em {formatTime(def.growMs)}</p>
                        <p className="mt-0.5 flex items-center justify-center gap-1">
                          +{def.coins} <CoinIcon className="size-3.5" /> +{def.xp}
                          <XpIcon className="size-3.5" />
                        </p>
                        <Mastery harvested={state.stats.harvested[id]} />
                      </>
                    }
                    cost={def.cost}
                    level={def.level}
                    state={state}
                    action="Plantar"
                    onPick={() => onPickSeed(id)}
                  />
                );
              })}
            </ul>
          </TabsContent>
          {(["arvores", "animais", "construcoes"] as const).map((section) => (
            <TabsContent key={section} value={section}>
              <ul className={GRID_CLASS}>{structures(section)}</ul>
            </TabsContent>
          ))}
          <TabsContent value="decoracoes">
            <ul className={GRID_CLASS}>{structures("decoracoes")}</ul>
          </TabsContent>
          <TabsContent value="expansoes">
            <p className="mt-2 text-center text-sm font-bold text-muted-foreground">
              Seu terreno tem {state.size}x{state.size}. As fileiras novas entram nas bordas e nada
              sai do lugar.
            </p>
            <ul className={GRID_CLASS}>
              {EXPANSIONS.map((e) => {
                const preview = (
                  <svg viewBox="-40 -2 80 44" className="h-16 w-24" aria-hidden="true">
                    <polygon points="0,0 36,18 0,36 -36,18" fill="var(--grass)" stroke="var(--grass-line)" strokeWidth="1.5" />
                    <polygon
                      points={`0,0 ${(36 * state.size) / e.size},${(18 * state.size) / e.size} 0,${(36 * state.size) / e.size} ${(-36 * state.size) / e.size},${(18 * state.size) / e.size}`}
                      fill="var(--grass-alt)"
                      stroke="var(--wood-dark)"
                      strokeWidth="1.5"
                    />
                  </svg>
                );
                if (e.size <= state.size || next?.size !== e.size) {
                  const owned = e.size <= state.size;
                  return (
                    <li
                      key={e.size}
                      className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-border bg-secondary p-3 text-center opacity-80"
                    >
                      <div className="flex h-20 items-end justify-center">{preview}</div>
                      <h3 className="font-display text-lg font-extrabold leading-tight">
                        {e.size}x{e.size}
                      </h3>
                      {!owned && (
                        <div className="flex items-center gap-1 font-display text-lg font-extrabold">
                          <CoinIcon className="size-4" /> {e.cost}
                        </div>
                      )}
                      <div className="rounded-xl bg-muted px-3 py-2 text-sm font-extrabold text-muted-foreground">
                        {owned ? "Já é seu" : `Depois da ${next?.size}x${next?.size} · nível ${e.level}`}
                      </div>
                    </li>
                  );
                }
                return (
                  <ItemCard
                    key={e.size}
                    name={`${e.size}x${e.size}`}
                    preview={preview}
                    details={`Mais ${e.size * e.size - state.size * state.size} quadrados para plantar e construir.`}
                    cost={e.cost}
                    level={e.level}
                    state={state}
                    action="Expandir"
                    onPick={onBuyExpansion}
                  />
                );
              })}
            </ul>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
