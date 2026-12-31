import { Star } from "lucide-react";
import { ASSETS } from "@/config/assetsConfig";
import { cn } from "@/lib/utils";

export function CoinIcon({ className }: { className?: string }) {
  const asset = ASSETS.moeda;
  if (asset.imageUrl)
    return (
      <img
        src={asset.imageUrl}
        alt=""
        draggable={false}
        className={cn("size-5 shrink-0 object-contain", className)}
      />
    );
  return (
    <span
      aria-hidden="true"
      className={cn(
        "glossy-soft inline-block size-5 shrink-0 rounded-full border-2 border-gold-deep bg-gold",
        className,
      )}
    />
  );
}

export function CashIcon({ className }: { className?: string }) {
  const asset = ASSETS.nota_verde;
  if (asset.imageUrl)
    return (
      <img
        src={asset.imageUrl}
        alt=""
        draggable={false}
        className={cn("size-5 shrink-0 object-contain", className)}
      />
    );
  return (
    <span
      aria-hidden="true"
      className={cn(
        "glossy-soft inline-flex h-4 w-6 shrink-0 items-center justify-center rounded-[5px] border-2 border-cash-deep bg-cash",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-cash-deep" />
    </span>
  );
}

export function XpIcon({ className }: { className?: string }) {
  const asset = ASSETS.estrela_xp;
  if (asset.imageUrl)
    return (
      <img
        src={asset.imageUrl}
        alt=""
        draggable={false}
        className={cn("size-5 shrink-0 object-contain", className)}
      />
    );
  return (
    <Star aria-hidden="true" className={cn("size-5 shrink-0 fill-xp text-xp-deep", className)} />
  );
}
