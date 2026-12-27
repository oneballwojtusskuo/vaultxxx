import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { productUrlKey } from "@/lib/product-links";
import type { ProductCardData } from "@/components/product-card";

export function CreatorIntro() {
  return (
    <section className="page-width pt-6 sm:pt-10" aria-labelledby="creator-title">
      <h1 id="creator-title" className="text-2xl font-bold leading-tight sm:text-4xl">
        E-booki, notatki i szablony od twórców
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
        Płacisz i od razu pobierasz plik. Możesz też{" "}
        <Link
          to="/auth"
          search={{ mode: "signup", next: "/sell" }}
          className="text-foreground underline underline-offset-4 hover:text-primary"
        >
          wystawić własny
        </Link>
        , bez opłat dla sprzedającego<span className="hidden md:inline">
          , albo{" "}
          <Link
            to="/polecaj-i-zarabiaj"
            className="text-foreground underline underline-offset-4 hover:text-primary"
          >
            polecać cudze i dostawać prowizję
          </Link>
        </span>
        .
      </p>
      <Link
        to="/polecaj-i-zarabiaj"
        className="mt-4 flex items-center justify-between gap-3 rounded-md border border-border px-3.5 py-3 active:bg-muted md:hidden"
      >
        <span className="min-w-0">
          <span className="block text-sm font-semibold">Polecaj i zarabiaj</span>
          <span className="block text-[13px] text-muted-foreground">
            Prowizja za sprzedaż z Twojego linku
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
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
