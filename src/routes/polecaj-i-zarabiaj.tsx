import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy, Share2, Store, Wallet } from "lucide-react";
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
        <section className="container mx-auto px-4 py-14 md:py-20 max-w-4xl">
          <p className="text-sm font-medium text-primary">Polecaj i zarabiaj</p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl font-bold leading-tight">
            Zarabiaj na polecaniu materiałów, nawet bez własnych produktów.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl">
            Wybierz produkty, które naprawdę Ci się podobają, udostępnij swój link i dostawaj część z każdej sprzedaży, która przyjdzie od Ciebie.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <Button asChild size="lg"><a href="#produkty">Wybierz produkty do polecania</a></Button>
            ) : (
              <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Załóż darmowe konto</Link></Button>
            )}
          </div>
        </section>

        <section className="container mx-auto px-4 max-w-4xl grid gap-4 md:grid-cols-3">
          {[
            { icon: Store, t: "1. Wybierz", d: "Dodaj produkty do swojej witryny na profilu albo skopiuj link do jednego z nich." },
            { icon: Share2, t: "2. Udostępnij", d: "Wrzuć link do bio, rolki, relacji albo na grupę. Jeden link do profilu pokazuje całą Twoją witrynę." },
            { icon: Wallet, t: "3. Zarabiaj", d: "Za każdy zakup z Twojego linku dostajesz prowizję ustaloną przez twórcę. Widzisz ją w panelu." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl border border-border bg-card p-5">
              <Icon className="h-5 w-5 text-primary" />
              <h2 className="mt-3 font-semibold">{t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </section>

        {top > 0 && (
          <section className="container mx-auto px-4 max-w-4xl mt-10">
            <div className="rounded-xl border border-border bg-card p-6">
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

        <section id="produkty" className="container mx-auto px-4 max-w-4xl py-12">
          <h2 className="font-display text-2xl font-bold">Produkty, na których zarobisz najwięcej</h2>
          {!user && <p className="mt-2 text-sm text-muted-foreground">Zaloguj się, żeby kopiować swoje linki i budować witrynę.</p>}
          <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
            {(products ?? []).map((p) => (
              <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-4 sm:flex sm:items-center">
                <Link to="/product/$id" params={{ id: productUrlKey(p) }} className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded bg-muted">
                    {p.preview_url && <img src={p.preview_url} alt="" loading="lazy" className="h-full w-full object-contain" />}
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

