import { Link } from "@tanstack/react-router";
import { Download, Repeat2, FileText } from "lucide-react";
import { LikeButton } from "@/components/like-button";
import { catalogueBuyerPriceOf, formatPrice } from "@/lib/pricing";
import { productUrlKey } from "@/lib/product-links";

export interface ProductCardData {
  id: string;
  slug?: string | null;
  title: string;
  price: number;
  currency: string;
  preview_url: string | null;
  is_tradable: boolean;
  downloads_count: number;
  category?: { name: string; icon: string | null } | null;
}

export function ProductCard({ p, refId }: { p: ProductCardData; refId?: string }) {
  return (
    <Link
      to="/product/$id"
      params={{ id: productUrlKey(p) }}
      search={(refId ? { ref: refId } : {}) as never}
      className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-lg bg-card border border-border shadow-soft transition-shadow hover:shadow-elevated"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-border/60 bg-background p-3 sm:p-4">
        {p.preview_url ? (
          <img
            src={p.preview_url}
            alt={p.title}
            className="max-h-full max-w-full object-contain drop-shadow-sm"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><FileText className="h-10 w-10" /></div>
        )}
        {p.is_tradable && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full glass px-2.5 py-1 text-xs font-medium">
            <Repeat2 className="h-3 w-3" /> wymiana
          </span>
        )}
        <div className="absolute top-2 left-2 glass rounded-full">
          <LikeButton productId={p.id} sellerId={(p as any).seller_id ?? null} variant="icon" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <span className="block h-4 truncate text-xs leading-4 text-muted-foreground">
          {p.category?.name ?? "Produkt cyfrowy"}
        </span>
        <h3 className="mt-2 h-12 font-display text-base font-semibold line-clamp-2 leading-6">{p.title}</h3>
        <div className="mt-auto flex flex-wrap gap-2 items-center justify-between pt-3">
          <span className="text-base font-bold tabular-nums text-foreground sm:text-lg" title={Number(p.price) > 0 ? "Cena zawiera opłatę serwisową i płatniczą. Ostateczna kwota zależy od wybranej metody płatności." : undefined}>
            {Number(p.price) === 0 ? "Bezpłatny" : `${p.currency.toUpperCase() === "PLN" ? "od " : ""}${formatPrice(catalogueBuyerPriceOf(p.price, p.currency), p.currency)}`}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Download className="h-3 w-3" /> {p.downloads_count}
          </span>
        </div>
      </div>
    </Link>
  );
}
