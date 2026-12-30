import { useEffect, useState } from "react";
import { ASSETS, type AssetKey } from "@/config/assetsConfig";
import { Sprite } from "./Sprite";

const trimmed = new Map<string, Promise<string>>();

/** Recorta a margem transparente de uma imagem (uma vez por endereço). */
function trimTransparent(url: string): Promise<string> {
  let job = trimmed.get(url);
  if (!job) {
    job = new Promise<string>((resolve) => {
      if (typeof document === "undefined") return resolve(url);
      const im = new Image();
      im.onerror = () => resolve(url);
      im.onload = () => {
        try {
          const w = im.naturalWidth;
          const h = im.naturalHeight;
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          if (!ctx || !w || !h) return resolve(url);
          ctx.drawImage(im, 0, 0);
          const px = ctx.getImageData(0, 0, w, h).data;
          let x0 = w;
          let y0 = h;
          let x1 = -1;
          let y1 = -1;
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++)
              if ((px[(y * w + x) * 4 + 3] ?? 0) > 12) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
              }
          if (x1 < 0 || (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1)) return resolve(url);
          const out = document.createElement("canvas");
          out.width = x1 - x0 + 1;
          out.height = y1 - y0 + 1;
          out.getContext("2d")?.drawImage(c, -x0, -y0);
          resolve(out.toDataURL("image/png"));
        } catch {
          resolve(url);
        }
      };
      im.src = url;
    });
    trimmed.set(url, job);
  }
  return job;
}

/**
 * Arte do item no card: a imagem inteira encaixada no mesmo espaço, sem cortar, seja um coelho
 * ou um celeiro, já sem a margem transparente. Sem imagem, usa o desenho provisório no tamanho do mapa.
 */
export function ShopArt({
  assetKey,
  tiles = 1,
  zoom,
  tint,
}: {
  assetKey: AssetKey;
  tiles?: number;
  zoom: number;
  tint?: string | undefined;
}) {
  const url = ASSETS[assetKey].imageUrl;
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setSrc(null);
    if (url) void trimTransparent(url).then((t) => live && setSrc(t));
    return () => {
      live = false;
    };
  }, [url]);
  if (url)
    return (
      <img
        src={src ?? url}
        alt=""
        draggable={false}
        className="block h-16 w-[88px] max-w-full select-none object-contain object-bottom sm:h-20 sm:w-[104px]"
        style={tint ? { filter: tint } : undefined}
      />
    );
  return (
    <div style={{ zoom }}>
      <Sprite assetKey={assetKey} tiles={tiles} tint={tint} />
    </div>
  );
}
