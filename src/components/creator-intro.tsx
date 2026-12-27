import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { productUrlKey } from "@/lib/product-links";
import type { ProductCardData } from "@/components/product-card";

export function CreatorIntro() {
  return (
    <section aria-labelledby="creator-title" className="border-b border-border bg-muted/40">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-5 py-7 sm:px-8 sm:py-10 lg:flex-row lg:items-center lg:gap-12">
        <div>
          <h1 id="creator-title" className="font-editorial text-3xl font-normal leading-tight sm:text-5xl">Dobry pomysł zaczyna się tutaj.</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">E-booki, materiały do nauki i szablony. Odkrywaj produkty niezależnych twórców i znajdź coś dla siebie.</p>
        </div>
        <div className="shrink-0 lg:max-w-64">
          <Link to="/polecaj-i-zarabiaj" className="text-sm font-semibold text-primary underline underline-offset-4 hover:text-foreground">Polecaj produkty i zarabiaj prowizję</Link>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Wybierz materiały do swojej witryny i udostępnij je jednym linkiem.</p>
        </div>
      </div>
    </section>
  );
}

export function CreatorSteps({ guide }: { guide?: ProductCardData }) {
  return (
    <section id="dla-tworcow" className="border-t border-border bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 sm:py-16 md:grid-cols-2 md:items-center md:gap-16">
        <div>
          <h2 className="max-w-lg font-editorial text-3xl font-normal leading-tight sm:text-4xl">Twoje materiały.<br />Nowe możliwości.</h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">Dodaj swój e-book, planner lub szablon do marketplace’u. Po akceptacji pojawi się w katalogu, a dzięki afiliacji inni mogą polecać go za ustaloną przez Ciebie prowizję.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="shadow-none"><Link to="/auth" search={{ mode: "signup", next: "/sell" }}>Wystaw produkt</Link></Button>
            <Button asChild variant="outline" className="bg-transparent shadow-none"><Link to="/polecaj-i-zarabiaj">Zostań afiliantem</Link></Button>
          </div>
          <p className="mt-5 max-w-md text-xs leading-6 text-muted-foreground">Konto, wystawianie i sprzedaż bez opłat platformy dla twórcy. Opłaty serwisowe i płatnicze są doliczane kupującemu.</p>
          <Link to="/help" className="mt-2 inline-block text-xs text-muted-foreground underline underline-offset-4">Zasady sprzedaży</Link>
        </div>
        {guide ? (
          <Link to="/product/$id" params={{ id: productUrlKey(guide) }} className="group flex items-center gap-6 border-y border-border py-6 sm:gap-8">
            {guide.preview_url && <img src={guide.preview_url} alt={guide.title} width={240} height={320} className="aspect-[3/4] w-28 shrink-0 object-cover sm:w-36" loading="lazy" />}
            <div className="min-w-0">
              <h3 className="font-editorial text-2xl font-normal group-hover:underline underline-offset-4">Zacznij od dobrego planu.</h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Bezpłatny przewodnik sprzedaży na vlnd. Od pierwszego pomysłu do wystawienia produktu.</p>
              <span className="mt-4 inline-block text-sm font-medium text-primary underline underline-offset-4">Zobacz przewodnik</span>
            </div>
          </Link>
        ) : <div className="border-y border-border py-8"><h3 className="font-editorial text-2xl font-normal">Polecaj to, co warto.</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Stwórz własną witrynę z wybranymi produktami twórców. Otrzymuj prowizję, gdy ktoś kupi z Twojego polecenia.</p></div>}
      </div>
    </section>
  );
}
