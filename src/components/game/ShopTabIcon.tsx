import type { ShopTab } from "./ShopDialog";

/** Ícone da aba da loja (artes do ElevenLabs, 64 px), no mesmo tamanho para todas. */
export function ShopTabIcon({ tab }: { tab: ShopTab }) {
  return (
    <img
      src={`/sitio-arte/abas/${tab}.webp`}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={64}
      height={64}
      className="size-[17px] shrink-0 object-contain sm:size-[22px]"
    />
  );
}
