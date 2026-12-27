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
  seller_id?: string | null;
  seller_username?: string | null;
  seller_display_name?: string | null;
  category?: { name: string; icon: string | null } | null;
}

export function ProductCard({ p, refId, priority = false }: { p: ProductCardData; refId?: string; priority?: boolean }) {
  return (
    <Link
      to="/product/$id"
      params={{ id: productUrlKey(p) }}
      search={(refId ? { ref: refId } : {}) as never}
      className="group relative flex h-full min-w-0 flex-col bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-border bg-muted">
        {p.preview_url ? (
          <img
            src={p.preview_url}
            alt={p.title}
            className="h-full w-full object-cover"
            width={800}
            height={600}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><FileText className="h-10 w-10" /></div>
        )}
        {p.is_tradable && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-sm border border-border bg-card px-2 py-1 text-[10px] font-medium">
            <Repeat2 className="h-3 w-3" /> wymiana
          </span>
        )}
        <div className="absolute top-2 right-2 rounded-sm border border-border bg-card">
          <LikeButton productId={p.id} sellerId={p.seller_id ?? null} variant="icon" className="h-8 w-8" />
        </div>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <span className="block h-4 truncate text-xs leading-4 text-muted-foreground">
          {p.category?.name ?? "Produkt cyfrowy"}
        </span>
        <h3 className="mt-1 h-10 text-sm font-semibold line-clamp-2 leading-5 transition-colors group-hover:text-primary">{p.title}</h3>
        {p.seller_username && <span className="mt-2 block truncate text-xs text-muted-foreground">od {p.seller_display_name || `@${p.seller_username}`}</span>}
        <div className="mt-auto flex flex-wrap gap-2 items-center justify-between pt-3">
          <span className="text-base font-semibold tabular-nums text-foreground sm:text-lg" title={Number(p.price) > 0 ? "Cena zawiera opłatę serwisową i płatniczą. Ostateczna kwota zależy od wybranej metody płatności." : undefined}>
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
