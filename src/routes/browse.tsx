import { createFileRoute, Link } from "@tanstack/react-router";
import { CreatorIntro, CreatorSteps } from "@/components/creator-intro";
import { LaunchOffer } from "@/components/launch-offer";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-browser";
import { z } from "zod";
import { rankProductsForDiscovery } from "@/lib/catalogue-ranking";
import { plural } from "@/lib/plural";

const PAGE_SIZE = 24;
const gridClass =
  "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 xl:grid-cols-4 lg:gap-x-5 lg:gap-y-8";
const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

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
  // How many batches of results are shown; kept in the URL so "back" restores the list.
  page: z.coerce.number().optional(),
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
  const { page, ...sp } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState(sp.q ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setQ(sp.q ?? "");
  }, [sp.q]);

  // Any change of filters starts the list from the beginning (drops `page`).
  const setFilters = (patch: Partial<typeof sp>) =>
    navigate({ resetScroll: false, search: { ...sp, ...patch } });

  const { data: cats } = useQuery({
    queryKey: ["categories-with-counts"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const rows = (await supabase.from("categories").select("id,name,slug").order("name")).data ?? [];
      const counted = await Promise.all(
        rows.map(async (row) => {
          const { count } = await supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("category_id", row.id)
            .eq("status", "published");
          return { ...row, count };
        }),
      );
      return counted.filter((row) => row.count !== 0);
    },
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

  const { data: products, isLoading, isError, refetch } = useQuery({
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

      const withSellers = normalizedRows.map((r: any) => ({
        ...r,
        seller_username: usernameBySeller.get(r.seller_id) ?? null,
      }));

      // Anything the visitor chose (search, category, filter, sort) keeps the search order.
      const { sort, ...chosen } = sp;
      if ((sort ?? "relevance") !== "relevance" || Object.values(chosen).some(Boolean)) return withSellers;
      return rankProductsForDiscovery(withSellers);
    },
  });

  const guide = products?.find((p: any) => Number(p.price) === 0 && p.title.toLowerCase().includes("przewodnik sprzedaży"));

  const total = products?.length ?? 0;
  const batches = Math.max(1, Math.floor(page ?? 1));
  const shown = (products ?? []).slice(0, batches * PAGE_SIZE);
  const activeCategory = cats?.find((c) => c.slug === sp.category);
  const hasFilters =
    sp.minPrice != null || sp.maxPrice != null || sp.minRating != null || sp.minDownloads != null ||
    !!sp.freeOnly || !!sp.tradableOnly;
  const heading = sp.q ? `Wyniki dla „${sp.q}”` : (activeCategory?.name ?? "Wszystkie produkty");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <CreatorIntro />
      <main id="odkrywaj" className="page-width flex-1 scroll-mt-16 pb-14 pt-5">
        <form
          className="flex gap-2"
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
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="product-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Szukaj produktów"
              placeholder="Np. matura z polskiego"
              className="h-11 bg-card pl-9"
            />
          </div>
          <Button type="submit" className="h-11 px-5">
            Szukaj
          </Button>
        </form>

        <nav aria-label="Kategorie" className="-mx-4 mt-3 flex gap-5 overflow-x-auto border-b border-border px-4 sm:-mx-6 sm:px-6 lg:hidden">
          <Link
            to="/browse"
            hash="odkrywaj"
            resetScroll={false}
            className={`shrink-0 border-b-2 py-2.5 text-sm ${!sp.category ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}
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
              className={`shrink-0 border-b-2 py-2.5 text-sm ${sp.category === c.slug ? "border-primary font-semibold" : "border-transparent text-muted-foreground"}`}
            >
              {c.name}
            </Link>
          ))}
        </nav>

        <div className="mt-5 lg:mt-8 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
          <aside className="text-sm">
            <nav aria-label="Kategorie" className="hidden lg:block">
              <p className="font-semibold">Kategorie</p>
              <ul className="mt-2">
                <li>
                  <Link
                    to="/browse"
                    hash="odkrywaj"
                    resetScroll={false}
                    className={`block py-1 hover:underline ${!sp.category ? "font-semibold text-primary" : ""}`}
                  >
                    Wszystkie
                  </Link>
                </li>
                {cats?.map((c) => (
                  <li key={c.id}>
                    <Link
                      to="/browse"
                      hash="odkrywaj"
                      resetScroll={false}
                      search={{ category: c.slug }}
                      className={`flex justify-between gap-2 py-1 hover:underline ${sp.category === c.slug ? "font-semibold text-primary" : ""}`}
                    >
                      {c.name}
                      {c.count != null && (
                        <span className="font-normal tabular-nums text-muted-foreground">{c.count}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div
              id="filtry"
              className={`${filtersOpen ? "mb-6 grid" : "hidden"} gap-4 rounded-md border border-border p-4 sm:grid-cols-2 lg:mb-0 lg:mt-7 lg:grid lg:grid-cols-1 lg:border-0 lg:p-0`}
            >
              <fieldset className="min-w-0">
                <legend className="mb-1.5 font-semibold">Cena twórcy (zł)</legend>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min="0"
                    aria-label="Cena od"
                    placeholder="od"
                    className="bg-card px-2.5"
                    value={sp.minPrice ?? ""}
                    disabled={sp.freeOnly === true}
                    onChange={(e) => setFilters({ minPrice: e.target.value ? Number(e.target.value) : undefined })}
                  />
                  <Input
                    type="number"
                    min="0"
                    aria-label="Cena do"
                    placeholder="do"
                    className="bg-card px-2.5"
                    value={sp.maxPrice ?? ""}
                    disabled={sp.freeOnly === true}
                    onChange={(e) => setFilters({ maxPrice: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
              </fieldset>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={sp.freeOnly ?? false}
                    onChange={(e) =>
                      setFilters({
                        freeOnly: e.target.checked || undefined,
                        minPrice: e.target.checked ? undefined : sp.minPrice,
                        maxPrice: e.target.checked ? undefined : sp.maxPrice,
                      })
                    }
                  />
                  Tylko darmowe
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-primary"
                    checked={sp.tradableOnly ?? false}
                    onChange={(e) => setFilters({ tradableOnly: e.target.checked || undefined })}
                  />
                  Możliwa wymiana
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block font-semibold">Ocena twórcy</span>
                <select
                  className={selectClass}
                  value={sp.minRating?.toString() ?? ""}
                  onChange={(e) => setFilters({ minRating: e.target.value ? Number(e.target.value) : undefined })}
                >
                  <option value="">Dowolna</option>
                  {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((rating) => (
                    <option key={rating} value={rating}>
                      od {rating.toString().replace(".", ",")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block font-semibold">Liczba pobrań</span>
                <Input
                  type="number"
                  min="0"
                  placeholder="od"
                  className="bg-card px-2.5"
                  value={sp.minDownloads ?? ""}
                  onChange={(e) => setFilters({ minDownloads: e.target.value ? Number(e.target.value) : undefined })}
                />
              </label>
              {hasFilters && (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto w-fit p-0 font-normal underline"
                  onClick={() =>
                    setFilters({
                      minPrice: undefined,
                      maxPrice: undefined,
                      minRating: undefined,
                      minDownloads: undefined,
                      freeOnly: undefined,
                      tradableOnly: undefined,
                    })
                  }
                >
                  Wyczyść filtry
                </Button>
              )}
            </div>
          </aside>

          <div className="min-w-0">
            {sp.q && users && users.length > 0 && (
              <section className="mb-8">
                <h2 className="text-lg font-bold">Twórcy</h2>
                <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
                  {users.map((u) => {
                    const name = u.username ?? u.display_name ?? "Twórca";
                    return (
                      <li key={u.id}>
                        <Link
                          to="/u/$username"
                          params={{ username: u.username ?? "" }}
                          className="flex items-center gap-2 text-sm font-medium hover:underline"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                            {u.avatar_url ? (
                              <img src={u.avatar_url} alt="" className="h-full w-full object-cover" />
                            ) : (
                              name.slice(0, 1).toUpperCase()
                            )}
                          </span>
                          {name}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <h2 className="min-w-0 text-lg font-bold">
                {heading}
                {products && (
                  <span className="ml-2 font-sans text-sm font-normal tracking-normal text-muted-foreground">
                    {total} {plural(total, "produkt", "produkty", "produktów")}
                  </span>
                )}
              </h2>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 sm:flex-none lg:hidden"
                  aria-expanded={filtersOpen}
                  aria-controls="filtry"
                  onClick={() => setFiltersOpen((value) => !value)}
                >
                  {filtersOpen ? "Ukryj filtry" : "Filtry"}
                </Button>
                <select
                  aria-label="Sortowanie"
                  className={`${selectClass} flex-1 sm:w-auto sm:flex-none`}
                  value={sp.sort ?? "relevance"}
                  onChange={(e) => setFilters({ sort: e.target.value as typeof sp.sort })}
                >
                  <option value="relevance">Najtrafniejsze</option>
                  <option value="newest">Najnowsze</option>
                  <option value="price_asc">Cena rosnąco</option>
                  <option value="price_desc">Cena malejąco</option>
                  <option value="popular">Najpopularniejsze</option>
                  <option value="rating">Najwyżej oceniani twórcy</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              {isLoading ? (
                <div role="status" aria-label="Ładowanie produktów" className={gridClass}>
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i}>
                      <div className="aspect-[4/3] rounded-md bg-muted" />
                      <div className="mt-3 h-4 w-4/5 rounded-sm bg-muted" />
                      <div className="mt-2 h-4 w-1/3 rounded-sm bg-muted" />
                    </div>
                  ))}
                </div>
              ) : isError ? (
                <div className="empty-state px-6 py-12 text-center">
                  <p className="font-semibold">Nie udało się wczytać produktów</p>
                  <Button variant="outline" className="mt-4" onClick={() => refetch()}>
                    Spróbuj ponownie
                  </Button>
                </div>
              ) : total > 0 ? (
                <>
                  <div className={gridClass}>
                    {shown.map((p: any, index: number) => (
                      <ProductCard key={p.id} p={p} priority={index < 2} />
                    ))}
                  </div>
                  {shown.length < total && (
                    <div className="mt-10 flex flex-col items-center gap-3 text-sm text-muted-foreground">
                      <span>
                        {shown.length} z {total}
                      </span>
                      <Button
                        variant="outline"
                        size="lg"
                        className="px-6 text-foreground"
                        onClick={() =>
                          navigate({ resetScroll: false, replace: true, search: { ...sp, page: batches + 1 } })
                        }
                      >
                        Pokaż więcej
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="empty-state px-6 py-12 text-center">
                  <p className="font-semibold">Brak wyników</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Spróbuj innej frazy albo{" "}
                    <Link to="/browse" hash="odkrywaj" resetScroll={false} className="text-foreground underline underline-offset-4">
                      pokaż wszystkie produkty
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <CreatorSteps guide={guide} />
      <LaunchOffer />
      <SiteFooter />
    </div>
  );
}
