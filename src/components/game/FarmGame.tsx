import { RotateCw, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  COMBO_WINDOW_MS,
  CROPS,
  MISSIONS,
  VISIBLE_MISSIONS,
  fuelMax,
  EGGS,
  MACHINES,
  SHELTERS,
  NEIGHBOR_FARM,
  PLOW_COST,
  STRUCTURES,
  formatTime,
  type CropId,
  type MachineId,
  type StructureId,
} from "@/game/data";
import { isMusicOn, setMuted, setMusicOn, sfx, startSoundtrack } from "@/game/audio";
import { platform } from "@/game/platform";
import {
  SAFETY_GIFT,
  STAGE_LABELS,
  CAKE_NEEDS,
  boost,
  boostCost,
  canCollect,
  startCross,
  reviveCost,
  canClaimDaily,
  buyExpansion,
  buyProtection,
  speedUp,
  claimDaily,
  claimDailyDouble,
  clearWithered,
  claimMission,
  collect,
  countReady,
  newGame,
  cropProgress,
  cycleMs,
  deliverOrder,
  helpFriend,
  helpNeighbor,
  houseAnimal,
  releaseAnimal,
  castLine,
  landFish,
  fuelNextIn,
  fuelNow,
  harvest,
  isWithered,
  machineCells,
  machineTargets,
  move,
  needsWater,
  orderReady,
  place,
  plant,
  plow,
  produceProgress,
  refundOf,
  remove,
  revive,
  rotate,
  runMachine,
  cartHarvest,
  claimTrophy,
  machineSpan,
  sellGood,
  safetyNet,
  sizeOf,
  stageOf,
  swapOrder,
  water,
  waterSpeedup,
  witherAt,
  type FarmObject,
  type GameState,
  type Result,
  finishWork,
  settleWorks,
  upgrade,
  placeStored,
  store,
  storedOf,
} from "@/game/logic";
import { capacity, headcount, isHouse, slotsOf } from "@/game/houses";
import { isLeveled, levelOf, nextLevel } from "@/game/levels";
import { UpgradeDialog } from "./UpgradeDialog";
import { clearGame, deliverBackup, loadGame, parseSave, saveGame } from "@/game/storage";
import { paintScreenEdges } from "@/game/screenEdge";
import { chooseEngine, saveEngine, type Engine } from "@/game/enginePref";
import {
  describeItem,
  extrasOf,
  itemFxOn,
  produceOf,
  setItemFx,
  GOODS,
  type GoodId,
} from "@/game/fx";
import { fxStatus, tickExtras } from "@/game/itemFx";
import { trophiesReady } from "@/game/trophies";
import { TrophyWall } from "./TrophyWall";
import { ComboMeter } from "./ComboMeter";
import { DailyDialog } from "./DailyDialog";
import { AvisoConvite } from "./AvisoConvite";
import { Floaters, type Fx } from "./Floaters";
import { IsoMap, type Ghost, type TileClick } from "./IsoMap";
import { LevelUpBanner } from "./LevelUpBanner";
import { NeighborView } from "./NeighborView";
import { FazioniFarmView } from "./FazioniFarmView";
import { FriendFarmView } from "./FriendFarmView";
import { FriendsDialog, useAmigos } from "./FriendsDialog";
import { cloudConfigured, useSession } from "@/lib/cloud";
import { limpaCodigo } from "@/lib/amigos";
import { BONECO_ROSTO } from "@/game/fazioniFarm";
import { ShelterDialog } from "./ShelterDialog";
import { InventoryDialog } from "./InventoryDialog";
import { EstufaDialog } from "./EstufaDialog";
import { PescariaDialog } from "./PescariaDialog";
import type { PescaTema } from "./PescariaFundo";
import { MissionsPanel } from "./MissionsPanel";
import { SettingsDialog } from "./SettingsDialog";
import { ShopDialog, type HelpPick, type ShopTab } from "./ShopDialog";
import { PixDialog } from "./PixDialog";
import { useSpecials } from "./useSpecials";
import { backupCurrent, listBackups } from "@/lib/saveBackups";
import { activeLooks, toggleLook } from "@/game/specials";
import { BottomHud, type Friend, type Tool } from "./BottomHud";
import { FazioniGuide } from "./FazioniGuide";
import { HowToPlayDialog } from "./HowToPlayDialog";
import {
  GUIDE_STEPS,
  advanceGuide,
  guideCounts,
  guideStepDone,
  guideStepIndex,
  restartGuide,
  skipGuide,
} from "@/game/guide";
import { TopBar } from "./TopBar";
import { nextAviso, scheduleAviso } from "@/lib/avisos";
import { ASSETS } from "@/config/assetsConfig";
import { isFishingSpot } from "@/game/worldLook";
import { CashIcon, CoinIcon } from "./icons";

interface Popup {
  id: string;
  mode: "info" | "sell";
}

function Bubble({
  title,
  sub,
  progress,
  children,
}: {
  title: string;
  sub?: string;
  progress?: number;
  children?: ReactNode;
}) {
  return (
    <div className="animate-pop min-w-40 max-w-56 rounded-2xl border-2 border-wood-dark bg-card px-3 py-2 text-center shadow-lg">
      <div className="font-display text-base font-extrabold leading-tight">{title}</div>
      {sub && <div className="text-xs font-bold text-muted-foreground">{sub}</div>}
      {progress !== undefined && (
        <div
          role="progressbar"
          aria-label={`Progresso de ${title}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="mt-1.5 h-2.5 overflow-hidden rounded-full border border-border bg-muted"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
      {children}
    </div>
  );
}

const center = (id: string) => {
  const r = document.getElementById(id)?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
};

const isMachine = (t: Tool): t is MachineId => t in MACHINES;

/** "amigo:<id>" é a fazenda de um amigo de verdade (conta com amizade dos dois lados). */
type VisitId = "ze" | "fazioni" | `amigo:${string}`;

/** Código do link de convite, guardado na aba enquanto a janela dos amigos não fecha. */
const CONVITE = "sitio-convite";

/**
 * Vizinhos da barra de amigos: o Fazioni (fazenda modelo, só para olhar) e o Zé abrem a fazenda;
 * os outros ainda não recebem visitas.
 */
const FRIENDS: Friend[] = [
  { id: "fazioni", name: "Fazioni", level: 50, points: 125_000, url: BONECO_ROSTO },
  { id: "ze", name: "Zé", level: 12, points: 7_850, art: "ze" },
  { id: "cida", name: "Dona Cida", level: 8, points: 3_420, emoji: "👵" },
  { id: "tonho", name: "Seu Tonho", level: 15, points: 11_300, emoji: "👴" },
  { id: "lia", name: "Lia", level: 5, points: 1_260, emoji: "👧" },
];

/** Bicho, Galinheiro ou Colmeia. */
function isAnimal(obj: FarmObject): boolean {
  return obj.kind !== "plot" && STRUCTURES[obj.kind]?.tab === "animais";
}

export function FarmGame({
  engine: startEngine = "dom",
  itemFx = false,
  classicHud = false,
}: { engine?: Engine; itemFx?: boolean; classicHud?: boolean } = {}) {
  // Funções novas dos itens (corvos, moinho, despensa...): por enquanto só no /beta.
  setItemFx(itemFx);
  // Desenho do mapa: o novo por padrão, com volta ao antigo nas Configurações ou por ?mapa=antigo.
  const [engine, setEngine] = useState<Engine>(startEngine);
  useEffect(() => setEngine(chooseEngine(startEngine, window.location.search)), [startEngine]);
  const pickEngine = useCallback((next: Engine) => {
    saveEngine(next);
    setEngine(next);
  }, []);
  const [state, setState] = useState<GameState | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const specials = useSpecials();
  const [now, setNow] = useState(0);
  const [tool, setTool] = useState<Tool>("select");
  const [activeSeed, setActiveSeed] = useState<CropId | null>(null);
  /** Área que a máquina vai trabalhar, escolhida com um toque (no celular, antes de confirmar). */
  const [machineAt, setMachineAt] = useState<{ col: number; row: number } | null>(null);
  const [coarse, setCoarse] = useState(false);
  useEffect(() => setCoarse(window.matchMedia("(pointer: coarse)").matches), []);
  const [placing, setPlacing] = useState<StructureId | null>(null);
  /** Item do baú que está sendo colocado de volta no terreno. */
  const [placingStored, setPlacingStored] = useState<StructureId | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>("sementes");
  const [plantTarget, setPlantTarget] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [musicOn, setMusicOnState] = useState(isMusicOn);
  const [helpOpen, setHelpOpen] = useState(false);
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(0);
  const [dailyOpen, setDailyOpen] = useState(false);
  /** Fazenda que está sendo visitada: a do Zé (ajudar) ou a do Fazioni (fazenda modelo). */
  const [visitingId, setVisitingId] = useState<VisitId | null>(null);
  const visiting = visitingId !== null;
  // Amigos de verdade (2026-12-31): só com conta; a lista vem do banco.
  const { session } = useSession();
  const logado = !!session;
  const amigos = useAmigos(logado);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [convite, setConvite] = useState<string | null>(null);
  // Link de convite (/sitio?amigo=CODIGO): abre a janela dos amigos com o código no campo. O
  // código fica guardado na aba até a janela fechar, para sobreviver ao login (que recarrega).
  useEffect(() => {
    const url = new URL(window.location.href);
    const c = limpaCodigo(url.searchParams.get("amigo") ?? sessionStorage.getItem(CONVITE) ?? "");
    if (!c) return;
    url.searchParams.delete("amigo");
    window.history.replaceState(window.history.state, "", url);
    sessionStorage.setItem(CONVITE, c);
    setConvite(c);
    setFriendsOpen(true);
  }, []);
  const amigoVisitado = visitingId?.startsWith("amigo:")
    ? amigos.amigos.find((a) => `amigo:${a.id}` === visitingId && a.estado === "amigo")
    : undefined;
  // Deixou de ser amigo (removeu ou bloqueou) durante a visita: volta para casa.
  useEffect(() => {
    if (visitingId?.startsWith("amigo:") && !amigoVisitado) setVisitingId(null);
  }, [visitingId, amigoVisitado]);
  /** Galinheiro ou Estábulo com a janela de gestão aberta. */
  const [shelterId, setShelterId] = useState<string | null>(null);
  /** Estufa do Cruzamento com a janela aberta. */
  const [estufaId, setEstufaId] = useState<string | null>(null);
  const [upgradeId, setUpgradeId] = useState<string | null>(null);
  /** Janela da Pescaria aberta (toque no laguinho do fundo do cenário). */
  const [fishing, setFishing] = useState(false);
  const openFishing = useCallback(() => {
    sfx.click();
    setFishing(true);
  }, []);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [missionsTab, setMissionsTab] = useState<"missoes" | "pedidos">("missoes");
  useEffect(() => setMissionsOpen(window.innerWidth >= 768), []);
  const [saveFailed, setSaveFailed] = useState(false);

  // As faixas do relógio e da barra de baixo do celular ficam da cor do jogo.
  useEffect(() => paintScreenEdges(), []);

  // Tutorial do Fazioni: quando o jogador faz o que o passo pede (colher, arar, plantar,
  // abrir a loja), o guia passa para o próximo passo sozinho.
  useEffect(() => {
    if (!state) return;
    const idx = guideStepIndex(state);
    if (idx === null) return;
    const base = state.guide?.base ?? { plots: 0, planted: 0, harvested: 0 };
    if (!guideStepDone(GUIDE_STEPS[idx]!, guideCounts(state), base, { shopOpen })) return;
    const cur = stateRef.current;
    if (!cur || guideStepIndex(cur) !== idx) return;
    const next = advanceGuide(cur);
    stateRef.current = next;
    setState(next);
  }, [state, shopOpen]);

  // Carrega o progresso salvo (só no navegador) e liga o relógio do jogo.
  useEffect(() => {
    const loaded = loadGame();
    stateRef.current = loaded;
    setState(loaded);
    setMuted(loaded.muted);
    const start = Date.now();
    setNow(start);
    // Nas primeiras colheitas o presente espera quieto no botão, para não atrapalhar.
    const started = guideStepIndex(loaded) === null;
    if (started && canClaimDaily(loaded, start)) setDailyOpen(true);
    const waiting = countReady(loaded, start);
    if (waiting > 0) {
      toast.success(
        waiting === 1
          ? "Bem-vindo de volta! Tem 1 coisa pronta para colher."
          : `Bem-vindo de volta! Tem ${waiting} coisas prontas para colher.`,
        { id: "volta" },
      );
    }
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (state) setSaveFailed(!saveGame(state));
  }, [state]);

  // Música e som de fundo: começam no primeiro toque na tela.
  useEffect(() => startSoundtrack(), []);

  // O que acontece sozinho: caixa-d'água regando, corvos, cachorro e medalhas do sítio.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const cur = stateRef.current;
      if (!cur) return;
      const at = Date.now();
      const ticked = tickExtras(cur, at);
      const { events } = ticked;
      // Obras de evolução que terminaram: o nível sobe sozinho.
      const next = settleWorks(ticked.state, at);
      for (const o of next.objects) {
        const before = ticked.state.objects.find((b) => b.id === o.id);
        if (before && before.obra !== undefined && o.obra === undefined && o.kind !== "plot") {
          sfx.levelUp();
          toast.success(`${STRUCTURES[o.kind].name} chegou ao nível ${levelOf(o)}!`, {
            id: `obra-${o.id}`,
          });
        }
      }
      if (next !== cur) {
        stateRef.current = next;
        setState(next);
      }
      for (const e of events) {
        if (e.kind === "caixa") continue;
        if (e.kind === "medalha") sfx.levelUp();
        else if (e.kind === "cachorro") sfx.animal("cachorro");
        else if (e.kind === "corvo") sfx.animal("corvo");
        toast(e.text, { id: `fx-${e.kind}` });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const apply = useCallback((fn: (s: GameState) => Result): Result => {
    const cur = stateRef.current;
    if (!cur) return { ok: false, reason: "" };
    const res = fn(cur);
    if (!res.ok) {
      sfx.error();
      toast.error(res.reason, { id: "aviso" });
      return res;
    }
    const net = safetyNet(res.state, Date.now());
    if (net.gifted) {
      toast.success(`Um vizinho deixou ${SAFETY_GIFT} moedas na sua porteira!`, { id: "presente" });
    }
    stateRef.current = net.state;
    setState(net.state);
    if (res.leveledTo !== null) {
      setLevelUp(res.leveledTo);
    }
    return { ...res, state: net.state };
  }, []);

  const spawnGain = useCallback(
    (x: number, y: number, coins: number, xp: number, golden = false, showXp = true) => {
      const items: Fx[] = [];
      const add = (
        kind: Fx["kind"],
        tone: Fx["tone"],
        delay: number,
        text: string,
        dx: number,
        dy: number,
      ) => {
        const targetId = tone === "coin" ? "hud-coins" : "hud-xp";
        const target = center(targetId);
        fxId.current += 1;
        items.push({
          id: fxId.current,
          kind,
          tone,
          delay,
          text,
          big: golden && kind === "text" && tone === "coin",
          x: x + dx,
          y: y + dy,
          tx: target.x,
          ty: target.y,
          targetId,
        });
      };
      if (coins > 0) {
        const n = golden ? 10 : Math.min(6, 2 + Math.round(coins / 60));
        for (let i = 0; i < n; i++) {
          add(
            "coin",
            "coin",
            i * 70,
            "",
            (Math.random() - 0.5) * 50,
            (Math.random() - 0.5) * 24 - 10,
          );
        }
        add("text", "coin", 0, golden ? `Dourada! +${coins}` : `+${coins}`, -24, -30);
      }
      if (xp > 0) {
        for (let i = 0; i < 2; i++) {
          add(
            "xp",
            "xp",
            180 + i * 110,
            "",
            (Math.random() - 0.5) * 50,
            (Math.random() - 0.5) * 24 - 10,
          );
        }
        // Em sequência só as estrelas voam, para os textos não se amontoarem.
        if (showXp) add("text", "xp", 160, `+${xp} XP`, 30, -52);
      }
      setFx((list) => [...list, ...items]);
    },
    [],
  );

  const levelUpRef = useRef(levelUp);
  levelUpRef.current = levelUp;
  // Fechar o banner de nível é uma pausa natural: nos portais de jogos pode vir um anúncio.
  const closeLevelUp = useCallback(() => {
    const level = levelUpRef.current;
    setLevelUp(null);
    if (level !== null) void platform().levelBreak(level);
  }, []);

  const removeFx = useCallback((id: number) => {
    setFx((list) => list.filter((f) => f.id !== id));
  }, []);

  const cancelModes = useCallback(() => {
    setPlacing(null);
    setPlacingStored(null);
    setMovingId(null);
    setPopup(null);
    setActiveSeed(null);
    setMachineAt(null);
    setTool((t) => (isMachine(t) || t === "store" ? "select" : t));
  }, []);

  const chooseTool = useCallback(
    (t: Tool) => {
      sfx.click();
      cancelModes();
      setTool(t);
    },
    [cancelModes],
  );

  const chooseMachine = useCallback(
    (m: MachineId) => {
      const cur = stateRef.current;
      const def = MACHINES[m];
      if (cur && cur.level < def.level) {
        sfx.error();
        toast(`${def.name} libera no nível ${def.level}.`, { id: "aviso" });
        return;
      }
      sfx.click();
      const seed = activeSeed;
      const again = tool === m;
      cancelModes();
      if (again) return;
      setTool(m);
      if (m === "semeadeira") {
        if (seed) setActiveSeed(seed);
        else {
          setPlantTarget(null);
          setShopTab("sementes");
          setShopOpen(true);
        }
      }
    },
    [activeSeed, cancelModes, tool],
  );

  const openShop = useCallback((tab: ShopTab, target: string | null) => {
    setPlantTarget(target);
    setShopTab(tab);
    setShopOpen(true);
    sfx.open();
  }, []);

  const rotateMoving = useCallback(() => {
    if (!movingId) return;
    if (apply((s) => rotate(s, movingId)).ok) sfx.move();
  }, [apply, movingId]);

  /** Colhe uma planta ou coleta uma produção pronta, com som e moedas voando. */
  const gather = useCallback(
    (obj: FarmObject, x: number, y: number) => {
      const t = Date.now();
      const res = apply((s) =>
        obj.kind === "plot"
          ? harvest(s, obj.id, t, Math.random())
          : collect(s, obj.id, t, Math.random()),
      );
      if (!res.ok) return;
      if (res.golden) sfx.golden();
      else sfx.harvest(res.state.combo);
      if (obj.kind !== "plot" && STRUCTURES[obj.kind].tab === "animais") sfx.animal(obj.kind);
      if (res.egg) {
        const egg = EGGS.find((e) => e.tier === res.egg)!;
        const url = ASSETS[`ovo_${egg.tier}`].imageUrl;
        if (egg.tier === "ouro" || egg.tier === "platina") sfx.golden();
        toast.success(
          `${egg.name}! +${egg.coins} moedas e +${egg.xp} XP${egg.cash ? ` e ${egg.cash} Nota Verde` : ""}.`,
          {
            id: "ovo",
            icon: url ? <img src={url} alt="" className="size-6 object-contain" /> : undefined,
          },
        );
      }
      if (res.foal) {
        sfx.animal("cavalo");
        toast.success("Nasceu um Potrinho no Estábulo!", { id: "potrinho" });
      }
      spawnGain(x, y, res.coins, res.xp, res.golden, res.state.combo === 1);
      if (res.note) toast(res.note, { id: "fx-nota" });
      if (res.mastery && obj.crop) {
        toast.success(
          `${CROPS[obj.crop].name}: ${res.mastery}ª estrela de maestria! Rende mais 5% e veio 1 Nota Verde.`,
        );
      }
    },
    [apply, spawnGain],
  );

  const canSweep = useCallback(
    (obj: FarmObject) => {
      if (placing) return false;
      const t = Date.now();
      if (tool === "water") return needsWater(obj, t);
      if (tool !== "select") return false;
      if (obj.kind !== "plot") return !!stateRef.current && canCollect(stateRef.current, obj, t);
      if (obj.crop) return cropProgress(obj, t) >= 1 && !isWithered(obj, t, stateRef.current ?? 0);
      return !!activeSeed && (stateRef.current?.coins ?? 0) >= CROPS[activeSeed].cost;
    },
    [activeSeed, placing, tool],
  );

  const sweep = useCallback(
    ({ obj, clientX, clientY }: TileClick) => {
      if (!obj) return;
      setPopup(null);
      if (tool === "water") {
        if (apply((s) => water(s, obj.id, Date.now())).ok) sfx.water();
        return;
      }
      if (obj.kind !== "plot" || obj.crop) gather(obj, clientX, clientY);
      else if (activeSeed && apply((s) => plant(s, obj.id, activeSeed, Date.now())).ok) sfx.plant();
    },
    [activeSeed, apply, gather, tool],
  );

  const handleTile = useCallback(
    (info: TileClick) => {
      const { col, row, obj, clientX, clientY } = info;
      const t = Date.now();
      const wasOpen = popup?.id;
      setPopup(null);

      if (placingStored) {
        if (!info.inBounds) return;
        const res = apply((s) => placeStored(s, placingStored, col, row));
        if (res.ok) {
          sfx.place();
          if (!storedOf(res.state).some((o) => o.kind === placingStored)) setPlacingStored(null);
        }
        return;
      }

      if (placing) {
        if (!info.inBounds) return;
        const res = apply((s) => place(s, placing, col, row, t));
        if (res.ok) {
          sfx.place();
          if (res.state.coins < STRUCTURES[placing].cost) setPlacing(null);
        }
        return;
      }

      if (isMachine(tool)) {
        if (!info.inBounds) return;
        const cur = stateRef.current;
        const anchor = machineCells(col, row, cur?.size, cur ? machineSpan(cur, tool) : 2)[0]!;
        // No celular não há prévia passando o mouse: o primeiro toque mostra a área, o segundo usa.
        if (info.touch && (machineAt?.col !== anchor.col || machineAt?.row !== anchor.row)) {
          sfx.click();
          setMachineAt(anchor);
          return;
        }
        if (tool === "semeadeira" && !activeSeed) {
          openShop("sementes", null);
          return;
        }
        const res = apply((s) =>
          runMachine(s, tool, anchor.col, anchor.row, t, { crop: activeSeed, roll: Math.random }),
        );
        if (!res.ok) return;
        sfx.engine();
        if (tool === "trator") sfx.plow();
        else if (tool === "semeadeira") sfx.plant();
        else if (res.golden) sfx.golden();
        else sfx.harvest(res.state.combo);
        if (res.coins > 0 || res.xp > 0)
          spawnGain(clientX, clientY, Math.max(0, res.coins), res.xp, res.golden);
        if (res.note) toast(res.note, { id: "fx-nota" });
        return;
      }

      if (tool === "move") {
        if (movingId) {
          if (obj?.id === movingId) return rotateMoving();
          if (obj) {
            sfx.click();
            return setMovingId(obj.id);
          }
          if (!info.inBounds) return setMovingId(null);
          if (apply((s) => move(s, movingId, col, row)).ok) {
            sfx.place();
            setMovingId(null);
          }
          return;
        }
        if (obj) {
          sfx.click();
          setMovingId(obj.id);
        }
        return;
      }

      if (tool === "store") {
        if (!obj) return;
        const res = apply((s) => store(s, obj.id));
        if (res.ok && obj.kind !== "plot") {
          sfx.remove();
          toast(`${STRUCTURES[obj.kind].name} foi para o baú.`, { id: "aviso" });
        }
        return;
      }

      if (!info.inBounds && !obj) {
        // Laguinho do fundo: abre a pescaria.
        if (stateRef.current && isFishingSpot(col, row, stateRef.current.size)) openFishing();
        return;
      }

      if (tool === "hoe") {
        if (apply((s) => plow(s, col, row)).ok) sfx.plow();
        return;
      }

      if (!obj) return;

      if (tool === "water") {
        if (obj.kind !== "plot" || !obj.crop) {
          sfx.error();
          toast("O regador é para as plantas que estão crescendo.", { id: "aviso" });
        } else if (needsWater(obj, t)) {
          if (apply((s) => water(s, obj.id, t)).ok) sfx.water();
        } else {
          setPopup({ id: obj.id, mode: "info" });
        }
        return;
      }

      if (tool === "shovel") {
        if (obj.kind === "plot" && !obj.crop) {
          if (apply((s) => remove(s, obj.id)).ok) sfx.remove();
        } else {
          setPopup({ id: obj.id, mode: "sell" });
        }
        return;
      }

      // Ferramenta Seta
      if (obj.kind === "plot") {
        if (!obj.crop) {
          if (activeSeed) {
            if (apply((s) => plant(s, obj.id, activeSeed, t)).ok) sfx.plant();
          } else {
            sfx.click();
            openShop("sementes", obj.id);
          }
          return;
        }
        if (isWithered(obj, t, stateRef.current ?? 0)) {
          sfx.click();
          setPopup({ id: obj.id, mode: "info" });
          return;
        }
        if (cropProgress(obj, t) >= 1) {
          gather(obj, clientX, clientY);
          return;
        }
      } else if (SHELTERS[obj.kind]) {
        if (produceProgress(obj, t) >= 1) gather(obj, clientX, clientY);
        else {
          if (isAnimal(obj)) sfx.animal(obj.kind);
          else sfx.click();
          setShelterId(obj.id);
        }
        return;
      } else if (stateRef.current && canCollect(stateRef.current, obj, t)) {
        gather(obj, clientX, clientY);
        return;
      } else if (obj.kind === "estufa") {
        sfx.click();
        setEstufaId(obj.id);
        return;
      } else if (itemFxOn() && obj.kind === "carrinho_mao") {
        const res = apply((s) => cartHarvest(s, obj.id, t, Math.random()));
        if (res.ok) {
          sfx.harvest(res.state.combo);
          spawnGain(clientX, clientY, res.coins, res.xp, res.golden);
          if (res.note) toast(res.note, { id: "fx-nota" });
        }
        return;
      }
      // Bicho tocado sem nada pronto: faz o barulho dele (pedido do Guilherme).
      if (isAnimal(obj)) sfx.animal(obj.kind);
      if (wasOpen !== obj.id) {
        if (!isAnimal(obj)) sfx.click();
        setPopup({ id: obj.id, mode: "info" });
      }
    },
    [
      activeSeed,
      apply,
      gather,
      machineAt,
      movingId,
      openFishing,
      openShop,
      placing,
      placingStored,
      popup,
      rotateMoving,
      spawnGain,
      tool,
    ],
  );

  const expand = () => {
    const res = apply(buyExpansion);
    if (!res.ok) return;
    sfx.levelUp();
    setShopOpen(false);
    toast.success(
      `🎉 Sua fazenda cresceu para ${res.state.size}x${res.state.size}! Tudo continua no mesmo lugar.`,
      { id: "aviso" },
    );
  };

  // Aviso de colheita pronta: ao sair do jogo marca o próximo; ao voltar, cancela.
  useEffect(() => {
    const leave = () => {
      if (stateRef.current) scheduleAviso(nextAviso(stateRef.current, Date.now()));
    };
    const onVisibility = () =>
      document.visibilityState === "hidden" ? leave() : scheduleAviso(null);
    scheduleAviso(null);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", leave);
    };
  }, []);

  /** Proteção contra murchar ou acelerador, pagos com Notas Verdes. */
  const buyHelp = (pick: HelpPick) => {
    const now = Date.now();
    const res = apply((s) =>
      "protect" in pick ? buyProtection(s, pick.protect, now) : speedUp(s, pick.speed, now),
    );
    if (!res.ok) return;
    sfx.levelUp();
    setShopOpen(false);
    const msg =
      "protect" in pick
        ? `🛡️ Plantações protegidas até ${new Date(res.state.protect!.until).toLocaleString("pt-BR", { weekday: "short", hour: "2-digit", minute: "2-digit" })}.`
        : pick.speed === "plantas"
          ? `⚡ ${res.count} plantações adiantadas!`
          : `⚡ ${res.count} animais adiantados!`;
    toast.success(msg, { id: "aviso" });
  };

  /** Vai para a fazenda de um vizinho, ou volta para casa (null). */
  const visit = (id: VisitId | null) => {
    sfx.click();
    cancelModes();
    setTool("select");
    setShopOpen(false);
    setVisitingId(id);
  };
  const toggleVisit = () => visit(visitingId ? null : "ze");

  const toggleVisitRef = useRef(toggleVisit);
  toggleVisitRef.current = toggleVisit;

  const help = (pieceId: string, x: number, y: number) => {
    const res = apply((s) => helpNeighbor(s, pieceId, Date.now()));
    if (!res.ok) return;
    if (res.bonus) {
      sfx.levelUp();
      toast.success("As 5 ajudas da rodada! O Zé deixou um presente: moedas, XP e 1 Nota Verde.", {
        id: "presente",
        icon: ASSETS.i_presente_aberto.imageUrl ? (
          <img src={ASSETS.i_presente_aberto.imageUrl} alt="" className="size-6 object-contain" />
        ) : undefined,
      });
    } else {
      const piece = NEIGHBOR_FARM.find((p) => p.id === pieceId);
      if (piece && piece.kind !== "plot") sfx.animal(piece.kind);
      else sfx.water();
    }
    spawnGain(x, y, res.coins, res.xp, !!res.bonus);
  };

  const helpAmigo = (obj: FarmObject, x: number, y: number) => {
    if (!amigoVisitado) return;
    const res = apply((s) => helpFriend(s, amigoVisitado.id, obj, Date.now()));
    if (!res.ok) return;
    if (res.bonus) {
      sfx.levelUp();
      toast.success(`As 5 ajudas da rodada! Ganhou moedas, XP e 1 Nota Verde.`, { id: "presente" });
    } else if (obj.kind !== "plot") sfx.animal(obj.kind);
    else sfx.water();
    spawnGain(x, y, res.coins, res.xp, !!res.bonus);
  };

  const pickSeed = (id: CropId) => {
    if (tool === "semeadeira") {
      setShopOpen(false);
      setPlantTarget(null);
      setActiveSeed(id);
      sfx.buy();
      toast(`Semeadeira com ${CROPS[id].name}: toque nos canteiros arados.`, { id: "aviso" });
      return;
    }
    const target = plantTarget;
    setShopOpen(false);
    setPlantTarget(null);
    setPlacing(null);
    setMovingId(null);
    setTool("select");
    setActiveSeed(id);
    if (target) {
      if (apply((s) => plant(s, target, id, Date.now())).ok) sfx.plant();
    } else {
      sfx.buy();
      toast(`Clique nos canteiros arados para plantar ${CROPS[id].name}.`, { id: "aviso" });
    }
  };

  const pickStructure = (id: StructureId) => {
    sfx.buy();
    setShopOpen(false);
    setPlantTarget(null);
    cancelModes();
    setTool("select");
    setPlacing(id);
  };

  /** Liga ou desliga um visual especial (só os comprados aparecem de fato). */
  const switchLook = (id: string, on?: boolean) => {
    const cur = stateRef.current;
    if (!cur) return;
    if (on && cur.looks.includes(id)) return;
    const next = { ...cur, looks: toggleLook(cur.looks, id) };
    stateRef.current = next;
    setState(next);
    sfx.click();
  };

  /** Liga ou desliga só os efeitos (guardado com a fazenda).*/
  const toggleSound = () => {
    const cur = stateRef.current;
    if (!cur) return;
    const next = { ...cur, muted: !cur.muted };
    stateRef.current = next;
    setState(next);
    setMuted(next.muted);
    if (!next.muted) sfx.click();
  };

  /** Liga ou desliga a música e o som de fundo (guardado neste aparelho). */
  const toggleMusic = () => {
    const on = !musicOn;
    setMusicOn(on);
    setMusicOnState(on);
  };

  const reset = () => {
    clearGame();
    const fresh = newGame(Date.now());
    fresh.muted = stateRef.current?.muted ?? false;
    fresh.looks = stateRef.current?.looks ?? [];
    stateRef.current = fresh;
    setState(fresh);
    cancelModes();
    setTool("select");
    setSettingsOpen(false);
    toast("Fazenda reiniciada. Bom recomeço!", { id: "aviso" });
  };

  /** Lista das cópias automáticas, lida quando as Configurações abrem. */
  const backupList = useMemo(
    () =>
      settingsOpen
        ? listBackups("sitio").map((b) => ({
            at: b.at,
            reason: b.reason,
            level: parseSave(b.data)?.level ?? null,
          }))
        : [],
    [settingsOpen],
  );

  const restoreBackup = (index: number) => {
    const b = listBackups("sitio")[index];
    const loaded = b ? parseSave(b.data) : null;
    if (!loaded) {
      sfx.error();
      toast.error("Essa cópia não abriu.", { id: "aviso" });
      return;
    }
    backupCurrent("sitio", "antes-de-restaurar", Date.now());
    stateRef.current = loaded;
    setState(loaded);
    setMuted(loaded.muted);
    cancelModes();
    setTool("select");
    setSettingsOpen(false);
    toast.success("Fazenda restaurada da cópia automática!", { id: "aviso" });
  };

  const restore = async (file: File) => {
    const loaded = parseSave(await file.text());
    if (!loaded) {
      sfx.error();
      toast.error("Esse arquivo não é uma cópia válida da fazenda.", { id: "aviso" });
      return;
    }
    backupCurrent("sitio", "antes-de-restaurar", Date.now());
    stateRef.current = loaded;
    setState(loaded);
    setMuted(loaded.muted);
    cancelModes();
    setTool("select");
    setSettingsOpen(false);
    toast.success("Fazenda restaurada da cópia!", { id: "aviso" });
  };

  /** Muda só o tutorial do Fazioni (não conta como jogada). */
  const setGuide = (fn: (s: GameState) => GameState) => {
    const cur = stateRef.current;
    if (!cur) return;
    const next = fn(cur);
    stateRef.current = next;
    setState(next);
  };
  const skipTutorial = () => setGuide(skipGuide);
  const nextGuideStep = () => setGuide(advanceGuide);

  const claim = (missionId: string, x: number, y: number) => {
    const res = apply((s) => claimMission(s, missionId));
    if (res.ok) {
      sfx.mission();
      spawnGain(x, y, res.coins, res.xp);
    }
  };

  const deliver = (orderId: number, x: number, y: number) => {
    const res = apply((s) => deliverOrder(s, orderId));
    if (res.ok) {
      sfx.mission();
      spawnGain(x, y, res.coins, res.xp);
    }
  };

  const claimPrize = (id: string) => {
    const res = apply((s) => claimTrophy(s, id));
    if (!res.ok) return;
    sfx.mission();
    toast.success(`🏆 ${res.note ?? "Troféu resgatado!"} +${res.coins} moedas.`, { id: "trofeu" });
  };

  const sell = (good: GoodId) => {
    const res = apply((s) => sellGood(s, good));
    if (!res.ok) return;
    sfx.buy();
    toast.success(`Vendeu 1 ${GOODS[good].name.toLowerCase()}: +${res.coins} moedas.`, {
      id: "venda",
    });
  };

  const swap = (orderId: number) => {
    if (apply((s) => swapOrder(s, orderId)).ok) sfx.click();
  };

  const takeDaily = (x: number, y: number) => {
    const res = apply((s) => claimDaily(s, Date.now()));
    if (!res.ok) return;
    sfx.golden();
    spawnGain(x, y, res.coins, 0);
    setDailyOpen(false);
  };

  // Versão para portais: um vídeo opcional dobra o presente. Se o vídeo falhar, nada muda e
  // o presente normal continua lá.
  const rewarded = platform().rewarded;
  const takeDailyDouble =
    typeof rewarded === "function"
      ? async (x: number, y: number) => {
          const ok = await rewarded();
          if (!ok) {
            toast("O vídeo não carregou. Pegue o presente normal ou tente mais tarde.");
            return;
          }
          const res = apply((s) => claimDailyDouble(s, Date.now()));
          if (!res.ok) return;
          sfx.golden();
          spawnGain(x, y, res.coins, 0);
          toast.success("Presente em dobro!");
          setDailyOpen(false);
        }
      : undefined;

  // Atalhos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (shopOpen || settingsOpen || dailyOpen) return;
      if (e.key === "Escape") cancelModes();
      else if (e.key === "1") chooseTool("select");
      else if (e.key === "2") chooseTool("hoe");
      else if (e.key === "3") chooseTool("water");
      else if (e.key === "4") chooseTool("shovel");
      else if (e.key === "5") chooseTool("move");
      else if (e.key === "6") openShop("sementes", null);
      else if (e.key === "7") chooseMachine("trator");
      else if (e.key === "8") chooseMachine("semeadeira");
      else if (e.key === "9") chooseMachine("colheitadeira");
      else if (e.key.toLowerCase() === "v") toggleVisitRef.current();
      else if (e.key.toLowerCase() === "r") rotateMoving();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    cancelModes,
    chooseMachine,
    chooseTool,
    dailyOpen,
    openShop,
    rotateMoving,
    settingsOpen,
    shopOpen,
  ]);

  const movingObj = useMemo(
    () => (movingId && state ? (state.objects.find((o) => o.id === movingId) ?? null) : null),
    [movingId, state],
  );

  const ghost = useMemo<Ghost | null>(() => {
    if (placingStored) {
      const def = STRUCTURES[placingStored];
      return { w: def.w, h: def.h, ignoreId: null, assetKey: def.asset };
    }
    if (placing) {
      const def = STRUCTURES[placing];
      return { w: def.w, h: def.h, ignoreId: null, assetKey: def.asset };
    }
    if (tool === "move" && movingObj) {
      return { ...sizeOf(movingObj.kind), ignoreId: movingObj.id, assetKey: null };
    }
    if (tool === "hoe") return { w: 1, h: 1, ignoreId: null, assetKey: null };
    if (isMachine(tool)) {
      const span = state ? machineSpan(state, tool) : 2;
      return {
        w: span,
        h: span,
        ignoreId: null,
        // A máquina aparece, meio transparente, sobre os 4 quadrados que vai trabalhar.
        assetKey: tool,
        at: machineAt,
        check: (c: number, r: number) => {
          const cur = stateRef.current;
          if (!cur || (tool === "semeadeira" && !activeSeed)) return false;
          return machineTargets(cur, tool, c, r, Date.now()).length > 0;
        },
      };
    }
    return null;
  }, [activeSeed, machineAt, movingObj, placing, placingStored, state, tool]);

  if (!state) {
    return (
      <main className="sky-bg fixed inset-0 flex items-center justify-center">
        <p className="text-outline font-display text-2xl font-extrabold text-bar-foreground">
          Preparando a fazenda…
        </p>
      </main>
    );
  }

  const smallBtn =
    "glossy rounded-lg border-2 border-ink/40 px-2.5 py-1 font-display text-xs font-extrabold";

  /** Nível da construção, vagas da casa de bichos e o botão de evoluir (só na bolha fixada). */
  const houseInfo = (
    obj: FarmObject,
    pinned: boolean,
  ): { sub: string; extra: ReactNode } | null => {
    if (obj.kind === "plot" || !isLeveled(obj.kind)) return null;
    const lvl = `Nível ${levelOf(obj)}`;
    const home = isHouse(obj.kind)
      ? ` · ${slotsOf(obj)} vagas · bichos: ${headcount(state, obj.kind)} de ${capacity(state, obj.kind)}`
      : "";
    const working = obj.obra !== undefined && obj.obra > now;
    const next = nextLevel(obj);
    return {
      sub: lvl + home,
      extra:
        pinned && next ? (
          <button
            type="button"
            className={`${smallBtn} mt-2 inline-flex items-center gap-1 bg-accent text-accent-foreground`}
            onClick={() => {
              setUpgradeId(obj.id);
              setPopup(null);
            }}
          >
            {working
              ? `Em obra · ${formatTime(obj.obra! - now)}`
              : `Evoluir para o nível ${next.level}`}
          </button>
        ) : null,
    };
  };

  const renderBubble = (obj: FarmObject, pinned: boolean): ReactNode => {
    if (pinned && popup?.mode === "sell") {
      const isPlot = obj.kind === "plot";
      return (
        <Bubble
          title={
            isPlot ? "Remover plantação?" : `Vender ${STRUCTURES[obj.kind as StructureId].name}?`
          }
          sub={isPlot ? "A planta será perdida." : `Você recebe ${refundOf(obj)} moedas.`}
        >
          <div className="mt-2 flex justify-center gap-2">
            <button
              type="button"
              className={`${smallBtn} bg-destructive text-destructive-foreground`}
              onClick={() => {
                if (apply((s) => remove(s, obj.id)).ok) sfx.remove();
                setPopup(null);
              }}
            >
              {isPlot ? "Remover" : "Vender"}
            </button>
            <button
              type="button"
              className={`${smallBtn} bg-secondary text-secondary-foreground`}
              onClick={() => setPopup(null)}
            >
              Cancelar
            </button>
          </div>
        </Bubble>
      );
    }
    if (obj.kind === "plot") {
      if (!obj.crop || obj.plantedAt === null) {
        return <Bubble title="Canteiro arado" sub="Clique com a Seta para plantar" />;
      }
      const def = CROPS[obj.crop];
      const p = cropProgress(obj, now);
      const stage = stageOf(p);
      if (isWithered(obj, now, state)) {
        return (
          <Bubble title={`${def.name} murcho`} sub="Passou do ponto de colher.">
            {pinned && (
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  className={`${smallBtn} inline-flex items-center gap-1 bg-tool-hoe text-tool-foreground`}
                  onClick={() => {
                    if (apply((s) => clearWithered(s, obj.id, Date.now())).ok) sfx.sickle();
                    setPopup(null);
                  }}
                >
                  {ASSETS.i_foice.imageUrl && (
                    <img src={ASSETS.i_foice.imageUrl} alt="" className="size-4 object-contain" />
                  )}
                  Limpar com a foice
                </button>
                <button
                  type="button"
                  disabled={state.cash < reviveCost(obj)}
                  className={`${smallBtn} inline-flex items-center gap-1 bg-accent text-accent-foreground disabled:opacity-50`}
                  onClick={() => {
                    if (apply((s) => revive(s, obj.id, Date.now())).ok) {
                      sfx.mission();
                      setNow(Date.now());
                      setPopup(null);
                    }
                  }}
                >
                  Reviver · {reviveCost(obj)} <CashIcon className="h-3 w-4" />
                </button>
              </div>
            )}
          </Bubble>
        );
      }
      if (stage === 4) {
        const wither = (witherAt(obj, state) ?? now) - now;
        return (
          <Bubble
            title={def.name}
            sub={`Pronto para colher! Murcha em ${formatTime(wither)}`}
            progress={1}
          />
        );
      }
      const left = obj.plantedAt + def.growMs - now;
      const speedup = Math.round(waterSpeedup(state) * 100);
      return (
        <Bubble
          title={def.name}
          sub={`${STAGE_LABELS[stage]} · faltam ${formatTime(left)}${obj.watered ? " · regada" : ""}`}
          progress={p}
        >
          {pinned && !obj.watered && (
            <button
              type="button"
              className={`${smallBtn} mt-2 mr-1 inline-flex items-center gap-1 bg-tool-water text-tool-foreground`}
              onClick={() => {
                if (apply((s) => water(s, obj.id, Date.now())).ok) {
                  sfx.water();
                  setNow(Date.now());
                  setPopup(null);
                }
              }}
            >
              {ASSETS.i_regador.imageUrl && (
                <img src={ASSETS.i_regador.imageUrl} alt="" className="size-4 object-contain" />
              )}
              Regar · {speedup}% mais rápido
            </button>
          )}
          {pinned && (
            <button
              type="button"
              disabled={state.cash < boostCost(obj, now)}
              className={`${smallBtn} mt-2 inline-flex items-center gap-1 bg-accent text-accent-foreground disabled:opacity-50`}
              onClick={() => {
                if (apply((s) => boost(s, obj.id, Date.now())).ok) {
                  sfx.mission();
                  setNow(Date.now());
                  setPopup(null);
                }
              }}
            >
              {ASSETS.i_raio.imageUrl && (
                <img src={ASSETS.i_raio.imageUrl} alt="" className="size-4 object-contain" />
              )}
              Adubar agora · {boostCost(obj, now)} <CashIcon className="h-3 w-4" />
            </button>
          )}
        </Bubble>
      );
    }
    const def = STRUCTURES[obj.kind];
    const produce = produceOf(obj.kind);
    const status = fxStatus(state, obj);
    if (produce && obj.lastCollect !== null) {
      const p = produceProgress(obj, now);
      const left = obj.lastCollect + cycleMs(obj) - now;
      const shelter = SHELTERS[obj.kind];
      const inside = shelter
        ? `${obj.housed?.length ?? 0}/${shelter.slots} guardados · toque para abrir · `
        : "";
      // Tempo completo, mas a coleta não funcionaria agora: diz o que falta em vez de "pronto".
      const blocked = p >= 1 && !canCollect(state, obj, now);
      const pantry = extrasOf(state).pantry;
      const waiting =
        obj.kind === "casa"
          ? `Precisa de ${CAKE_NEEDS.farinha} farinha e ${CAKE_NEEDS.ovo} ovos na despensa (tem ${pantry.farinha} farinha e ${pantry.ovo} ovos). A farinha vem do Moinho.`
          : obj.kind === "poco"
            ? "Pronto, mas nenhum canteiro perto precisa de água agora."
            : `${produce.label}: esperando.`;
      const info = houseInfo(obj, pinned);
      return (
        <Bubble
          title={def.name}
          sub={
            (info ? `Nível ${levelOf(obj)} · ` : "") +
            inside +
            (blocked
              ? waiting
              : p >= 1
                ? `${produce.label}: pronto! Toque para coletar`
                : `${produce.label} · Faltam ${formatTime(left)}`) +
            (status && !(blocked && obj.kind === "casa") ? ` · ${status}` : "")
          }
          progress={p}
        >
          {info?.extra}
        </Bubble>
      );
    }
    const home = houseInfo(obj, pinned);
    return (
      <Bubble
        title={def.name}
        sub={
          home ? `${home.sub}${status ? ` · ${status}` : ""}` : (status ?? describeItem(obj.kind))
        }
      >
        {home?.extra}
      </Bubble>
    );
  };

  let hint: ReactNode = null;
  if (placingStored) {
    hint = (
      <>
        Colocando do baú: <strong>{STRUCTURES[placingStored].name}</strong> (
        {storedOf(state).filter((o) => o.kind === placingStored).length} guardados) — toque no
        terreno
      </>
    );
  } else if (tool === "store") {
    hint = <>Toque nos itens do terreno para guardar no baú</>;
  } else if (placing) {
    hint = (
      <>
        Colocando: <strong>{STRUCTURES[placing].name}</strong> ({STRUCTURES[placing].cost} moedas) —
        clique no terreno
      </>
    );
  } else if (tool === "move") {
    hint = movingObj ? (
      <>
        Clique em um espaço livre para mover
        <button
          type="button"
          onClick={rotateMoving}
          className={`${smallBtn} ml-1 inline-flex items-center gap-1 bg-tool-move text-tool-foreground`}
        >
          <RotateCw className="size-3.5" /> Girar
        </button>
        {movingObj.kind !== "plot" && (
          <button
            type="button"
            onClick={() => {
              if (apply((s) => store(s, movingObj.id)).ok) {
                sfx.remove();
                setMovingId(null);
              }
            }}
            className={`${smallBtn} ml-1 bg-[#c98a3a] text-white`}
          >
            Guardar no baú
          </button>
        )}
      </>
    ) : (
      <>Clique em um objeto para mover ou girar</>
    );
  } else if (tool === "hoe") {
    hint = <>Clique na grama para arar ({PLOW_COST} moedas por canteiro)</>;
  } else if (isMachine(tool)) {
    const def = MACHINES[tool];
    hint = (
      <>
        <strong>{def.name}</strong>
        {tool === "semeadeira" && activeSeed ? ` com ${CROPS[activeSeed].name}` : ""}: {def.action}{" "}
        4 canteiros por 1 ⛽.{" "}
        {coarse ? "Toque para ver a área e toque de novo para usar." : "Clique na área destacada."}
        {tool === "semeadeira" && (
          <button
            type="button"
            onClick={() => openShop("sementes", null)}
            className={`${smallBtn} ml-1 bg-tool-shop text-tool-foreground`}
          >
            {activeSeed ? "Trocar semente" : "Escolher semente"}
          </button>
        )}
      </>
    );
  } else if (tool === "water") {
    hint = (
      <>
        Toque ou deslize pelas plantas para regar: crescem {Math.round(waterSpeedup(state) * 100)}%
        mais rápido
      </>
    );
  } else if (tool === "shovel") {
    hint = <>Clique em um canteiro ou objeto para remover</>;
  } else if (activeSeed) {
    hint = (
      <>
        Plantando: <strong>{CROPS[activeSeed].name}</strong> ({CROPS[activeSeed].cost} moedas) —
        toque ou deslize pelos canteiros
      </>
    );
  }
  const guideIdx = guideStepIndex(state);
  const guideStep = guideIdx === null ? null : GUIDE_STEPS[guideIdx]!;
  const canCancel =
    !!placing ||
    !!placingStored ||
    tool === "store" ||
    !!movingObj ||
    isMachine(tool) ||
    (tool === "select" && !!activeSeed);

  const giftReady = canClaimDaily(state, now);
  const missionsBadge =
    MISSIONS.filter((m) => !state.claimed.includes(m.id))
      .slice(0, VISIBLE_MISSIONS)
      .filter((m) => m.progress(state.stats) >= m.goal).length +
    state.orders.filter((o) => orderReady(o, state)).length;
  // O relógio do jogo pode estar até meio segundo atrás da última colheita.
  const comboActive = now - state.comboAt <= COMBO_WINDOW_MS;

  return (
    <main className="jungle-bg fixed inset-0 overflow-hidden">
      {visitingId === "fazioni" ? (
        <FazioniFarmView now={now} engine={engine} />
      ) : amigoVisitado ? (
        <FriendFarmView
          amigo={amigoVisitado}
          state={state}
          now={now}
          onHelp={helpAmigo}
          onChat={() => {
            setChatId(amigoVisitado.id);
            setFriendsOpen(true);
          }}
        />
      ) : visitingId === "ze" ? (
        <NeighborView state={state} now={now} onHelp={help} engine={engine} />
      ) : (
        <IsoMap
          onFishing={openFishing}
          engine={engine}
          onEngineError={() => setEngine("dom")}
          classicHud={classicHud}
          hudHidden={hudHidden}
          onToggleHud={() => setHudHidden((h) => !h)}
          state={state}
          now={now}
          ghost={ghost}
          selectedId={movingId}
          pinnedId={popup?.id ?? null}
          pickSprites={
            !placing &&
            !placingStored &&
            tool !== "hoe" &&
            !isMachine(tool) &&
            !(tool === "move" && !!movingId)
          }
          onTileClick={handleTile}
          canSweep={canSweep}
          onSweep={sweep}
          renderBubble={renderBubble}
          looks={activeLooks(state.looks, specials.owned)}
        />
      )}

      {!(classicHud && hudHidden) && (
        <TopBar
          state={state}
          visiting={visiting}
          visitName={
            amigoVisitado
              ? `Fazenda de ${amigoVisitado.nome}`
              : visitingId === "fazioni"
                ? "Fazenda do Fazioni"
                : "Fazenda do Zé"
          }
          fuel={fuelNow(state, now).fuel}
          fuelNextMs={fuelNextIn(state, now)}
          onSettings={() => {
            setSettingsOpen(true);
            sfx.open();
          }}
          onToggleSound={toggleSound}
          musicOn={musicOn}
          onToggleMusic={toggleMusic}
          onTrophies={() => {
            setTrophiesOpen(true);
            sfx.open();
          }}
          onHelp={() => setHelpOpen(true)}
          trophyBadge={trophiesReady(state)}
          classic={classicHud}
        >
          {!visiting && (
            <MissionsPanel
              state={state}
              onClaim={claim}
              onDeliver={deliver}
              onSwap={swap}
              onSell={sell}
              open={missionsOpen}
              onOpenChange={setMissionsOpen}
              tab={missionsTab}
              onTabChange={setMissionsTab}
            />
          )}
        </TopBar>
      )}
      {comboActive && <ComboMeter combo={state.combo} comboAt={state.comboAt} />}

      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(158px+env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-1.5 px-2 sm:bottom-[204px]">
        {saveFailed && (
          <div
            role="alert"
            className="pointer-events-auto max-w-sm rounded-2xl border-2 border-wood-dark bg-destructive px-3 py-1.5 text-center text-xs font-bold text-destructive-foreground shadow-lg sm:text-sm"
          >
            Este navegador não está deixando salvar. Guarde uma cópia nas Configurações para não
            perder a fazenda.
          </div>
        )}
        {guideStep && guideIdx !== null && !placing && !visiting && (
          <FazioniGuide
            face={guideStep.face}
            text={guideStep.text}
            step={guideIdx + 1}
            total={GUIDE_STEPS.length}
            button={guideStep.button}
            onNext={nextGuideStep}
            onSkip={skipTutorial}
          />
        )}
        {hint && !visiting && (
          <div
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-wood-dark bg-card px-3 py-1 text-xs font-bold shadow-lg sm:text-sm"
          >
            <span>{hint}</span>
            {canCancel && (
              <button
                type="button"
                aria-label="Cancelar"
                onClick={cancelModes}
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-destructive hover:text-destructive-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {!(classicHud && hudHidden) && (
        <BottomHud
          classic={classicHud}
          tool={tool}
          shopOpen={shopOpen}
          visiting={visiting}
          visitingId={visitingId}
          level={state.level}
          fuel={fuelNow(state, now).fuel}
          fuelMax={fuelMax(state.level)}
          fuelNextMs={fuelNextIn(state, now)}
          friends={[
            { id: "voce", name: "Você", level: state.level, points: state.xp, art: "casa" },
            ...FRIENDS.slice(0, 2),
            ...amigos.amigos
              .filter((a) => a.estado === "amigo")
              .map((a) => ({
                id: `amigo:${a.id}`,
                name: a.nome,
                level: a.nivel ?? 1,
                points: a.xp ?? 0,
                emoji: "🧑‍🌾",
                badge: a.naoLidas,
              })),
            // Sem banco (versão para portais) não há amigos de verdade.
            ...(cloudConfigured
              ? [
                  {
                    id: "amigos",
                    name: "Amigos",
                    level: 0,
                    points: 0,
                    emoji: "➕",
                    badge:
                      amigos.amigos.filter((a) => a.estado === "pedido").length +
                      amigos.amigos.reduce((n, a) => n + a.naoLidas, 0),
                  },
                ]
              : []),
            ...FRIENDS.slice(2),
          ]}
          missionsOpen={missionsOpen}
          missionsBadge={missionsBadge}
          ordersBadge={state.orders.filter((o) => orderReady(o, state)).length}
          onBarn={() => {
            sfx.click();
            if (missionsOpen && missionsTab === "pedidos") setMissionsOpen(false);
            else {
              setMissionsTab("pedidos");
              setMissionsOpen(true);
            }
          }}
          giftReady={giftReady}
          attention={guideStep?.tool && !placing && guideStep.tool !== tool ? guideStep.tool : null}
          onTool={chooseTool}
          onMachine={chooseMachine}
          inventoryOpen={inventoryOpen}
          inventoryCount={storedOf(state).length}
          onInventory={() => {
            sfx.click();
            setInventoryOpen(true);
          }}
          onShop={() => {
            sfx.click();
            openShop(shopTab, null);
          }}
          onMissions={() => {
            sfx.click();
            setMissionsOpen((o) => !o);
          }}
          onGift={() => {
            sfx.click();
            setDailyOpen(true);
          }}
          onFriend={(id) => {
            if (id === "voce") {
              if (visiting) visit(null);
            } else if (id === "ze" || id === "fazioni" || id.startsWith("amigo:")) {
              if (visitingId !== id) visit(id as VisitId);
            } else if (id === "amigos") {
              sfx.open();
              setFriendsOpen(true);
            } else {
              sfx.click();
              const f = FRIENDS.find((x) => x.id === id);
              toast(
                `A fazenda de ${f?.name ?? "um vizinho"} ainda não abre para visitas. O Zé está esperando!`,
                {
                  id: "aviso",
                },
              );
            }
          }}
        />
      )}

      {/* Espera a sequência acabar para não cobrir a colheita no meio do deslize. */}
      {levelUp !== null && !comboActive && (
        <LevelUpBanner key={levelUp} level={levelUp} onClose={closeLevelUp} />
      )}

      <ShopDialog
        open={shopOpen}
        onOpenChange={(o) => {
          setShopOpen(o);
          if (!o) setPlantTarget(null);
        }}
        tab={shopTab}
        onTabChange={setShopTab}
        state={state}
        plantMode={!!plantTarget}
        onPickSeed={pickSeed}
        onPickStructure={pickStructure}
        onBuyExpansion={expand}
        onBuyHelp={buyHelp}
        specials={{
          owned: specials.owned,
          looks: state.looks,
          signedIn: specials.signedIn,
          payEnabled: specials.payEnabled,
          onBuy: (id) => void specials.buy(id),
          onToggle: (id) => switchLook(id),
        }}
      />
      <PixDialog pix={specials.pix} onClose={specials.close} onUse={(id) => switchLook(id, true)} />
      <FriendsDialog
        open={friendsOpen}
        onOpenChange={(o) => {
          setFriendsOpen(o);
          if (o) return;
          setChatId(null);
          setConvite(null);
          sessionStorage.removeItem(CONVITE);
        }}
        logado={logado}
        amigos={amigos}
        codigoInicial={convite}
        chatId={chatId}
        onChat={setChatId}
        onVisit={(a) => {
          setFriendsOpen(false);
          sessionStorage.removeItem(CONVITE);
          visit(`amigo:${a.id}`);
        }}
      />
      {platform().id === "web" && (
        <AvisoConvite
          ready={
            guideIdx === null &&
            !visiting &&
            !dailyOpen &&
            !shopOpen &&
            !settingsOpen &&
            !helpOpen &&
            !friendsOpen &&
            !trophiesOpen &&
            !inventoryOpen
          }
        />
      )}
      <DailyDialog
        open={dailyOpen}
        onOpenChange={setDailyOpen}
        count={state.dailyCount}
        available={giftReady}
        onClaim={takeDaily}
        onClaimDouble={takeDailyDouble}
        adblock={rewarded === "adblock"}
      />
      <HowToPlayDialog
        open={helpOpen}
        onOpenChange={setHelpOpen}
        onRestartTutorial={() => setGuide(restartGuide)}
      />
      <TrophyWall
        state={state}
        open={trophiesOpen}
        onOpenChange={setTrophiesOpen}
        onClaim={claimPrize}
      />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        muted={state.muted}
        onToggleSound={toggleSound}
        musicOn={musicOn}
        onToggleMusic={toggleMusic}
        animatedMap={engine === "phaser"}
        onToggleAnimatedMap={() => pickEngine(engine === "phaser" ? "dom" : "phaser")}
        onReset={reset}
        onBackup={() => void deliverBackup(state)}
        onRestore={(file) => void restore(file)}
        backups={backupList}
        onRestoreBackup={restoreBackup}
        language={platform().language}
      />
      <InventoryDialog
        open={inventoryOpen}
        state={state}
        onOpenChange={setInventoryOpen}
        onStoreMode={() => {
          setInventoryOpen(false);
          chooseTool("store");
        }}
        onPlace={(kind) => {
          setInventoryOpen(false);
          cancelModes();
          setPlacingStored(kind);
        }}
      />
      <ShelterDialog
        state={state}
        shelterId={shelterId}
        now={now}
        onClose={() => setShelterId(null)}
        onHouse={(animalId) => {
          if (shelterId && apply((s) => houseAnimal(s, shelterId, animalId, Date.now())).ok)
            sfx.animal(state.objects.find((o) => o.id === animalId)?.kind ?? "");
        }}
        onHouseAll={() => {
          if (!shelterId) return;
          const cur = stateRef.current;
          const shelter = cur?.objects.find((o) => o.id === shelterId);
          const def = shelter && shelter.kind !== "plot" ? SHELTERS[shelter.kind] : undefined;
          if (!cur || !shelter || !def) return;
          const ids = cur.objects
            .filter((o) => o.kind !== "plot" && def.accepts.includes(o.kind))
            .slice(0, def.slots - (shelter.housed?.length ?? 0))
            .map((o) => o.id);
          const res = apply((s) =>
            ids.reduce<Result>(
              (acc, id) => (acc.ok ? houseAnimal(acc.state, shelterId, id, Date.now()) : acc),
              { ok: true, state: s, coins: 0, xp: 0, leveledTo: null },
            ),
          );
          if (res.ok) sfx.place();
        }}
        onRelease={(slot) => {
          if (shelterId && apply((s) => releaseAnimal(s, shelterId, slot, Date.now())).ok)
            sfx.place();
        }}
        onCollect={(x, y) => {
          const shelter = stateRef.current?.objects.find((o) => o.id === shelterId);
          if (shelter) gather(shelter, x, y);
        }}
        onUpgrade={() => {
          setUpgradeId(shelterId);
          setShelterId(null);
        }}
      />
      <EstufaDialog
        state={state}
        estufaId={estufaId}
        now={now}
        onClose={() => setEstufaId(null)}
        onStart={(a, b) => {
          if (estufaId && apply((s) => startCross(s, estufaId, a, b, Date.now())).ok) sfx.plant();
        }}
        onUpgrade={() => {
          setUpgradeId(estufaId);
          setEstufaId(null);
        }}
        onCollect={(x, y) => {
          const estufa = stateRef.current?.objects.find((o) => o.id === estufaId);
          if (estufa) gather(estufa, x, y);
        }}
      />
      {fishing && (
        <PescariaDialog
          state={state}
          now={now}
          onClose={() => setFishing(false)}
          tema={(activeLooks(state.looks, specials.owned).theme?.id as PescaTema) ?? "normal"}
          onCast={(baits) => apply((s) => castLine(s, Date.now(), baits)).ok}
          onLand={(fish) => apply((s) => landFish(s, fish))}
        />
      )}
      <UpgradeDialog
        state={state}
        objectId={upgradeId}
        now={now}
        onClose={() => setUpgradeId(null)}
        onUpgrade={() => {
          if (upgradeId && apply((s) => upgrade(s, upgradeId, Date.now())).ok) sfx.place();
        }}
        onGoTo={(kind) => {
          // Atalho de "Necessidades para evoluir": abre a construção que falta (a de maior
          // nível) ou, se ainda não existe no sítio, a aba da loja onde ela é vendida.
          const have = state.objects
            .filter((o) => o.kind === kind)
            .sort((a, b) => levelOf(b) - levelOf(a))[0];
          if (have) {
            sfx.open();
            setUpgradeId(have.id);
          } else {
            setUpgradeId(null);
            const def = STRUCTURES[kind];
            openShop(def.shop ?? def.tab, null);
          }
        }}
        onFinish={() => {
          if (upgradeId && apply((s) => finishWork(s, upgradeId, Date.now())).ok) {
            sfx.levelUp();
            setNow(Date.now());
          }
        }}
      />
      <Floaters items={fx} onDone={removeFx} />
    </main>
  );
}
