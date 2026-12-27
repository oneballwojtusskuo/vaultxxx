import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { PickButton } from "@/components/pick-button";
import { supabase } from "@/lib/supabase-browser";
import { useAuth } from "@/hooks/use-auth";
import { buildReferralLink } from "@/lib/affiliate";
import { productUrlKey } from "@/lib/product-links";
import { formatPln, referralEarning } from "@/lib/referral-earnings";

const TITLE = "Polecaj i zarabiaj — vlnd";
const DESC = "Polecaj materiały twórców z vlnd i zarabiaj na każdej sprzedaży z Twojego linku. Bez własnych produktów.";

export const Route = createFileRoute("/polecaj-i-zarabiaj")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type Row = { id: string; slug: string | null; title: string; price: number; preview_url: string | null; affiliate_commission_pct: number };

function Page() {
  const { user } = useAuth();
  const [sales, setSales] = useState(10);
  const { data: products } = useQuery({
    queryKey: ["referral-products"],
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("id,slug,title,price,preview_url,affiliate_commission_pct")
        .eq("status", "published")
        .gt("affiliate_commission_pct", 0)
        .gt("price", 0);
      return ((data ?? []) as Row[])
        .map((p) => ({ ...p, earn: referralEarning(Number(p.price), Number(p.affiliate_commission_pct)) }))
        .sort((a, b) => b.earn - a.earn);
    },
  });
  const top = products?.[0]?.earn ?? 0;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="page-width max-w-4xl pb-10 pt-8 sm:pt-12">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Polecaj produkty twórców i zarabiaj prowizję
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            Wybierasz produkty, które sam byś polecił, udostępniasz swój link i dostajesz część z każdej sprzedaży, która z niego przyjdzie.
          </p>
          <div className="mt-6">
            {user ? (
              <Button asChild size="lg" className="px-5"><a href="#produkty">Wybierz produkty do polecania</a></Button>
            ) : (
              <Button asChild size="lg" className="px-5"><Link to="/auth" search={{ mode: "signup", next: "/polecaj-i-zarabiaj" }}>Załóż darmowe konto</Link></Button>
            )}
          </div>
          <ol className="mt-10 grid list-inside list-decimal gap-6 border-t border-border pt-6 marker:font-semibold md:grid-cols-3">
            {[
              ["Wybierz", "Dodaj produkty do swojej witryny na profilu albo skopiuj link do jednego z nich."],
              ["Udostępnij", "Wrzuć link do bio, rolki, relacji albo na grupę. Jeden link do profilu pokazuje całą Twoją witrynę."],
              ["Zarabiaj", "Za każdy zakup z Twojego linku dostajesz prowizję ustaloną przez twórcę. Widzisz ją w panelu."],
            ].map(([t, d]) => (
              <li key={t}>
                <span className="font-semibold">{t}</span>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {top > 0 && (
          <section className="page-width max-w-4xl">
            <div className="rounded-lg border border-border bg-card p-6">
              <h2 className="font-display text-xl font-semibold">Ile możesz zarobić?</h2>
              <label className="mt-4 block text-sm text-muted-foreground" htmlFor="sales">
                Sprzedaże miesięcznie z Twojego linku: <strong className="text-foreground">{sales}</strong>
              </label>
              <input id="sales" type="range" min={1} max={100} value={sales} onChange={(e) => setSales(Number(e.target.value))} className="mt-2 w-full accent-primary" />
              <p className="mt-4 text-3xl font-bold">{formatPln(top * sales)}<span className="text-base font-normal text-muted-foreground"> / miesiąc</span></p>
              <p className="text-xs text-muted-foreground">Przy najlepiej płatnym produkcie ({formatPln(top)} za sprzedaż). To przykład, nie obietnica zarobku.</p>
            </div>
          </section>
        )}

        <section id="produkty" className="page-width max-w-4xl py-12">
          <h2 className="font-display text-2xl font-bold">Produkty, na których zarobisz najwięcej</h2>
          {!user && <p className="mt-2 text-sm text-muted-foreground">Zaloguj się, żeby kopiować swoje linki i budować witrynę.</p>}
          <div className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
            {(products ?? []).map((p) => (
              <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-4 sm:flex sm:items-center">
                <Link to="/product/$id" params={{ id: productUrlKey(p) }} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded bg-muted">
                    {p.preview_url && <img src={p.preview_url} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="text-sm text-muted-foreground">{p.affiliate_commission_pct}% prowizji</p>
                  </div>
                </Link>
                <p className="shrink-0 text-right font-semibold text-primary">{formatPln(p.earn)}<span className="block text-xs font-normal text-muted-foreground">za sprzedaż</span></p>
                {user && (
                  <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                    <CopyLink productId={p.id} productKey={productUrlKey(p)} userId={user.id} />
                    <PickButton userId={user.id} productId={p.id} size="sm" />
                  </div>
                )}
              </div>
            ))}
            {products && products.length === 0 && <p className="p-6 text-center text-muted-foreground">Na razie brak produktów z prowizją.</p>}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function CopyLink({ productId, productKey, userId }: { productId: string; productKey: string; userId: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildReferralLink(productId, userId, productKey));
      setDone(true);
      toast.success("Link polecający skopiowany");
      setTimeout(() => setDone(false), 2000);
    } catch {
      toast.error("Nie udało się skopiować linku");
    }
  };
  return (
    <Button size="sm" onClick={copy}>
      {done ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
      {done ? "Skopiowano" : "Kopiuj link"}
    </Button>
  );
}

