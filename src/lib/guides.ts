export type GuideSection = { heading: string; paragraphs: string[]; bullets?: string[] };
export type Guide = {
  slug: string;
  title: string;
  description: string;
  published: string;
  intro: string;
  sections: GuideSection[];
};

export const GUIDES: Guide[] = [
  {
    slug: "gdzie-sprzedawac-produkty-cyfrowe",
    title: "Gdzie sprzedawać produkty cyfrowe w Polsce? Porównanie opcji",
    description:
      "E-booki, notatki, szablony i poradniki PDF – sprawdź, gdzie najlepiej sprzedawać produkty cyfrowe w Polsce: własny sklep, platformy zagraniczne czy polski marketplace z BLIK.",
    published: "2026-12-12",
    intro:
      "Masz e-booka, notatki do matury, planer albo poradnik w PDF i zastanawiasz się, gdzie go sprzedać? Poniżej porównujemy najpopularniejsze opcje dostępne dla twórców w Polsce – bez marketingowego zadęcia, z ich realnymi plusami i minusami.",
    sections: [
      {
        heading: "Co warto sprawdzić przed wyborem platformy",
        paragraphs: ["Zanim wrzucisz plik gdziekolwiek, porównaj kilka rzeczy, które najbardziej wpływają na sprzedaż:"],
        bullets: [
          "Metody płatności – polscy kupujący najczęściej płacą BLIK-iem. Brak BLIK-a to często porzucony koszyk.",
          "Koszty stałe – abonament miesięczny zjada zarobek, gdy dopiero zaczynasz.",
          "Automatyczna dostawa – kupujący powinien dostać plik od razu, bez Twojego udziału.",
          "Ruch – czy platforma sama przyprowadza kupujących, czy musisz ich ściągać wyłącznie ze swoich social mediów.",
          "Wypłaty – jak i kiedy pieniądze trafiają na Twoje konto.",
        ],
      },
      {
        heading: "1. Własny sklep internetowy",
        paragraphs: [
          "Własny sklep daje pełną kontrolę nad wyglądem i marką. W praktyce wymaga jednak opłacenia platformy sklepowej, skonfigurowania płatności, regulaminu i dostawy plików. Ma sens, gdy masz już dużą społeczność i regularną sprzedaż.",
        ],
      },
      {
        heading: "2. Zagraniczne platformy dla twórców",
        paragraphs: [
          "Serwisy takie jak Gumroad czy Payhip są popularne na świecie i proste w obsłudze. Są jednak nastawione na klientów zagranicznych: interfejs i płatności nie zawsze pasują do polskiego kupującego, a ruch z samej platformy rzadko dotyczy polskojęzycznych materiałów.",
        ],
      },
      {
        heading: "3. Polskie strony z linkiem do sprzedaży",
        paragraphs: [
          "Wielu twórców z Instagrama i TikToka sprzedaje przez polskie narzędzia typu „link w bio”. To wygodne, ale cała sprzedaż zależy od Twojego zasięgu – produkt nie jest widoczny w żadnym wspólnym katalogu, więc nowi kupujący trafiają do Ciebie tylko z Twoich postów.",
        ],
      },
      {
        heading: "4. Marketplace produktów cyfrowych – VLND",
        paragraphs: [
          "VLND to polski marketplace plików cyfrowych. Wystawienie produktu jest darmowe, kupujący płaci BLIK-iem lub kartą, a plik trafia do niego automatycznie po opłaceniu. Twój produkt pojawia się w katalogu, więc mogą go znaleźć osoby, które nie znają jeszcze Twojego profilu.",
          "Dodatkowo inni użytkownicy mogą polecać Twój produkt w programie „Polecaj i zarabiaj” – dostają prowizję, którą sam ustalasz, a Ty zyskujesz sprzedaż z ich zasięgów.",
        ],
        bullets: [
          "Darmowe wystawianie, bez abonamentu",
          "Płatność BLIK-iem i kartą",
          "Automatyczna dostawa pliku po zakupie",
          "Własny profil twórcy z wszystkimi produktami",
          "Program poleceń, który rozkręca sprzedaż",
        ],
      },
      {
        heading: "Co najlepiej sprzedaje się jako produkt cyfrowy",
        paragraphs: [
          "Najlepiej działają materiały, które rozwiązują konkretny problem: notatki i opracowania do egzaminów, e-booki poradnikowe, planery i szablony, przewodniki z konkretnej dziedziny. Kluczowe jest, by plik był Twoim własnym dziełem albo żebyś miał prawo go sprzedawać.",
        ],
      },
      {
        heading: "Podsumowanie",
        paragraphs: [
          "Jeśli dopiero zaczynasz i nie chcesz płacić abonamentu ani konfigurować płatności, najprościej jest wystawić produkt na marketplace z polskimi płatnościami. Możesz jednocześnie dalej promować go w swoich social mediach – link do produktu lub profilu na VLND wstawisz wszędzie.",
        ],
      },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
