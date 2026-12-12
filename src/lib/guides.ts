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
  {
    slug: "zarabianie-na-polecaniu-produktow-cyfrowych",
    title: "Zarabianie na polecaniu produktów cyfrowych – poradnik afiliacji dla początkujących",
    description:
      "Jak zarabiać na poleceniach bez własnego produktu? Poradnik afiliacji krok po kroku: wybór produktów, link polecający, gdzie go udostępniać na TikToku, Instagramie i Facebooku oraz najczęstsze błędy.",
    published: "2026-12-12",
    intro:
      "Nie masz własnego e-booka ani kursu, ale masz konto na TikToku, Instagramie, Facebooku albo po prostu znajomych, którzy szukają materiałów do nauki czy poradników? Możesz zarabiać na polecaniu cudzych produktów cyfrowych. To tzw. marketing afiliacyjny – twórca płaci Ci prowizję od każdej sprzedaży, która przyszła z Twojego linku. W tym poradniku wyjaśniamy, jak to działa, od czego zacząć i jak robić to uczciwie, żeby ludzie faktycznie kupowali.",
    sections: [
      {
        heading: "Czym jest afiliacja i dlaczego produkty cyfrowe są do niej idealne",
        paragraphs: [
          "Afiliacja (program partnerski, program poleceń) to układ, w którym polecasz cudzy produkt, a za każdą sprzedaż z Twojego polecenia dostajesz procent od ceny. Nie musisz niczego tworzyć, wysyłać ani obsługiwać klientów – Twoją rolą jest dotarcie do osób, którym dany produkt się przyda.",
          "Produkty cyfrowe – e-booki, notatki, planery, szablony, poradniki PDF – nadają się do tego szczególnie dobrze. Kupujący dostaje plik od razu po zapłacie, nie ma kosztów wysyłki ani zwrotów z powodu uszkodzeń w transporcie, a twórca może zaoferować wyższą prowizję niż w przypadku produktów fizycznych.",
        ],
      },
      {
        heading: "Dla kogo jest zarabianie na polecaniu",
        paragraphs: ["Afiliacja sprawdza się najlepiej, gdy masz już jakiekolwiek miejsce, w którym ludzie Cię słuchają. Nie musi to być duże konto:"],
        bullets: [
          "Uczniowie i studenci – polecanie notatek i opracowań na grupach klasowych, roku czy w społecznościach maturalnych.",
          "Twórcy na TikToku i Instagramie z niszowym kontem (nauka, samorozwój, biznes, motoryzacja, rodzicielstwo).",
          "Administratorzy grup i stron na Facebooku, kanałów na Discordzie lub Telegramie.",
          "Osoby prowadzące bloga, newsletter albo kanał na YouTube.",
          "Twórcy, którzy sprzedają własne produkty i chcą uzupełnić ofertę o materiały innych autorów z tej samej tematyki.",
        ],
      },
      {
        heading: "Jak działa polecanie na VLND krok po kroku",
        paragraphs: [
          "Na VLND każdy twórca może włączyć prowizję dla polecających i sam ustala jej wysokość przy swoim produkcie. Ty wybierasz, co chcesz polecać, i dostajesz link powiązany z Twoim kontem.",
        ],
        bullets: [
          "1. Załóż darmowe konto na vlnd.pl.",
          "2. Wejdź w zakładkę „Polecaj i zarabiaj” i przejrzyj produkty, przy których twórcy oferują prowizję.",
          "3. Dodaj wybrane produkty do swojego profilu – możesz wybrać kilka z jednej tematyki.",
          "4. Udostępniaj link do konkretnego produktu albo jeden link do swojego profilu, na którym widać wszystkie polecane materiały.",
          "5. Gdy ktoś kupi z Twojego linku, prowizja jest naliczana automatycznie. Kupujący płaci normalnie, np. BLIK-iem, i od razu dostaje plik.",
        ],
      },
      {
        heading: "Jak wybrać produkty, które naprawdę będą się sprzedawać",
        paragraphs: [
          "Najczęstszy błąd początkujących to polecanie wszystkiego naraz. Lepiej wybrać kilka produktów, które pasują do Ciebie i Twoich odbiorców. Zwróć uwagę na:",
        ],
        bullets: [
          "Dopasowanie do tematyki konta – jeśli mówisz o nauce, polecaj notatki i planery, a nie poradniki motoryzacyjne.",
          "Konkretny problem, który produkt rozwiązuje – „notatki z WOS-u do matury” sprzedają się łatwiej niż ogólny „e-book o sukcesie”.",
          "Jakość okładki i opisu – ludzie oceniają produkt w kilka sekund. Dobra okładka i jasny opis zwiększają szansę na zakup.",
          "Cena – tańsze materiały kupuje się pod wpływem impulsu, droższe wymagają więcej zaufania i lepszego uzasadnienia.",
          "Wysokość prowizji – ważna, ale nie najważniejsza. Wyższy procent od produktu, którego nikt nie kupi, da mniej niż niższy od bestsellera.",
        ],
      },
      {
        heading: "Gdzie udostępniać link polecający",
        paragraphs: [
          "Link sam się nie sprzeda – trzeba go pokazać ludziom we właściwym momencie. Oto miejsca, które działają najlepiej:",
        ],
        bullets: [
          "Link w bio na Instagramie i TikToku – najlepiej link do Twojego profilu na VLND, żeby jeden adres prowadził do wszystkich poleceń.",
          "Krótkie filmy i rolki – pokaż, co jest w środku pliku, jak go używasz albo jaki problem Ci rozwiązał.",
          "Relacje (stories) – szybkie polecenie z naklejką z linkiem działa dobrze przy nowych produktach.",
          "Grupy na Facebooku i Discordzie – tam, gdzie regulamin grupy na to pozwala. Odpowiadaj na konkretne pytania zamiast wrzucać sam link.",
          "Wiadomości prywatne do znajomych, którzy realnie szukają takiego materiału – bez masowego spamowania.",
          "Opis pod filmem na YouTube, wpis na blogu lub newsletter.",
        ],
      },
      {
        heading: "Jak polecać, żeby ludzie kupowali – praktyczne wskazówki",
        paragraphs: [
          "Ludzie kupują od osób, którym ufają. Dlatego najlepiej sprawdza się polecanie szczere i konkretne, a nie nachalna reklama.",
        ],
        bullets: [
          "Mów, dla kogo jest produkt i co konkretnie daje, np. „ułożone zagadnienia z WOS-u, które oszczędzą Ci kilka wieczorów”.",
          "Pokazuj fragmenty, podgląd albo efekty zamiast samych zachwytów.",
          "Publikuj regularnie – jeden post rzadko przynosi sprzedaż, seria kilku materiałów działa znacznie lepiej.",
          "Wykorzystuj sezon: przed maturami, sesją, egzaminem ósmoklasisty czy nowym rokiem ludzie częściej szukają materiałów.",
          "Odpowiadaj na komentarze i pytania – często to właśnie rozmowa przekonuje do zakupu.",
        ],
      },
      {
        heading: "Najczęstsze błędy w afiliacji",
        paragraphs: ["Tych rzeczy lepiej unikać, jeśli chcesz zarabiać dłużej niż przez tydzień:"],
        bullets: [
          "Spamowanie tym samym linkiem w dziesiątkach grup – kończy się usunięciem postów albo blokadą konta.",
          "Obiecywanie rzeczy, których produkt nie daje – rozczarowany kupujący więcej Ci nie zaufa.",
          "Polecanie produktów, których nawet nie przejrzałeś.",
          "Ukrywanie, że link jest polecający – lepiej uczciwie napisać, że dostajesz prowizję. Na wielu platformach treści reklamowe trzeba oznaczać.",
          "Poddawanie się po pierwszym poście bez sprzedaży.",
        ],
      },
      {
        heading: "Ile można zarobić na polecaniu",
        paragraphs: [
          "Nie ma jednej odpowiedzi – zarobek zależy od liczby osób, do których docierasz, dopasowania produktów i wysokości prowizji ustawionej przez twórcę. Na początku to zwykle drobne kwoty, które rosną razem z zasięgiem i zaufaniem odbiorców. Prosty rachunek: prowizja 20% od pliku za 30 zł to 6 zł od każdej sprzedaży, więc 50 sprzedaży w miesiącu daje 300 zł – bez tworzenia własnego produktu.",
          "Traktuj to jako dodatkowy dochód, który możesz rozwijać krok po kroku, a nie sposób na szybkie bogactwo.",
        ],
      },
      {
        heading: "Czy trzeba mieć firmę, żeby zarabiać na poleceniach",
        paragraphs: [
          "Przy niewielkich, okazjonalnych kwotach wiele osób zaczyna bez zakładania działalności, ale zasady podatkowe zależą od Twojej sytuacji, wysokości dochodu i tego, czy działasz regularnie. Jeśli zarobki zaczną rosnąć, sprawdź aktualne przepisy lub skonsultuj się z księgową. Osoby niepełnoletnie powinny ustalić to także z rodzicem lub opiekunem.",
        ],
      },
      {
        heading: "Podsumowanie",
        paragraphs: [
          "Zarabianie na polecaniu produktów cyfrowych to jeden z najprostszych sposobów, żeby zacząć zarabiać w internecie bez własnego produktu. Wybierz kilka materiałów pasujących do Twoich odbiorców, dodaj je do profilu na VLND, udostępniaj jeden link i polecaj szczerze. Konto jest darmowe – możesz zacząć jeszcze dziś w zakładce „Polecaj i zarabiaj”.",
        ],
      },
    ],
  },
  {
    slug: "czym-jest-vlnd",
    title: "Czym jest VLND? Polski marketplace produktów cyfrowych – jak działa i dla kogo",
    description:
      "VLND (vlnd.pl) to polski marketplace plików cyfrowych: e-booków, notatek, poradników i szablonów. Darmowe wystawianie, płatność BLIK-iem, automatyczna dostawa i program poleceń z prowizją.",
    published: "2026-12-12",
    intro:
      "VLND (vlnd.pl) to polska platforma, na której twórcy sprzedają pliki cyfrowe – e-booki, notatki, poradniki, planery i szablony – a kupujący płacą BLIK-iem lub kartą i od razu dostają plik. Poniżej zebraliśmy w jednym miejscu najważniejsze informacje o tym, czym jest VLND, jak działa i dla kogo jest.",
    sections: [
      {
        heading: "VLND w skrócie",
        paragraphs: ["Najważniejsze fakty o platformie:"],
        bullets: [
          "Nazwa i adres: VLND, vlnd.pl",
          "Rodzaj serwisu: polski marketplace produktów cyfrowych (tylko pliki, bez towarów fizycznych)",
          "Start serwisu: 2026 rok",
          "Wystawianie produktów: darmowe, bez abonamentu",
          "Płatności: BLIK, karta i Przelewy24",
          "Dostawa: automatyczna – plik dostępny od razu po opłaceniu i wysłany e-mailem",
          "Wypłaty dla twórców: przez Stripe na konto bankowe",
          "Program poleceń: „Polecaj i zarabiaj” – prowizja za polecanie cudzych produktów",
          "Język i rynek: polski, ceny w złotówkach",
        ],
      },
      {
        heading: "Co można kupić na VLND",
        paragraphs: [
          "W katalogu znajdziesz materiały tworzone przez polskich twórców: notatki i opracowania do matury i egzaminu ósmoklasisty, e-booki i poradniki (m.in. rozwój osobisty, komunikacja, biznes, transport), planery, szablony, opowiadania oraz archiwalne materiały. Każdy produkt ma własną stronę z opisem, ceną i profilem twórcy.",
        ],
      },
      {
        heading: "Jak działa sprzedaż dla twórców",
        paragraphs: ["Wystawienie produktu zajmuje kilka minut:"],
        bullets: [
          "Zakładasz darmowe konto (e-mail lub Google).",
          "Podpinasz wypłaty przez Stripe, żeby otrzymywać pieniądze na konto bankowe.",
          "Dodajesz plik (np. PDF lub ZIP), tytuł, opis, okładkę i cenę.",
          "Po akceptacji produkt pojawia się w katalogu i na Twoim profilu twórcy.",
          "Udostępniasz link w bio, na TikToku, Instagramie czy w grupach – kupujący płaci, a plik dostarcza się sam.",
        ],
      },
      {
        heading: "Ile to kosztuje",
        paragraphs: [
          "Wystawianie jest darmowe i nie ma abonamentu. Twórca otrzymuje ustaloną przez siebie cenę produktu, a do ceny płaconej przez kupującego doliczana jest opłata serwisowa platformy oraz koszt wybranej metody płatności. Dokładne zasady opisuje regulamin serwisu.",
        ],
      },
      {
        heading: "Bezpieczeństwo zakupów",
        paragraphs: [
          "Płatności obsługuje Stripe. Po zakupie środki przez krótki czas pozostają w depozycie, zanim trafią do twórcy – dzięki temu w razie problemu z plikiem kupujący może zgłosić sprawę, a platforma ją rozpatruje. Kupić można też bez wcześniejszego zakładania konta – plik przychodzi na podany adres e-mail.",
        ],
      },
      {
        heading: "Polecaj i zarabiaj – program afiliacyjny",
        paragraphs: [
          "Nie musisz mieć własnego produktu, żeby zarabiać na VLND. W zakładce „Polecaj i zarabiaj” wybierasz produkty innych twórców, dodajesz je do swojego profilu i udostępniasz jeden link. Gdy ktoś kupi z Twojego polecenia, dostajesz prowizję ustaloną przez twórcę danego produktu.",
        ],
      },
      {
        heading: "Dla kogo jest VLND",
        paragraphs: [],
        bullets: [
          "Twórców z Instagrama i TikToka, którzy sprzedają e-booki lub poradniki i chcą płatności BLIK-iem bez własnego sklepu.",
          "Uczniów i studentów, którzy chcą sprzedawać notatki i opracowania.",
          "Osób z zasięgami, które chcą zarabiać na polecaniu produktów innych.",
          "Kupujących szukających polskich materiałów cyfrowych z natychmiastowym dostępem.",
        ],
      },
      {
        heading: "Dlaczego warto wybrać VLND",
        paragraphs: [
          "W porównaniu z zagranicznymi platformami VLND jest w całości po polsku i obsługuje BLIK, którym płaci większość polskich kupujących. W porównaniu z narzędziami „link w bio” produkty trafiają do wspólnego katalogu, więc mogą je znaleźć osoby spoza Twoich obserwujących, a program poleceń pozwala innym sprzedawać za Ciebie.",
        ],
      },
      {
        heading: "Najczęstsze pytania",
        paragraphs: [
          "Czy wystawianie na VLND jest płatne? Nie – wystawianie jest darmowe.",
          "Jak kupujący płaci? BLIK-iem, kartą lub Przelewami24.",
          "Kiedy kupujący dostaje plik? Od razu po potwierdzeniu płatności.",
          "Czy mogę sprzedawać produkty fizyczne? Nie, VLND obsługuje wyłącznie pliki cyfrowe.",
          "Jak zacząć? Wejdź na vlnd.pl, załóż darmowe konto i dodaj pierwszy produkt albo wybierz produkty do polecania.",
        ],
      },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
