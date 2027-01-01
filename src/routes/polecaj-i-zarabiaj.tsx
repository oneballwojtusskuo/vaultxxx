import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Copy, PiggyBank, Send, Store } from "lucide-react";
import { toast } from "sonner";
import { CoverCollage } from "@/components/cover-collage";
import { PageShell, Topic } from "@/components/page-layout";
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
      ...SHARE_IMAGE_META,
    ],
  }),
  component: Page,
});

const BATCH = 12;

type Row = { id: string; slug: string | null; title: string; price: number; preview_url: string | null; affiliate_commission_pct: number };

function Page() {
  const { user } = useAuth();
  const [sales, setSales] = useState(10);
  const [visible, setVisible] = useState(BATCH);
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
    <PageShell width="wide">
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div>
          <h1 className="page-title text-[2.25rem] leading-[1.2] lg:text-[3.25rem]">
            Polecaj produkty twórców i zarabiaj prowizję.
          </h1>
          <p className="mt-5 max-w-lg leading-relaxed text-foreground/75 lg:text-lg">
            Wybierz produkty, które naprawdę Ci się podobają, udostępnij swój link i dostawaj część z każdej sprzedaży, która przyjdzie od Ciebie.
          </p>
          <Button asChild size="lg" className="mt-8 h-12 px-8 text-base">
            {user ? (
              <a href="#produkty">Wybierz produkty do polecania</a>
            ) : (
              <Link to="/auth" search={{ mode: "signup" }}>Załóż darmowe konto</Link>
            )}
          </Button>
        </div>
        <CoverCollage />
      </section>

      <section className="mt-16 grid gap-12 lg:mt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 className="page-subtitle text-2xl lg:text-[2rem]">Jak to działa</h2>
          <div className="mt-3 divide-y divide-border">
            <div className="py-7"><Topic as="h3" icon={Store} tone="blue" title="Wybierz">Dodaj produkty do swojej witryny na profilu albo skopiuj link do jednego z nich.</Topic></div>
            <div className="py-7"><Topic as="h3" icon={Send} tone="coral" title="Udostępnij">Wrzuć link do bio, rolki, relacji albo na grupę. Jeden link do profilu pokazuje całą Twoją witrynę.</Topic></div>
            <div className="py-7"><Topic as="h3" icon={PiggyBank} tone="teal" title="Zarabiaj">Za każdy zakup z Twojego linku dostajesz prowizję ustaloną przez twórcę. Widzisz ją w panelu.</Topic></div>
          </div>
        </div>
        {top > 0 && (
          <div className="self-start rounded-2xl bg-tint px-6 py-9 lg:px-12 lg:py-12">
            <h2 className="page-subtitle text-2xl lg:text-[2rem]">Ile możesz zarobić?</h2>
            <p className="mt-8 text-4xl font-medium tabular-nums lg:text-6xl">{formatPln(top * sales)}</p>
            <p className="mt-2 text-foreground/75">miesięcznie</p>
            <label className="mt-9 block text-foreground/75" htmlFor="sales">
              Sprzedaże miesięcznie z Twojego linku: <strong className="font-semibold text-foreground">{sales}</strong>
            </label>
            <input id="sales" type="range" min={1} max={100} value={sales} onChange={(e) => setSales(Number(e.target.value))} className="mt-3 w-full accent-primary" />
            <p className="mt-7 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">Przy najlepiej płatnym produkcie ({formatPln(top)} za sprzedaż). To przykład, nie obietnica zarobku.</p>
          </div>
        )}
      </section>

      <section id="produkty" className="mt-16 scroll-mt-6 lg:mt-28">
        <h2 className="page-subtitle text-2xl lg:text-[2rem]">Produkty, na których zarobisz najwięcej</h2>
        {!user && <p className="mt-2 text-foreground/75">Zaloguj się, żeby kopiować swoje linki i budować witrynę.</p>}
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-12">
          {(products ?? []).slice(0, visible).map((p) => (
            <article key={p.id} className="flex min-w-0 flex-col">
              <Link to="/product/$id" params={{ id: productUrlKey(p) }} className="group block">
                <div className="aspect-[4/3] overflow-hidden rounded-sm bg-muted">
                  {p.preview_url && <img src={p.preview_url} alt="" width={640} height={480} loading="lazy" className="size-full object-cover" />}
                </div>
                <p className="mt-3 text-lg font-semibold tabular-nums">{formatPln(p.earn)} <span className="text-sm font-normal text-muted-foreground">za sprzedaż</span></p>
                <h3 className="mt-1 line-clamp-2 break-words text-sm font-medium leading-5 underline-offset-4 group-hover:underline">{p.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{p.affiliate_commission_pct}% prowizji</p>
              </Link>
              {user && (
                <div className="mt-auto flex flex-col items-stretch gap-2 pt-3">
                  <CopyLink productId={p.id} productKey={productUrlKey(p)} userId={user.id} />
                  <PickButton userId={user.id} productId={p.id} size="sm" />
                </div>
              )}
            </article>
          ))}
        </div>
        {products && products.length === 0 && <p className="py-10 text-center text-muted-foreground">Na razie brak produktów z prowizją.</p>}
        {products && visible < products.length && (
          <div className="mt-10 flex justify-center">
            <Button variant="outline" className="h-11 rounded-full px-8" onClick={() => setVisible(visible + BATCH)}>Pokaż więcej</Button>
          </div>
        )}
      </section>
    </PageShell>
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

