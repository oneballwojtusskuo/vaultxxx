import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { LikeButton } from "@/components/like-button";
import { catalogueBuyerPriceOf, formatPrice } from "@/lib/pricing";
import { productUrlKey } from "@/lib/product-links";
import { plural } from "@/lib/plural";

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
  category?: { name: string; icon: string | null } | null;
}

export function ProductCard({
  p,
  refId,
  priority = false,
}: {
  p: ProductCardData;
  refId?: string;
  priority?: boolean;
}) {
  const isFree = Number(p.price) === 0;
  const source = p.seller_username ?? p.category?.name ?? "Produkt cyfrowy";

  return (
    <Link
      to="/product/$id"
      params={{ id: productUrlKey(p) }}
      search={(refId ? { ref: refId } : {}) as never}
      className="group flex h-full min-w-0 flex-col rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-border bg-muted">
        {p.preview_url ? (
          <img
            src={p.preview_url}
            alt=""
            className="h-full w-full object-cover"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <FileText className="h-8 w-8" />
          </div>
        )}
        <LikeButton
          productId={p.id}
          sellerId={p.seller_id ?? null}
          variant="icon"
          className="absolute right-1.5 top-1.5 h-8 w-8 bg-card hover:bg-card"
        />
      </div>
      <h3 className="mt-2.5 line-clamp-2 font-sans text-sm font-medium leading-5 tracking-normal group-hover:underline">
        {p.title}
      </h3>
      <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
        {source}
        {p.is_tradable && " · wymiana"}
      </p>
      <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-1.5">
        <span
          className="text-base font-semibold tabular-nums"
          title={
            isFree
              ? undefined
              : "Cena zawiera opłatę serwisową i płatniczą. Ostateczna kwota zależy od wybranej metody płatności."
          }
        >
          {isFree
            ? "Za darmo"
            : `${p.currency.toUpperCase() === "PLN" ? "od " : ""}${formatPrice(catalogueBuyerPriceOf(p.price, p.currency), p.currency)}`}
        </span>
        {p.downloads_count > 0 && (
          <span className="text-xs text-muted-foreground">
            {p.downloads_count} {plural(p.downloads_count, "pobranie", "pobrania", "pobrań")}
          </span>
        )}
      </div>
    </Link>
  );
}
