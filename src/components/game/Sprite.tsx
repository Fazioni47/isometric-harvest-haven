import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { TILE_W } from "@/game/iso";
import { PlaceholderArt } from "./PlaceholderArt";

interface SpriteProps {
  assetKey: AssetKey;
  /** Quantos quadrados de largura o objeto ocupa (1 ou 2). */
  tiles?: number;
  flip?: boolean;
  /**
   * Planta no canteiro: esconde o bloco de terra por baixo do losango, para o canteiro parecer
   * cavado no gramado. Só vale para as artes novas, que são desenhadas sobre um quadrado.
   */
  sunken?: boolean;
  /** Filtro de cor dos itens especiais (ex.: celeiro azul, vaca dourada). */
  tint?: string | undefined;
  /** Luz do jogo: escurece aos poucos para baixo e para a direita (ver LIGHT no IsoMap). */
  lit?: boolean;
}

/** Degradê da luz do alto à esquerda, aplicado só onde a arte tem pintura (máscara). */
function lightOverlay(url: string, flip: boolean) {
  // No desenho espelhado o degradê também espelha: 225° vira 135° na tela.
  const angle = flip ? 225 : 135;
  return {
    background: `linear-gradient(${angle}deg, rgba(255,244,214,0.14) 0%, rgba(255,244,214,0) 32%, rgba(24,20,50,0) 42%, rgba(24,20,50,0.24) 100%)`,
    WebkitMaskImage: `url(${url})`,
    maskImage: `url(${url})`,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
  } as const;
}

const EMOJI_BASE = 42;

/** Recorte que deixa só o que fica acima da metade de baixo do losango (sem as laterais de terra). */
function sunkenClip(offsetY: number, tiles: number): string {
  const yb = `calc(100% - ${offsetY}px)`;
  const yc = `calc(100% - ${offsetY + 24 * tiles}px)`;
  const hw = 48 * tiles;
  return `polygon(0 0, 100% 0, 100% ${yc}, calc(50% + ${hw}px) ${yc}, 50% ${yb}, calc(50% - ${hw}px) ${yc}, 0 ${yc})`;
}

/**
 * Renderizador único de visuais: se houver `imageUrl` no assetsConfig desenha o
 * sprite; caso contrário desenha o visual provisório. A base do desenho fica
 * apoiada na ponta de baixo do losango ocupado.
 */
export function Sprite({
  assetKey,
  tiles = 1,
  flip = false,
  sunken = false,
  tint,
  lit = false,
}: SpriteProps) {
  const color = tint ? { filter: tint } : {};
  const asset = ASSETS[assetKey];
  const transform = `translateY(${asset.offsetY}px) scaleX(${flip ? -1 : 1})`;
  const width = TILE_W * tiles * asset.scale;

  // A máscara precisa de imagem do próprio site (as artes antigas vêm de outro endereço).
  if (asset.imageUrl && lit && asset.imageUrl.startsWith("/sitio-arte/")) {
    return (
      <div className="relative" style={{ width, transform, ...color }}>
        <img
          src={asset.imageUrl}
          alt=""
          draggable={false}
          className="block max-w-none select-none"
          style={{ width, height: "auto" }}
        />
        <div className="absolute inset-0" style={lightOverlay(asset.imageUrl, flip)} />
      </div>
    );
  }

  if (asset.imageUrl) {
    return (
      <img
        src={asset.imageUrl}
        alt=""
        draggable={false}
        className="block max-w-none select-none"
        style={{
          width,
          height: "auto",
          transform,
          ...color,
          ...(sunken && asset.imageUrl.startsWith("/sitio-arte/")
            ? { clipPath: sunkenClip(asset.offsetY, tiles) }
            : {}),
        }}
      />
    );
  }

  if (asset.fallbackShape) {
    return (
      <div className="relative" style={{ width, transform, ...color }}>
        <PlaceholderArt shape={asset.fallbackShape} />
        {asset.fallbackBadge && (
          <span className="absolute left-1/2 top-0 -translate-x-1/2 text-[34px] leading-none">
            {asset.fallbackBadge}
          </span>
        )}
      </div>
    );
  }

  const size = EMOJI_BASE * tiles * asset.scale;
  return (
    <span
      className="relative block select-none whitespace-nowrap leading-none"
      style={{ fontSize: size, transform, ...color }}
    >
      {asset.fallbackEmoji}
      {asset.fallbackBadge && (
        <span className="absolute right-0 top-[18%] leading-none" style={{ fontSize: size * 0.38 }}>
          {asset.fallbackBadge}
        </span>
      )}
    </span>
  );
}
