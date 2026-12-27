import { createFileRoute, Link } from "@tanstack/react-router";
import { CreatorIntro, CreatorSteps, MarketplaceOpportunities } from "@/components/creator-intro";
import { LaunchOffer } from "@/components/launch-offer";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, SearchX } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-browser";
import { z } from "zod";
import { rankProductsForDiscovery } from "@/lib/catalogue-ranking";

const searchSchema = z.object({
  category: z.string().optional(),
  q: z.string().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  minDownloads: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(["relevance", "newest", "price_asc", "price_desc", "popular", "rating"]).optional(),
  freeOnly: z.boolean().optional(),
  tradableOnly: z.boolean().optional(),
});

export const Route = createFileRoute("/browse")({
  staticData: { sitemap: true },
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({ meta: [
    { title: "vlnd — produkty cyfrowe prosto od twórców" },
    { name: "description", content: "Odkrywaj e-booki, plannery i szablony od twórców. Sprzedawaj własne materiały cyfrowe na vlnd i udostępniaj je jednym linkiem." },
    { property: "og:title", content: "vlnd — produkty cyfrowe prosto od twórców" },
    { property: "og:description", content: "Kupuj materiały cyfrowe lub zacznij sprzedawać własne e-booki, plannery i szablony." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Browse,
});

function Browse() {
  const sp = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState(sp.q ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setQ(sp.q ?? "");
  }, [sp.q]);

  const { data: cats } = useQuery({
    queryKey: ["cats"],
    queryFn: async () => (await supabase.from("categories").select("*").order("name")).data ?? [],
  });

  const { data: users } = useQuery({
    queryKey: ["browse-users", sp.q],
    enabled: !!sp.q,
    queryFn: async () => {
      const term = sp.q;
      if (!term) return [];
      const { data } = await supabase
        .from("public_creator_profiles")
        .select("id, username, display_name, avatar_url, is_verified_seller, bio")
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .limit(12);
      return data ?? [];
    },
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ["browse", sp],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("search_products", {
        q: sp.q ?? null,
        cat: sp.category ?? null,
        min_price: sp.minPrice ?? null,
        max_price: sp.maxPrice ?? null,
        sort_by: sp.sort ?? "relevance",
        min_seller_rating: sp.minRating ?? null,
        free_only: sp.freeOnly ?? false,
        tradable_only: sp.tradableOnly ?? false,
        min_downloads: sp.minDownloads ?? null,
      });
      let rows = data;
      if (error) {
        const fallback = await supabase
          .from("products")
          .select(
            "id,slug,title,price,currency,preview_url,is_tradable,downloads_count,seller_id,category_id,tags,description,created_at",
          )
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(240);
        if (fallback.error) throw error;
        const normalized = (sp.q ?? "")
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/ł/g, "l");
        rows = (fallback.data ?? []).filter((row: any) => {
          const haystack = `${row.title} ${row.description ?? ""} ${(row.tags ?? []).join(" ")}`
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/ł/g, "l");
          return !normalized || normalized.split(/\s+/).every((token) => haystack.includes(token));
        });
      }
      const normalizedRows = (rows ?? []).map((r: any) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        price: r.price,
        currency: r.currency,
        preview_url: r.preview_url,
        is_tradable: r.is_tradable,
        downloads_count: r.downloads_count,
        seller_id: r.seller_id,
        category: r.category_name
          ? {
              name: r.custom_category
                ? `${r.category_name} · ${r.custom_category}`
                : r.category_name,
              icon: r.category_icon,
              slug: r.category_slug,
            }
          : null,
      }));

      const sellerIds = [...new Set<string>(normalizedRows.map((r: any) => r.seller_id as string).filter(Boolean))];
      const { data: sellers } = sellerIds.length
        ? await supabase.from("public_creator_profiles").select("id,username").in("id", sellerIds)
        : { data: [] };
      const usernameBySeller = new Map((sellers ?? []).map((seller) => [seller.id, seller.username]));

      const withCreators = normalizedRows.map((r: any) => ({
        ...r,
        seller_username: usernameBySeller.get(r.seller_id) ?? null,
      }));
      if (sp.q || (sp.sort ?? "relevance") !== "relevance") return withCreators;
      return rankProductsForDiscovery(withCreators);
    },
  });

  const { data: latestProducts } = useQuery({
    queryKey: ["browse-latest-editorial"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("products")
        .select("id,slug,title,price,currency,preview_url,is_tradable,downloads_count")
        .eq("status", "published").order("created_at", { ascending: false }).order("id").limit(4);
      if (error) throw error;
      return data ?? [];
    },
  });

  const guide = products?.find((p: any) => Number(p.price) === 0 && p.title.toLowerCase().includes("przewodnik sprzedaży"));

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <CreatorIntro products={products ?? []} />
      <main id="odkrywaj" className="mx-auto w-full max-w-7xl scroll-mt-20 px-5 py-10 sm:px-8 sm:py-12 flex-1">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="editorial-heading text-3xl">Odkrywaj</h2>
          <p className="text-muted-foreground mt-2 text-sm">Materiały do pracy, nauki i własnych projektów.</p></div>
          <Button asChild variant="link" className="px-0"><a href="#dla-tworcow">Chcesz sprzedawać?</a></Button>
        </div>

        <form
          className="mt-6 flex gap-2 rounded-md border border-input bg-card p-1.5"
          onSubmit={async (e) => {
            e.preventDefault();
            await navigate({
              search: { ...sp, q: q.trim() || undefined },
              hash: "odkrywaj",
              resetScroll: false,
              hashScrollIntoView: { block: "start", behavior: "instant" },
            });
            document.getElementById("odkrywaj")?.scrollIntoView({ block: "start" });
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="product-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Szukaj produktów"
              placeholder="Szukaj e-booków, plannerów, szablonów…"
              className="h-11 border-0 bg-transparent pl-9 shadow-none"
            />
          </div>
          <Button type="submit" className="h-11 px-5">
            Szukaj
          </Button>
        </form>

        <div className="mt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFiltersOpen((value) => !value)}
          >
            <SlidersHorizontal className="h-4 w-4 mr-2" /> Filtry
          </Button>
          {filtersOpen && (
            <div className="mt-3 grid gap-3 rounded-md border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                type="number"
                min="0"
                aria-label="Cena od"
                placeholder="Cena od"
                className="bg-card"
                value={sp.minPrice ?? ""}
                disabled={sp.freeOnly === true}
                onChange={(e) =>
                  navigate({
                    resetScroll: false,
                    search: {
                      ...sp,
                      minPrice: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
              />
              <Input
                type="number"
                min="0"
                aria-label="Cena do"
                placeholder="Cena do"
                className="bg-card"
                value={sp.maxPrice ?? ""}
                disabled={sp.freeOnly === true}
                onChange={(e) =>
                  navigate({
                    resetScroll: false,
                    search: {
                      ...sp,
                      maxPrice: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
              />
              <select
                className="h-10 rounded-md border border-input bg-card px-3 text-sm"
                aria-label="Minimalna ocena twórcy"
                value={sp.minRating?.toString() ?? ""}
                onChange={(e) =>
                  navigate({
                    resetScroll: false,
                    search: {
                      ...sp,
                      minRating: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
              >
                <option value="">Ocena twórcy od</option>
                {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating.toFixed(1).replace(".0", "")} lub więcej
                  </option>
                ))}
              </select>
              <Input
                type="number"
                min="0"
                aria-label="Pobrań od"
                placeholder="Pobrań od"
                className="bg-card"
                value={sp.minDownloads ?? ""}
                onChange={(e) =>
                  navigate({
                    resetScroll: false,
                    search: {
                      ...sp,
                      minDownloads: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
              />
              <select
                className="h-10 rounded-md border border-input bg-card px-3 text-sm"
                aria-label="Sortowanie produktów"
                value={sp.sort ?? "relevance"}
                onChange={(e) => navigate({ resetScroll: false, search: { ...sp, sort: e.target.value as any } })}
              >
                <option value="relevance">Najtrafniejsze</option>
                <option value="newest">Najnowsze</option>
                <option value="price_asc">Cena rosnąco</option>
                <option value="price_desc">Cena malejąco</option>
                <option value="popular">Najpopularniejsze</option>
                <option value="rating">Najwyżej oceniani twórcy</option>
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={sp.freeOnly ?? false}
                  onChange={(e) =>
                    navigate({
                      resetScroll: false,
                      search: {
                        ...sp,
                        freeOnly: e.target.checked || undefined,
                        minPrice: e.target.checked ? undefined : sp.minPrice,
                        maxPrice: e.target.checked ? undefined : sp.maxPrice,
                      },
                    })
                  }
                />{" "}
                Tylko darmowe
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={sp.tradableOnly ?? false}
                  onChange={(e) =>
                    navigate({ resetScroll: false, search: { ...sp, tradableOnly: e.target.checked || undefined } })
                  }
                />{" "}
                Możliwość wymiany
              </label>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-6 overflow-x-auto border-b border-border">
          <Link
            to="/browse"
            hash="odkrywaj"
            resetScroll={false}
            aria-current={!sp.category ? "page" : undefined}
            className="catalogue-category shrink-0 text-sm"
          >
            Wszystkie
          </Link>
          {cats?.map((c) => (
            <Link
              key={c.id}
              to="/browse"
              hash="odkrywaj"
              resetScroll={false}
              search={{ category: c.slug }}
              aria-current={sp.category === c.slug ? "page" : undefined}
              className="catalogue-category shrink-0 text-sm"
            >
              {c.name}
            </Link>
          ))}
        </div>

        {sp.q && users && users.length > 0 && (
          <div className="mt-8">
            <h2 className="font-display text-xl font-bold mb-3">Twórcy pasujący do „{sp.q}"</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {users.map((u) => {
                const name = u.username ?? u.display_name ?? "Twórca";
                const initials = name.slice(0, 1).toUpperCase();
                return (
                  <Link
                    key={u.id}
                    to="/u/$username"
                    params={{ username: u.username ?? "" }}
                    className="flex items-center gap-3 rounded-md bg-card border border-border p-3 hover:border-primary/40 transition-colors"
                  >
                    <div className="h-11 w-11 rounded-full overflow-hidden bg-secondary flex items-center justify-center shrink-0">
                      {u.avatar_url ? (
                        <img src={u.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-secondary-foreground font-semibold text-sm">
                          {initials}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{name}</p>
                      <p className="text-xs text-muted-foreground truncate">@{u.username}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-8" data-testid="catalogue">
          {!sp.q && !sp.category && !sp.sort && <h3 className="mb-5 text-base font-semibold">Polecane produkty</h3>}
          {isLoading ? (
            <div className="text-center text-muted-foreground py-20">Ładowanie...</div>
          ) : products && products.length > 0 ? (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
              {products.map((p: any) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <div className="empty-state mx-auto max-w-xl px-6 py-14 text-center">
              <SearchX className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
              <h2 className="font-display text-xl font-semibold">
                {sp.q ? "Nic tu jeszcze nie pasuje" : "Pierwsze materiały są w drodze"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {sp.q
                  ? "Brak produktów pasujących do zapytania. Spróbuj innej frazy lub wyczyść filtry."
                  : "Nie ma jeszcze produktów w tym widoku. Sprawdź pozostałe kategorie lub dodaj własny materiał."}
              </p>
              <Link to="/sell" className="mt-6 inline-flex items-center rounded-md bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground">
                Wystaw swój produkt
              </Link>
            </div>
          )}
        </div>
      </main>
      {!sp.q && !sp.category && latestProducts && latestProducts.length > 0 && <section className="marketplace-shell border-t border-border py-12" aria-labelledby="latest-title">
        <div className="mb-6 flex items-end justify-between gap-4"><h2 id="latest-title" className="editorial-heading text-3xl">Ostatnio dodane</h2><Link to="/browse" search={{ sort: "newest" }} hash="odkrywaj" resetScroll={false} className="text-sm font-medium text-primary underline underline-offset-4">Zobacz wszystkie</Link></div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 sm:gap-x-6">{latestProducts.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>}
      <MarketplaceOpportunities products={products ?? []} />
      <LaunchOffer />
      <CreatorSteps guide={guide} />
      <SiteFooter />
    </div>
  );
}
