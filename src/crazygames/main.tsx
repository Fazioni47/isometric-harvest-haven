import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles.css";
import { FarmGame } from "@/components/game/FarmGame";
import { Toaster } from "@/components/ui/sonner";
import { setForcedMute } from "@/game/audio";
import { setPlatform } from "@/game/platform";
import { currentLanguage, pickLanguage, setLanguage, startTranslator, type Lang } from "./i18n";
import { syncSave } from "./save";
import { playAd, startSdk, type CrazySdk } from "./sdk";

const LANG_KEY = "sitio-idioma";

/** Para a fazenda: nada de rolar a página com as setas, o espaço ou a rodinha do mouse. */
function lockPage() {
  window.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", " "].includes(e.key)) {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      e.preventDefault();
    }
  });
}

/** Avisa o portal quando o jogador está jogando e quando abriu uma janela (loja, menu...). */
function watchMenus(sdk: CrazySdk) {
  let playing = false;
  const update = () => {
    const menu = document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
    if (menu && playing) {
      playing = false;
      sdk.game.gameplayStop();
    } else if (!menu && !playing && !adOn) {
      playing = true;
      sdk.game.gameplayStart();
    }
  };
  new MutationObserver(update).observe(document.body, { childList: true, subtree: true });
  update();
  return {
    pause: () => {
      if (playing) {
        playing = false;
        sdk.game.gameplayStop();
      }
    },
    resume: update,
  };
}

let adOn = false;

async function boot() {
  const sdk = await startSdk();
  sdk?.game.loadingStart();
  if (sdk) syncSave(sdk.data);

  const lang = pickLanguage(localStorage.getItem(LANG_KEY), sdk?.user.systemInfo?.locale);
  startTranslator(lang);

  // Som: o "silenciar" do portal vence o botão de som do jogo.
  let portalMute = !!sdk?.game.settings.muteAudio;
  const applyMute = () => setForcedMute(portalMute || adOn);
  applyMute();
  sdk?.game.addSettingsChangeListener((s) => {
    portalMute = !!s.muteAudio;
    applyMute();
  });

  let menus: ReturnType<typeof watchMenus> | null = null;
  const adHooks = {
    started: () => {
      adOn = true;
      applyMute();
      menus?.pause();
    },
    ended: () => {
      adOn = false;
      applyMute();
      menus?.resume();
    },
  };
  const adblock = sdk ? await sdk.ad.hasAdblock().catch(() => false) : false;

  const renderLanguage = (value: Lang) => ({
    value,
    options: [
      { value: "en", label: "English" },
      { value: "pt", label: "Português" },
    ],
    set: (next: string) => {
      const l: Lang = next === "pt" ? "pt" : "en";
      localStorage.setItem(LANG_KEY, l);
      setLanguage(l);
      setPlatform({ language: renderLanguage(l) });
    },
  });

  setPlatform({
    id: "crazygames",
    paidExtras: false,
    language: renderLanguage(currentLanguage()),
    levelBreak: async (level) => {
      if (!sdk) return;
      // A cada 5 níveis o portal comemora junto; o anúncio só vem em pausas como esta.
      if (level % 5 === 0) sdk.game.happytime();
      await playAd(sdk, "midgame", adHooks);
    },
    rewarded: !sdk ? null : adblock ? "adblock" : () => playAd(sdk, "rewarded", adHooks),
  });

  lockPage();
  const root = document.getElementById("root")!;
  createRoot(root).render(
    <StrictMode>
      <div className="fixed inset-0 overflow-hidden bg-[#6c893b]">
        <FarmGame engine="phaser" itemFx classicHud />
      </div>
      <Toaster position="top-center" offset={84} />
    </StrictMode>,
  );

  // Carregado quando o mapa aparece (ou depois de um tempo, para não travar o portal).
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      obs.disconnect();
      resolve();
    };
    const obs = new MutationObserver(() => {
      if (root.querySelector("canvas, [data-testid='mapa']")) done();
    });
    obs.observe(root, { childList: true, subtree: true });
    const timer = setTimeout(done, 4000);
  });
  if (sdk) {
    sdk.game.loadingStop();
    menus = watchMenus(sdk);
  }
}

void boot();
