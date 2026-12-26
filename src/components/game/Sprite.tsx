import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { TILE_W } from "@/game/iso";
import { PlaceholderArt } from "./PlaceholderArt";

interface SpriteProps {
  assetKey: AssetKey;
  /** Quantos quadrados de largura o objeto ocupa (1 ou 2). */
  tiles?: number;
  flip?: boolean;
}

const EMOJI_BASE = 42;

/**
 * Renderizador único de visuais: se houver `imageUrl` no assetsConfig desenha o
 * sprite; caso contrário desenha o visual provisório. A base do desenho fica
 * apoiada na ponta de baixo do losango ocupado.
 */
export function Sprite({ assetKey, tiles = 1, flip = false }: SpriteProps) {
  const asset = ASSETS[assetKey];
  const transform = `translateY(${asset.offsetY}px) scaleX(${flip ? -1 : 1})`;
  const width = TILE_W * tiles * asset.scale;

  if (asset.imageUrl) {
    return (
      <img
        src={asset.imageUrl}
        alt=""
        draggable={false}
        className="block max-w-none select-none"
        style={{ width, height: "auto", transform }}
      />
    );
  }

  if (asset.fallbackShape) {
    return (
      <div className="relative" style={{ width, transform }}>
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
      style={{ fontSize: size, transform }}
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
