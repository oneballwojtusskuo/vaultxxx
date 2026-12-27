import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { productUrlKey } from "@/lib/product-links";
import type { ProductCardData } from "@/components/product-card";

export function CreatorIntro() {
  return (
    <section className="page-width pt-6 sm:pt-9" aria-labelledby="creator-title">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center lg:gap-12">
        <div className="min-w-0">
          <h1 id="creator-title" className="max-w-2xl text-[28px] font-semibold leading-[1.15] sm:text-[38px]">
            Znajdź materiał, którego potrzebujesz.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            E-booki, notatki i szablony prosto od twórców. Wybierz coś dla siebie i pobierz po zakupie.
          </p>
        </div>
        <div className="border-l-2 border-primary bg-secondary px-4 py-3.5">
          <h2 className="font-sans text-sm font-semibold tracking-normal">Polecaj i zarabiaj</h2>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            Dodaj produkty do swojej witryny i otrzymuj prowizję za sprzedaż z polecenia.
          </p>
          <Link
            to="/polecaj-i-zarabiaj"
            className="mt-2 inline-flex min-h-8 items-center text-sm font-medium text-primary underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            Zobacz, jak to działa
          </Link>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ["Dodaj plik i okładkę", "Napisz, co kupujący znajdzie w środku."],
  ["Ustal cenę i licencję", "Przy płatnym produkcie połącz konto Stripe, na nie trafią pieniądze."],
  [
    "Wyślij link swoim odbiorcom",
    "Po akceptacji produkt jest w katalogu. Możesz też dać prowizję osobom, które go polecą.",
  ],
] as const;

export function CreatorSteps({ guide }: { guide?: ProductCardData }) {
  return (
    <section id="dla-tworcow" className="scroll-mt-20 border-t border-border">
      <div className="page-width grid gap-8 py-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div>
          <h2 className="text-2xl font-bold">Sprzedawaj na vlnd</h2>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Konto, wystawianie i sprzedaż są bez opłat dla twórcy. Opłatę serwisową i płatniczą
            dopłaca kupujący.{" "}
            <Link to="/help" className="text-foreground underline underline-offset-4 hover:text-primary">
              Zasady sprzedaży
            </Link>
          </p>
          <Button asChild size="lg" className="mt-5 px-5">
            <Link to="/auth" search={{ mode: "signup", next: "/sell" }}>
              Wystaw produkt
            </Link>
          </Button>
          {guide && (
            <p className="mt-4 text-sm text-muted-foreground">
              Pierwszy raz?{" "}
              <Link
                to="/product/$id"
                params={{ id: productUrlKey(guide) }}
                className="text-foreground underline underline-offset-4 hover:text-primary"
              >
                Pobierz darmowy przewodnik sprzedaży
              </Link>
            </p>
          )}
        </div>
        <ol className="list-decimal space-y-4 pl-5 marker:font-semibold marker:text-foreground">
          {STEPS.map(([title, text]) => (
            <li key={title} className="pl-2">
              <span className="font-semibold">{title}</span>
              <p className="mt-0.5 text-[15px] leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
