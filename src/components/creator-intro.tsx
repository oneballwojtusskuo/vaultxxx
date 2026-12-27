import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogueBuyerPriceOf, formatPrice } from "@/lib/pricing";
import { productUrlKey } from "@/lib/product-links";
import type { ProductCardData } from "@/components/product-card";

export function CreatorIntro({ products = [] }: { products?: ProductCardData[] }) {
  const covers = products.filter((p) => p.preview_url).slice(0, 2);
  return (
    <section className="border-b border-border" aria-labelledby="creator-title">
      <div className="marketplace-shell grid items-center gap-8 py-9 sm:py-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-16">
        <div>
          <p className="mb-5 text-sm text-muted-foreground">Marketplace produktów cyfrowych</p>
          <h1 id="creator-title" className="editorial-heading max-w-xl text-[2.4rem] sm:text-5xl lg:text-[3.6rem]">Dobre materiały.<br /><span className="text-primary">Od ludzi, którzy je tworzą.</span></h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">E-booki, materiały do nauki i szablony do pracy. Znajdź coś dla siebie lub wystaw własny produkt na VLND.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-11 px-5"><a href="#odkrywaj">Odkrywaj produkty</a></Button>
            <Button asChild variant="outline" size="lg" className="h-11 px-5"><Link to="/auth" search={{ mode: "signup", next: "/sell" }}>Zacznij sprzedawać</Link></Button>
          </div>
          <div className="mt-6 border-t border-border pt-4 text-sm">
            <Link to="/polecaj-i-zarabiaj" className="font-medium text-primary underline underline-offset-4 hover:text-foreground">Polecaj produkty i zarabiaj prowizję</Link>
          </div>
        </div>
        {covers.length > 0 && <div className="editorial-products" aria-label="Produkty z katalogu VLND">
          {covers.map((product, index) => <Link key={product.id} to="/product/$id" params={{ id: productUrlKey(product) }} className="group min-w-0">
            <div className="aspect-[4/3] overflow-hidden rounded-sm bg-muted"><img src={product.preview_url!} alt={product.title} width={480} height={360} fetchPriority={index === 0 ? "high" : "auto"} className="h-full w-full object-cover" /></div>
            <div className="mt-3 flex flex-col items-start justify-between gap-1 sm:flex-row sm:gap-3"><h2 className="line-clamp-2 text-sm font-medium leading-5 group-hover:text-primary">{product.title}</h2><span className="shrink-0 text-sm font-semibold">{Number(product.price) === 0 ? "Bezpłatny" : `${product.currency.toUpperCase() === "PLN" ? "od " : ""}${formatPrice(catalogueBuyerPriceOf(product.price, product.currency), product.currency)}`}</span></div>
            <p className="mt-1 text-xs text-muted-foreground">{product.category?.name ?? "Produkt cyfrowy"}</p>
          </Link>)}
        </div>}
      </div>
    </section>
  );
}

export function MarketplaceOpportunities({ products = [] }: { products?: ProductCardData[] }) {
  const tradable = products.filter((p) => p.is_tradable).slice(0, 3);
  return <section className="border-y border-border bg-card" aria-labelledby="opportunities-title">
    <div className="marketplace-shell grid gap-10 py-12 md:grid-cols-2 md:gap-16 sm:py-16">
      <div className="min-w-0">
        <h2 id="opportunities-title" className="editorial-heading text-3xl">Polecaj to, co warto.</h2>
        <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">Dodaj wybrane produkty twórców do własnej witryny. Udostępniaj jeden link i otrzymuj prowizję za zakupy z Twojego polecenia.</p>
        <Button asChild variant="outline" className="mt-6"><Link to="/polecaj-i-zarabiaj">Poznaj afiliację na VLND</Link></Button>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Stawkę prowizji ustala twórca. Polecenie nie gwarantuje sprzedaży.</p>
      </div>
      <div className="min-w-0 border-t border-border pt-8 md:border-l md:border-t-0 md:pl-12 md:pt-0">
        <h2 className="editorial-heading text-3xl">Nie tylko kupowanie.</h2>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Masz własny materiał? Przy produktach oznaczonych „wymiana” możesz zaproponować twórcy wymianę plików.</p>
        {tradable.length > 0 && <div className="mt-5 divide-y divide-border">{tradable.map((p) => <Link key={p.id} to="/product/$id" params={{ id: productUrlKey(p) }} className="flex items-center gap-3 py-3 text-sm hover:text-primary">{p.preview_url && <img src={p.preview_url} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-sm object-cover" />}<span className="line-clamp-2">{p.title}</span></Link>)}</div>}
        <Link to="/browse" search={{ tradableOnly: true }} hash="odkrywaj" resetScroll={false} className="mt-5 inline-block text-sm font-medium text-primary underline underline-offset-4">Zobacz produkty do wymiany</Link>
      </div>
    </div>
  </section>;
}

export function CreatorSteps({ guide }: { guide?: ProductCardData }) {
  return (
    <section id="dla-tworcow" className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="mb-3 text-sm font-medium text-primary">Dla twórców</p><h2 className="editorial-heading text-3xl">Masz plik, który warto udostępnić?</h2></div>
          <Button asChild size="lg" className="w-fit h-11"><Link to="/auth" search={{ mode: "signup", next: "/sell" }}>Wystaw pierwszy produkt</Link></Button>
        </div>
        <ol className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
          {[
            ["Dodaj swój materiał", "Wgraj plik i okładkę. Opisz, co kupujący znajdzie w środku."],
            ["Ustal warunki", "Wybierz cenę i licencję. Przy płatnym produkcie połącz konto Stripe."],
            ["Podziel się linkiem", "Po akceptacji produkt pojawi się na vlnd. Wyślij jego link swoim odbiorcom."],
          ].map(([title, text], i) => <li key={title} className="border-t border-border pt-5"><span className="text-sm font-medium text-primary">0{i + 1}</span><h3 className="mt-3 text-lg font-semibold">{title}</h3><p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{text}</p></li>)}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs leading-relaxed text-muted-foreground"><p>Opłaty serwisowe i płatnicze są doliczane kupującemu.</p><Link to="/help" className="font-medium text-primary underline underline-offset-4">Sprawdź zasady sprzedaży</Link></div>
        {guide && <div className="mt-12 flex flex-col justify-between gap-5 border-t border-border pt-8 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            {guide.preview_url ? <img src={guide.preview_url} alt="Okładka przewodnika sprzedaży vlnd" className="h-24 w-18 shrink-0 rounded-sm object-cover" loading="lazy" /> : <FileText className="h-10 w-10 shrink-0 text-primary" />}
            <div><p className="text-xs font-medium text-primary">Bezpłatny przewodnik</p><h3 className="mt-2 text-xl font-semibold">Zacznij od dobrego planu.</h3><p className="mt-2 text-sm text-muted-foreground">Przeczytaj przewodnik sprzedaży na vlnd, zanim wystawisz pierwszy produkt.</p></div>
          </div>
          <Button asChild variant="outline" size="lg" className="w-fit shrink-0"><Link to="/product/$id" params={{ id: productUrlKey(guide) }}>Zobacz przewodnik</Link></Button>
        </div>}
      </div>
    </section>
  );
}