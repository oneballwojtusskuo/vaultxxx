import { createFileRoute, Link } from "@tanstack/react-router";
import { LaunchOffer } from "@/components/launch-offer";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, SearchX } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase-browser";
import { z } from "zod";
import { rankProductsForDiscovery } from "@/lib/catalogue-ranking";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import desktopBanner from "@/assets/vlnd-home-desktop.png.asset.json";
import mobileBanner from "@/assets/vlnd-home-mobile.png.asset.json";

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

  const searchForm = (
    <form className="flex h-12 w-full min-w-0 items-center rounded-full bg-muted/70 lg:max-w-[390px]" onSubmit={async (e) => {
      e.preventDefault();
      await navigate({ search: { ...sp, q: q.trim() || undefined }, hash: "odkrywaj", resetScroll: false, hashScrollIntoView: { block: "start", behavior: "instant" } });
      document.getElementById("odkrywaj")?.scrollIntoView({ block: "start" });
    }}>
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
      <div className="w-full lg:mx-auto lg:max-w-[1440px] lg:px-8 lg:pt-9">
        <Link to="/sell" aria-label="Wystaw produkt" className="block overflow-hidden lg:rounded-2xl">
          <picture>
            <source media="(min-width: 1024px)" srcSet={desktopBanner.url} width={1920} height={480} />
            <img src={mobileBanner.url} alt="Pierwszych 30 twórców — Twoje miejsce. Numer, wyróżnienie i darmowa promocja za zatwierdzony produkt. Wystaw produkt." width={400} height={300} fetchPriority="high" className="block h-auto w-full" />
          </picture>
        </Link>
      </div>
      <main id="odkrywaj" className="mx-auto w-full max-w-[1440px] flex-1 scroll-mt-5 px-4 py-7 lg:px-8 lg:py-10">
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
            <div id="catalogue-products" className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-7 lg:gap-y-10">
              {products.slice(0, visibleCount).map((p: any) => <ProductCard key={p.id} p={p} />)}
            </div>
            {visibleCount < products.length && <div className="mt-9 flex justify-center"><Button variant="outline" className="h-11 rounded-full border-border px-8 font-medium shadow-none hover:border-primary hover:text-primary" aria-controls="catalogue-products" onClick={() => setExpandedCatalogue({ key: catalogueKey, count: visibleCount + PRODUCT_BATCH_SIZE })}>Pokaż więcej</Button></div>}
          </>
        ) : (
          <div className="mx-auto max-w-xl px-6 py-14 text-center">
            <SearchX className="mx-auto mb-4 size-8 text-muted-foreground" />
            <h2 className="text-xl font-semibold">{sp.q ? "Nic tu jeszcze nie pasuje" : "Pierwsze materiały są w drodze"}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{sp.q ? "Brak produktów pasujących do zapytania. Spróbuj innej frazy lub wyczyść filtry." : "Nie ma jeszcze produktów w tym widoku. Sprawdź pozostałe kategorie lub dodaj własny materiał."}</p>
          </div>
        )}
      </main>
      <LaunchOffer compact />
      <SiteFooter />
    </div>
  );
}
