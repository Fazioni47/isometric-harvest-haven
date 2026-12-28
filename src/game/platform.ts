/**
 * Onde o jogo está rodando. No site (sitiopedevento.online) tudo fica como sempre; a versão
 * para portais de jogos (CrazyGames) troca estas peças antes de abrir a fazenda.
 */
export interface Platform {
  id: "web" | "crazygames";
  /** Itens especiais pagos em reais pelo Pix. Só no site. */
  paidExtras: boolean;
  /** Pausa natural do jogo (o banner de nível fechou): o portal pode mostrar um anúncio. */
  levelBreak: (level: number) => Promise<void>;
  /**
   * Vídeo opcional que dobra o presente do dia. "adblock" quando o bloqueador de anúncios
   * impede o vídeo; null quando não existe (no site).
   */
  rewarded: null | "adblock" | (() => Promise<boolean>);
  /** Troca de idioma nas Configurações; null no site, que é só em português. */
  language: null | {
    value: string;
    options: { value: string; label: string }[];
    set: (value: string) => void;
  };
}

const WEB: Platform = {
  id: "web",
  paidExtras: true,
  levelBreak: async () => {},
  rewarded: null,
  language: null,
};

let current: Platform = WEB;

export const platform = (): Platform => current;

export function setPlatform(next: Partial<Platform>): void {
  current = { ...current, ...next };
}
