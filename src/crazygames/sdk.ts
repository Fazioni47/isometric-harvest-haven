/**
 * O pedaço do SDK do CrazyGames (v3) que o Sítio usa. O script vem do index.html da versão
 * para o portal; fora do CrazyGames ele não existe ou responde "disabled", e o jogo segue
 * sem anúncios e salvando só no aparelho.
 */
export interface AdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: { code?: string; message?: string }) => void;
}

export interface CrazySdk {
  init: () => Promise<void>;
  environment: "local" | "crazygames" | "disabled";
  game: {
    loadingStart: () => void;
    loadingStop: () => void;
    gameplayStart: () => void;
    gameplayStop: () => void;
    happytime: () => void;
    settings: { muteAudio?: boolean };
    addSettingsChangeListener: (fn: (s: { muteAudio?: boolean }) => void) => void;
  };
  ad: {
    requestAd: (type: "midgame" | "rewarded", callbacks: AdCallbacks) => void;
    hasAdblock: () => Promise<boolean>;
  };
  data: {
    getItem: (key: string) => string | null;
    setItem: (key: string, value: string) => void;
    removeItem: (key: string) => void;
  };
  user: { systemInfo?: { locale?: string } };
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CrazySdk };
  }
}

/** Liga o SDK; devolve null quando o jogo não está dentro do CrazyGames (ou no teste local). */
export async function startSdk(): Promise<CrazySdk | null> {
  const sdk = typeof window === "undefined" ? undefined : window.CrazyGames?.SDK;
  if (!sdk) return null;
  try {
    await sdk.init();
  } catch {
    return null;
  }
  return sdk.environment === "crazygames" || sdk.environment === "local" ? sdk : null;
}

/** Pede um anúncio e espera ele acabar (ou falhar). Devolve true se o vídeo foi até o fim. */
export function playAd(
  sdk: CrazySdk,
  type: "midgame" | "rewarded",
  hooks: { started: () => void; ended: () => void },
): Promise<boolean> {
  return new Promise((resolve) => {
    let started = false;
    const end = (ok: boolean) => {
      if (started) hooks.ended();
      resolve(ok);
    };
    try {
      sdk.ad.requestAd(type, {
        adStarted: () => {
          started = true;
          hooks.started();
        },
        adFinished: () => end(true),
        adError: () => end(false),
      });
    } catch {
      end(false);
    }
  });
}
