import { Link } from "@tanstack/react-router";
import { ArrowUpRight, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { productUrlKey } from "@/lib/product-links";
import type { ProductCardData } from "@/components/product-card";

export function CreatorIntro() {
  return (
    <section className="border-b border-border bg-muted/40" aria-labelledby="creator-title">
      <div className="mx-auto grid max-w-7xl gap-4 px-5 py-5 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-medium text-primary">Marketplace produktów cyfrowych</p>
          <h1 id="creator-title" className="font-display text-2xl font-semibold leading-tight sm:text-4xl">E-booki, notatki i szablony.</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Kupuj od twórców, sprzedawaj własne pliki lub zarabiaj na poleceniach.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          <Link to="/polecaj-i-zarabiaj" className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline">Polecaj i zarabiaj <ArrowUpRight className="h-4 w-4" /></Link>
          <Button asChild variant="outline" className="h-10 bg-card"><Link to="/auth" search={{ mode: "signup", next: "/sell" }}>Zacznij sprzedawać <ArrowUpRight /></Link></Button>
        </div>
      </div>
    </section>
  );
}

export function CreatorSteps({ guide }: { guide?: ProductCardData }) {
  return (
    <section id="dla-tworcow" className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="mb-3 text-sm font-medium text-primary">Dla twórców</p><h2 className="font-display text-3xl font-semibold">Masz plik, który warto udostępnić?</h2></div>
          <Button asChild size="lg" className="w-fit h-11"><Link to="/auth" search={{ mode: "signup", next: "/sell" }}>Wystaw pierwszy produkt <ArrowUpRight /></Link></Button>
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
          <Button asChild variant="outline" size="lg" className="w-fit shrink-0"><Link to="/product/$id" params={{ id: productUrlKey(guide) }}>Zobacz przewodnik <ArrowUpRight /></Link></Button>
        </div>}
      </div>
    </section>
  );
}