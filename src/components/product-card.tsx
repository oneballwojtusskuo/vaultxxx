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
      className="group relative flex h-full min-w-0 flex-col"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-muted">
        {p.preview_url ? (
          <img
            src={p.preview_url}
            alt={p.title}
            className="h-full w-full object-cover"
            width={640}
            height={480}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><FileText className="h-10 w-10" /></div>
        )}
        {p.is_tradable && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-sm bg-card px-2 py-1 text-xs font-medium">
            <Repeat2 className="h-3 w-3" /> wymiana
          </span>
        )}
        <div className="absolute top-2 left-2 rounded-full bg-card">
          <LikeButton productId={p.id} sellerId={(p as any).seller_id ?? null} variant="icon" />
        </div>
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <h3 className="min-w-0 font-sans text-sm font-medium line-clamp-2 leading-5 group-hover:underline underline-offset-4">{p.title}</h3>
          <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground" title={Number(p.price) > 0 ? "Cena zawiera opłatę serwisową i płatniczą. Ostateczna kwota zależy od wybranej metody płatności." : undefined}>
            {Number(p.price) === 0 ? "Bezpłatny" : `${p.currency.toUpperCase() === "PLN" ? "od " : ""}${formatPrice(catalogueBuyerPriceOf(p.price, p.currency), p.currency)}`}
          </span>
        </div>
        <p className="mt-1.5 truncate text-xs leading-5 text-muted-foreground">
          {p.seller_display_name || p.seller_username ? `od ${p.seller_display_name || p.seller_username}` : "Produkt cyfrowy"}
          {p.category?.name ? ` · ${p.category.name}` : ""}
        </p>
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Download className="h-3 w-3" /> {p.downloads_count}
          </span>
      </div>
    </Link>
  );
}
