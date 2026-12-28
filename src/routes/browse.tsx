import { createFileRoute, Link } from "@tanstack/react-router";
import { LaunchOffer } from "@/components/launch-offer";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, SearchX, ArrowRight, ChevronRight, SlidersHorizontal } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-browser";
import { z } from "zod";
import { rankProductsForDiscovery } from "@/lib/catalogue-ranking";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import desktopBanner from "@/assets/vlnd-home-celebration-desktop.png.asset.json";
import mobileBanner from "@/assets/vlnd-home-celebration-mobile.png.asset.json";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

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

const PRODUCT_BATCH_SIZE = 12;

export const Route = createFileRoute("/browse")({
  staticData: { sitemap: true },
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({ links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap" }], meta: [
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
  const showingResults = !!(sp.q?.trim() || sp.category);
  const catalogueKey = JSON.stringify(sp);
  const [expandedCatalogue, setExpandedCatalogue] = useState({ key: catalogueKey, count: PRODUCT_BATCH_SIZE });
  const visibleCount = expandedCatalogue.key === catalogueKey ? expandedCatalogue.count : PRODUCT_BATCH_SIZE;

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
        ? await supabase.from("public_creator_profiles").select("id,username,display_name").in("id", sellerIds)
        : { data: [] };
      const profileBySeller = new Map((sellers ?? []).map((seller) => [seller.id, seller]));

      const enrichedRows = normalizedRows.map((r: any) => ({
        ...r,
        seller_username: profileBySeller.get(r.seller_id)?.username ?? null,
        seller_display_name: profileBySeller.get(r.seller_id)?.display_name ?? null,
      }));
      if (sp.q || (sp.sort ?? "relevance") !== "relevance") return enrichedRows;
      return rankProductsForDiscovery(enrichedRows);
    },
  });

  const submitSearch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await navigate({ search: { ...sp, q: q.trim() || undefined }, hash: "odkrywaj", resetScroll: false, hashScrollIntoView: { block: "start", behavior: "instant" } });
    document.getElementById("odkrywaj")?.scrollIntoView({ block: "start" });
  };
  const clearSearch = () => {
    setExpandedCatalogue({ key: JSON.stringify({}), count: PRODUCT_BATCH_SIZE });
    return navigate({ search: {}, resetScroll: false });
  };
  const categoryName = cats?.find((c) => c.slug === sp.category)?.name ?? sp.category;
  const resultTitle = sp.q?.trim() ? `„${sp.q.trim()}”` : categoryName;
  const filters = (
    <div className="space-y-7">
      <div>
        <h2 className="mb-3 text-base font-semibold">Kategorie</h2>
        <nav aria-label="Filtr kategorii" className="flex flex-col items-start gap-2.5 text-sm">
          <Link to="/browse" search={{ ...sp, category: undefined }} resetScroll={false} className={!sp.category ? "font-semibold text-primary" : "text-muted-foreground hover:text-primary"}>Wszystkie kategorie</Link>
          {cats?.map((c) => <Link key={c.id} to="/browse" search={{ ...sp, category: c.slug }} resetScroll={false} className={sp.category === c.slug ? "font-semibold text-primary" : "text-muted-foreground hover:text-primary"}>{c.name}</Link>)}
        </nav>
      </div>
      <div className="space-y-4 border-t border-border pt-5">
        <h2 className="text-base font-semibold">Cena</h2>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-xs text-muted-foreground">Od<Input aria-label="Cena od" type="number" min={0} value={sp.minPrice ?? ""} disabled={sp.freeOnly} onChange={(e) => navigate({ resetScroll: false, search: { ...sp, minPrice: e.target.value ? Number(e.target.value) : undefined } })} className="bg-card" /></label>
          <label className="space-y-1 text-xs text-muted-foreground">Do<Input aria-label="Cena do" type="number" min={0} value={sp.maxPrice ?? ""} disabled={sp.freeOnly} onChange={(e) => navigate({ resetScroll: false, search: { ...sp, maxPrice: e.target.value ? Number(e.target.value) : undefined } })} className="bg-card" /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={sp.freeOnly ?? false} onChange={(e) => navigate({ resetScroll: false, search: { ...sp, freeOnly: e.target.checked || undefined, minPrice: e.target.checked ? undefined : sp.minPrice, maxPrice: e.target.checked ? undefined : sp.maxPrice } })} />Tylko darmowe</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={sp.tradableOnly ?? false} onChange={(e) => navigate({ resetScroll: false, search: { ...sp, tradableOnly: e.target.checked || undefined } })} />Możliwość wymiany</label>
      </div>
      <div className="space-y-4 border-t border-border pt-5">
        <label className="block space-y-2 text-sm">Ocena twórcy od<Input aria-label="Ocena twórcy od" type="number" min={0} max={5} step={0.1} value={sp.minRating ?? ""} onChange={(e) => navigate({ resetScroll: false, search: { ...sp, minRating: e.target.value ? Math.min(5, Number(e.target.value)) : undefined } })} className="bg-card" /></label>
        <label className="block space-y-2 text-sm">Pobrań od<Input aria-label="Pobrań od" type="number" min={0} step={1} value={sp.minDownloads ?? ""} onChange={(e) => navigate({ resetScroll: false, search: { ...sp, minDownloads: e.target.value ? Number(e.target.value) : undefined } })} className="bg-card" /></label>
      </div>
      <Button variant="outline" className="w-full rounded-full" onClick={() => navigate({ resetScroll: false, search: { q: sp.q, category: sp.category, sort: sp.sort } })}>Wyczyść filtry</Button>
    </div>
  );

  const searchForm = (
    <form className="flex h-12 w-full min-w-0 items-center rounded-full bg-muted/70 lg:max-w-[390px]" onSubmit={submitSearch}>
      <button type="submit" aria-label="Szukaj" className="flex h-12 w-10 shrink-0 items-center justify-center rounded-l-full text-muted-foreground"><Search className="size-4" /></button>
      <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Szukaj produktów" placeholder="Szukaj..." className="h-10 min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0" />
      <span className="mx-3 h-6 w-px shrink-0 bg-border" aria-hidden="true" />
      <Select value={sp.category ?? "all"} onValueChange={(value) => navigate({ search: { ...sp, category: value === "all" ? undefined : value }, hash: "odkrywaj", resetScroll: false })}>
        <SelectTrigger aria-label="Kategoria produktów" className="mr-3 h-10 w-[138px] min-w-0 shrink-0 gap-2 rounded-none border-0 bg-transparent px-0 text-xs shadow-none focus:ring-0"><SelectValue placeholder="Wszystkie kategorie" /></SelectTrigger>
        <SelectContent><SelectItem value="all">Wszystkie kategorie</SelectItem>{cats?.map((c) => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}</SelectContent>
      </Select>
    </form>
  );

  return (
    <div className="vlnd-home min-h-screen flex flex-col bg-card">
      <SiteHeader homepageSearch={searchForm} />
      <div className="hidden border-b border-border lg:block">
        <nav aria-label="Kategorie produktów" className="mx-auto flex max-w-[1440px] items-center justify-between gap-5 overflow-x-auto px-8">
          <Link to="/browse" hash="odkrywaj" resetScroll={false} className={`shrink-0 py-4 text-xs font-medium uppercase tracking-wider ${!sp.category ? "text-primary" : "text-foreground hover:text-primary"}`}>Wszystkie</Link>
          {cats?.map((c) => <Link key={c.id} to="/browse" hash="odkrywaj" resetScroll={false} search={{ ...sp, category: c.slug }} className={`shrink-0 py-4 text-xs font-medium uppercase tracking-wider ${sp.category === c.slug ? "text-primary" : "text-foreground hover:text-primary"}`}>{c.name}</Link>)}
        </nav>
      </div>
      {!showingResults && <div className="w-full lg:mx-auto lg:max-w-[1440px] lg:px-8 lg:pt-9">
        <Link to="/sell" aria-label="Wystaw produkt" className="block overflow-hidden lg:rounded-2xl">
          <picture>
            <source media="(min-width: 1024px)" srcSet={desktopBanner.url} width={2400} height={600} />
            <img src={mobileBanner.url} alt="Pierwszych 30 twórców — Twoje miejsce. Numer, wyróżnienie i darmowa promocja za zatwierdzony produkt. Wystaw produkt." width={800} height={600} fetchPriority="high" className="block h-auto w-full" />
          </picture>
        </Link>
      </div>}
      {!showingResults && <div className="mx-auto hidden w-full max-w-[1440px] px-4 pt-5 lg:block lg:px-8 lg:pt-7">
        <section aria-label="Znajdź coś dla siebie" className="home-search-strip grid items-center gap-3 rounded-2xl px-5 py-4 lg:min-h-[130px] lg:grid-cols-2 lg:gap-10 lg:px-9 lg:py-6">
          <h2 className="text-xl font-semibold tracking-tight lg:text-3xl">Znajdź coś dla siebie</h2>
          <form onSubmit={submitSearch} className="flex min-w-0 items-center gap-2 rounded-full border border-border bg-card p-1.5 pl-5">
            <Input aria-label="Znajdź produkt" placeholder="np. planner, motywy na maturę" value={q} onChange={(e) => setQ(e.target.value)} className="h-10 min-w-0 flex-1 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0 lg:h-12 lg:text-base" />
            <Button type="submit" size="icon" aria-label="Wyszukaj produkty" className="size-10 shrink-0 rounded-full shadow-none lg:size-12"><ArrowRight className="size-5" /></Button>
          </form>
        </section>
      </div>}
      <main id="odkrywaj" className="mx-auto w-full max-w-[1440px] flex-1 scroll-mt-5 px-4 py-7 lg:px-8 lg:py-10">
        {!showingResults && <h2 className="mb-6 mt-5 lg:mb-8 lg:mt-10"><Link to="/browse" className="inline-flex items-center gap-2 text-xl font-semibold lg:text-3xl">Produkty od twórców <ChevronRight className="size-5 lg:size-6" /></Link></h2>}
        {showingResults && <div className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0"><h1 className="break-words text-3xl font-semibold tracking-tight lg:text-5xl">{resultTitle}</h1><p role="status" className="mt-3 text-sm text-muted-foreground">{isLoading ? "Ładowanie..." : `Liczba wyników: ${products?.length ?? 0}`}</p></div>
          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild><Button variant="outline" className="rounded-full lg:hidden"><SlidersHorizontal className="mr-2 size-4" />Filtry</Button></SheetTrigger>
              <SheetContent side="left" aria-describedby={undefined} className="w-[min(340px,90vw)] overflow-y-auto bg-card"><SheetTitle className="mb-6">Filtry</SheetTitle>{filters}<Button className="mt-6 w-full rounded-full" onClick={() => setFiltersOpen(false)}>Pokaż wyniki</Button></SheetContent>
            </Sheet>
            <div className="flex min-w-0 items-center gap-2 text-sm"><span id="sort-label">Sortuj:</span>
              <Select value={sp.sort ?? "relevance"} onValueChange={(value) => navigate({ resetScroll: false, search: { ...sp, sort: value as typeof sp.sort } })}>
                <SelectTrigger aria-labelledby="sort-label" className="w-[160px] rounded-full border-border bg-card shadow-none"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="relevance">Najtrafniejsze</SelectItem><SelectItem value="newest">Najnowsze</SelectItem><SelectItem value="price_asc">Cena rosnąco</SelectItem><SelectItem value="price_desc">Cena malejąco</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
        </div>}
        <div className={showingResults ? "grid items-start gap-9 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10" : ""}>
          {showingResults && <aside aria-label="Filtry produktów" className="hidden lg:block">{filters}</aside>}
          <div className="min-w-0">
        {sp.q && users && users.length > 0 && (
          <div className="mb-7">
            <h2 className="text-base font-semibold mb-3">Twórcy pasujący do „{sp.q}"</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {users.map((u) => {
                const name = u.username ?? u.display_name ?? "Twórca";
                return <Link key={u.id} to="/u/$username" params={{ username: u.username ?? "" }} className="flex min-w-0 items-center gap-3 p-2 hover:bg-muted">
                  <div className="size-10 overflow-hidden rounded-full bg-secondary flex items-center justify-center shrink-0">{u.avatar_url ? <img src={u.avatar_url} alt="" width={40} height={40} className="size-full object-cover" /> : <span className="font-semibold text-secondary-foreground">{name.slice(0, 1).toUpperCase()}</span>}</div>
                  <div className="min-w-0"><p className="font-medium truncate">{name}</p><p className="text-xs text-muted-foreground truncate">@{u.username}</p></div>
                </Link>;
              })}
            </div>
          </div>
        )}
        {isLoading ? <div className="text-center text-muted-foreground py-20">Ładowanie...</div> : products && products.length > 0 ? (
          <>
            <div id="catalogue-products" className={`grid grid-cols-2 ${showingResults ? "lg:grid-cols-3" : "lg:grid-cols-4"} gap-x-4 gap-y-8 lg:gap-x-7 lg:gap-y-10`}>
              {products.slice(0, visibleCount).map((p: any) => <ProductCard key={p.id} p={p} />)}
            </div>
            {visibleCount < products.length && <div className="mt-9 flex justify-center"><Button variant="outline" className="h-11 rounded-full border-border px-8 font-medium shadow-none hover:border-primary hover:text-primary" aria-controls="catalogue-products" onClick={() => setExpandedCatalogue({ key: catalogueKey, count: visibleCount + PRODUCT_BATCH_SIZE })}>Pokaż więcej</Button></div>}
          </>
        ) : (
          <div className="mx-auto max-w-xl px-6 py-14 text-center">
            <SearchX className="mx-auto mb-4 size-8 text-muted-foreground" />
            <h2 className="text-xl font-semibold">{showingResults ? "Brak wyników" : "Pierwsze materiały są w drodze"}</h2>
            {showingResults ? <Button variant="outline" className="mt-5 rounded-full" onClick={clearSearch}>Wyczyść wyszukiwanie</Button> : <p className="mt-2 text-sm text-muted-foreground">{sp.q ? "Brak produktów pasujących do zapytania. Spróbuj innej frazy lub wyczyść filtry." : "Nie ma jeszcze produktów w tym widoku. Sprawdź pozostałe kategorie lub dodaj własny materiał."}</p>}
          </div>
        )}
          </div>
        </div>
      </main>
      {!showingResults && <LaunchOffer compact />}
      <SiteFooter />
    </div>
  );
}
