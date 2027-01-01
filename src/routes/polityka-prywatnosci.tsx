import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DocLayout, DocSection } from "@/components/doc-layout";

import {
  OPERATOR_NAME,
  OPERATOR_LEGAL_FORM,
  OPERATOR_ADDRESS,
  OPERATOR_CONTACT,
} from "@/lib/operator";

import { SERVICE_LAUNCH_DATE, PRIVACY_REVISION_DATE, formatLegalDate } from "@/lib/legal-dates";

const LAUNCH_DATE = formatLegalDate(SERVICE_LAUNCH_DATE);
const UPDATED_DATE = formatLegalDate(PRIVACY_REVISION_DATE);

export const Route = createFileRoute("/polityka-prywatnosci")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Polityka Prywatności i Cookies — vlnd" },
      {
        name: "description",
        content:
          "Polityka Prywatności i Polityka Plików Cookies platformy vlnd — dane użytkowników, płatności i prawa wynikające z RODO. Zasady przetwarzania danych Kupujących i Sprzedawców, dostarczanie plików cyfrowych i rozliczenia Stripe Connect.",
      },
      { property: "og:title", content: "Polityka Prywatności i Cookies — vlnd" },
      {
        property: "og:description",
        content:
          "Jak vlnd przetwarza dane osobowe użytkowników marketplace'u cyfrowego zgodnie z RODO, ustawą o ochronie danych osobowych; zakupy plików, płatności i wypłaty.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      ...SHARE_IMAGE_META,
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <DocLayout
      title="Polityka Prywatności i Polityka Plików Cookies"
      meta={<>
            Start serwisu: {LAUNCH_DATE} r. Wersja dokumentu: {UPDATED_DATE} r. Kontakt w sprawach prywatności:{" "}
            <a className="underline hover:text-foreground" href={`mailto:${OPERATOR_CONTACT}`}>
              {OPERATOR_CONTACT}
            </a>
            .
      </>}
    >
            <DocSection title="§ 1. Administrator danych osobowych">
              <p>
                Administratorem danych osobowych i operatorem Platformy VLND jest{" "}
                <b>{OPERATOR_NAME}</b>, {OPERATOR_LEGAL_FORM}, adres do korespondencji:{" "}
                {OPERATOR_ADDRESS} (dalej: <b>„Administrator”</b> lub <b>„Operator”</b>).
                Kontakt w sprawach prywatności i wykonywania praw wynikających z RODO:{" "}
                <a className="underline" href={`mailto:${OPERATOR_CONTACT}`}>
                  {OPERATOR_CONTACT}
                </a>
                .
              </p>
              <p>
                Podstawą prawną niniejszej Polityki jest Rozporządzenie Parlamentu Europejskiego i
                Rady (UE) 2016/679 z dnia 27 kwietnia 2016 r. w sprawie ochrony osób fizycznych w
                związku z przetwarzaniem danych osobowych i w sprawie swobodnego przepływu takich
                danych (<b>„RODO”</b>), ustawa z dnia 10 maja 2018 r. o ochronie danych osobowych,
                ustawa z dnia 18 lipca 2002 r. o świadczeniu usług drogą elektroniczną, ustawa z
                dnia 12 lipca 2024 r. — Prawo komunikacji elektronicznej (Dz.U. z 2024 r. poz. 1221, z późn. zm.),
                w szczególności art. 398 i 399 obowiązujące od 10 listopada 2024 r., oraz właściwe przepisy
                podatkowe i rachunkowe.
              </p>
            </DocSection>

            <DocSection title="§ 2. Kategorie zbieranych danych i cele przetwarzania">
              <p>
                Zakres przetwarzanych danych zależy od roli Użytkownika oraz od zakresu korzystania
                z Platformy. Poniżej wskazano cele, kategorie danych oraz podstawy prawne
                przetwarzania.
              </p>

              <h3 className="font-semibold text-foreground pt-2">A. Dane Kupujących</h3>
              <ul>
                <li>
                  <b>Zakres danych:</b> adres e-mail, hasło (w postaci zaszyfrowanego skrótu), nazwa
                  użytkownika, adres IP, dane urządzenia i przeglądarki, historia zakupów, dane
                  transakcji (kwota, produkt, data), dane rozliczeniowe (imię, nazwisko, adres,
                  opcjonalnie NIP na potrzeby faktury), treść wiadomości wysyłanych do Sprzedawców,
                  treść zgłoszeń reklamacyjnych i sporów escrow.
                </li>
                <li>
                  <b>Cele i podstawy prawne:</b>
                  <ul>
                    <li>
                      świadczenie usług drogą elektroniczną (założenie i utrzymanie Konta,
                      dostarczanie Produktów Cyfrowych) — <b>art. 6 ust. 1 lit. b RODO</b>{" "}
                      (wykonanie umowy);
                    </li>
                    <li>
                      obsługa płatności powierniczych (escrow) i rozliczeń — art. 6 ust. 1 lit. b i
                      lit. c RODO;
                    </li>
                    <li>
                      obsługa reklamacji, sporów oraz procedury Notice &amp; Takedown — art. 6 ust.
                      1 lit. b, c i f RODO (prawnie uzasadniony interes Administratora polegający na
                      obsłudze roszczeń);
                    </li>
                    <li>
                      wypełnianie obowiązków podatkowych, księgowych i rachunkowych — art. 6 ust. 1
                      lit. c RODO w związku z ustawą o rachunkowości oraz ustawami podatkowymi.
                    </li>
                  </ul>
                </li>
              </ul>

              <h3 className="font-semibold text-foreground pt-2">B. Dane Sprzedawców / Twórców</h3>
              <ul>
                <li>
                  <b>Zakres danych:</b> wszystkie dane wskazane w punkcie A, a ponadto: imię i
                  nazwisko lub firma, adres zamieszkania lub siedziby, kraj rezydencji podatkowej,
                  identyfikator podatkowy (NIP, TIN lub VAT-UE), jeżeli jest niezbędny do rozliczeń
                  lub wymagany właściwymi przepisami, identyfikator konta Stripe Connect i status
                  jego weryfikacji, informacje o
                  wysokości uzyskanego wynagrodzenia, dane oferowanych Produktów Cyfrowych i
                  metadanych z nimi związanych.
                </li>
                <li>
                  <b>Cele i podstawy prawne:</b>
                  <ul>
                    <li>
                      umożliwienie sprzedaży Produktów Cyfrowych, wypłata środków ze escrow i
                      rozliczenie prowizji — art. 6 ust. 1 lit. b RODO;
                    </li>
                    <li>
                      wypełnienie mających zastosowanie obowiązków podatkowych i księgowych
                      związanych z rozliczeniami Platformy — art. 6 ust. 1 lit. c RODO.
                      Dostarczania gotowych plików cyfrowych nie traktuje się jako sprzedaży
                      towarów materialnych na potrzeby DAC7; progi dotyczące sprzedaży takich
                      towarów nie stanowią podstawy zbierania danych Twórców ani Partnerów;
                    </li>
                    <li>
                      przeciwdziałanie oszustwom, praniu pieniędzy i finansowaniu terroryzmu (AML) —
                      art. 6 ust. 1 lit. c i f RODO;
                    </li>
                    <li>
                      obrona przed roszczeniami i dochodzenie roszczeń — art. 6 ust. 1 lit. f RODO.
                    </li>
                  </ul>
                </li>
              </ul>

              <h3 className="font-semibold text-foreground pt-2">C. Sprawdzanie poleceń</h3>
              <p>
                Gdy zakup następuje z linku polecającego, sprawdzamy, czy Partner nie kupuje
                z własnego polecenia, na przykład z drugiego Konta.
              </p>
              <ul>
                <li>
                  <b>Zakres danych:</b> adresy e-mail Kupującego i Partnera oraz adresy IP, z których
                  logowali się, kupowali lub pobierali pliki w ciągu 30 dni przed zakupem i 30 dni
                  po nim. Dotyczy to także Kupujących bez logowania. Z adresów IP ustalamy tylko,
                  czy obie osoby korzystały z tej samej sieci internetowej. Nie ustalamy na tej
                  podstawie ich lokalizacji.
                </li>
                <li>
                  <b>Cel i podstawa prawna:</b> zapobieganie nadużyciom prowizji i ochrona
                  wynagrodzenia Sprzedawców — art. 6 ust. 1 lit. f RODO (prawnie uzasadniony interes
                  Administratora i Sprzedawców). Wobec tego przetwarzania można wnieść sprzeciw
                  (art. 21 RODO).
                </li>
                <li>
                  <b>Skutki:</b> jeżeli zakup i polecenie należą do tej samej osoby lub tej samej
                  skrzynki e-mail, system nie nalicza prowizji. Jeżeli wspólna jest
                  tylko sieć albo sprawdzenie się nie powiedzie, prowizję wstrzymujemy, a decyzję
                  podejmuje człowiek. Sprawdzenie nie wpływa na cenę, zakup ani dostęp do pliku.
                  Partner może odwołać się i poprosić o ponowne rozpatrzenie przez człowieka
                  (§ 4 ust. 10 Regulaminu).
                </li>
                <li>
                  <b>Kto widzi wynik:</b> Administrator. Partnera informujemy o wstrzymaniu prowizji
                  i o decyzji, a Sprzedawcę o prowizji, która do niego wraca. W ramach sprawdzenia
                  nie przekazujemy im adresów IP ani adresów e-mail innych osób.
                </li>
              </ul>

              <h3 className="font-semibold text-foreground pt-2">D. Marketing własny</h3>
              <p>
                Za odrębną, dobrowolną zgodą Użytkownika (art. 6 ust. 1 lit. a RODO oraz art. 398
                Prawa komunikacji elektronicznej)
                Administrator może przesyłać newsletter, powiadomienia o nowościach oraz informacje
                handlowe dotyczące własnych usług. Zgoda może być cofnięta w dowolnym momencie bez
                wpływu na zgodność z prawem przetwarzania dokonanego przed jej cofnięciem.
              </p>
            </DocSection>

            <DocSection title="§ 3. Odbiorcy danych (podmioty przetwarzające)">
              <p>
                Dane Użytkowników mogą być powierzane lub udostępniane następującym kategoriom
                odbiorców, wyłącznie w zakresie niezbędnym do realizacji wskazanych powyżej celów:
              </p>
              <ul>
                <li>
                  <b>Dostawcy usług płatniczych i escrow:</b> Stripe Payments Europe Ltd. (Irlandia)
                  — obsługa płatności kartowych, BLIK, Apple/Google Pay, mechanizmu escrow, procesu
                  KYC (weryfikacji tożsamości) oraz wypłat do Sprzedawców i Partnerów przez Stripe
                  Connect. Numer rachunku bankowego i dokumenty tożsamości podawane są bezpośrednio
                  Stripe — Platforma przechowuje jedynie identyfikator konta Stripe i status
                  weryfikacji; Stripe jest odrębnym administratorem danych w zakresie własnych obowiązków
                  płatniczych i weryfikacyjnych.
                </li>
                <li>
                  <b>Dostawca hostingu i infrastruktury chmurowej:</b> Lovable (Lovable Cloud) i dostawcy infrastruktury
                  niezbędni do utrzymania kont, bazy danych oraz przechowywania plików.
                </li>
                <li>
                  <b>Dostawcy wiadomości transakcyjnych:</b> Lovable i jego dostawcy wysyłki — wysyłka powiadomień
                  systemowych, potwierdzeń rejestracji, potwierdzeń zakupu, przypomnień dotyczących
                  escrow.
                </li>
                <li>
                  <b>Dostawcy narzędzi analitycznych i antyfraudowych</b> — w zakresie
                  zanonimizowanych lub spseudonimizowanych danych statystycznych.
                </li>
                <li>
                  <b>Formularz pomocy:</b> FormSubmit otrzymuje imię, e-mail, temat i treść
                  wiadomości w celu jej przekazania na adres kontaktowy Operatora.
                </li>
                <li>
                  <b>Google Fonts:</b> przy ładowaniu strony przeglądarka łączy się z serwerami
                  Google po czcionki; Google otrzymuje adres IP i techniczne dane żądania.
                  Nie jest to to samo narzędzie co statystyki Lovable.
                </li>
                <li>
                  <b>Organy podatkowe i inne organy publiczne</b> (Szef Krajowej Administracji
                  Skarbowej, sądy, prokuratura, Policja, UODO) — wyłącznie w przypadkach wymaganych
                  przepisami prawa lub na podstawie wiążącego żądania uprawnionego organu.
                </li>
                <li>
                  <b>Kancelarie prawne, doradcy podatkowi, audytorzy</b> — w zakresie niezbędnym do
                  świadczenia usług na rzecz Administratora.
                </li>
              </ul>
              <p>
                W relacjach, w których dostawca działa jako podmiot przetwarzający, Administrator
                zapewnia właściwe warunki powierzenia przetwarzania
                danych osobowych zgodne z art. 28 RODO. W przypadku przekazania danych do państw
                trzecich (poza Europejski Obszar Gospodarczy) Administrator stosuje odpowiednie
                zabezpieczenia, w szczególności standardowe klauzule umowne zatwierdzone przez
                Komisję Europejską.
              </p>
            </DocSection>

            <DocSection title="§ 4. Prawa Użytkownika zgodnie z RODO">
              <p>
                Każdej osobie, której dane dotyczą, przysługują następujące prawa wynikające z RODO:
              </p>
              <ul>
                <li>
                  <b>Prawo dostępu do danych</b> (art. 15 RODO) — uzyskania potwierdzenia, czy
                  Administrator przetwarza dane, oraz otrzymania ich kopii.
                </li>
                <li>
                  <b>Prawo do sprostowania</b> (art. 16 RODO) — poprawienia nieprawidłowych lub
                  uzupełnienia niekompletnych danych.
                </li>
                <li>
                  <b>Prawo do usunięcia danych („prawo do bycia zapomnianym”)</b> (art. 17 RODO) — z
                  zastrzeżeniem sytuacji, w których dalsze przetwarzanie jest wymagane przepisami
                  prawa (np. dokumentacja księgowa) lub niezbędne do obrony przed roszczeniami.
                </li>
                <li>
                  <b>Prawo do ograniczenia przetwarzania</b> (art. 18 RODO).
                </li>
                <li>
                  <b>Prawo do przenoszenia danych</b> (art. 20 RODO) — w zakresie danych
                  przetwarzanych na podstawie zgody lub umowy w sposób zautomatyzowany.
                </li>
                <li>
                  <b>Prawo do wniesienia sprzeciwu</b> (art. 21 RODO) — w szczególności wobec
                  przetwarzania opartego na prawnie uzasadnionym interesie oraz wobec marketingu
                  bezpośredniego.
                </li>
                <li>
                  <b>Prawo do cofnięcia zgody</b> w dowolnym momencie (art. 7 ust. 3 RODO) — bez
                  wpływu na zgodność z prawem przetwarzania dokonanego przed cofnięciem zgody.
                </li>
                <li>
                  <b>
                    Prawo do niepodlegania decyzjom opartym wyłącznie na zautomatyzowanym
                    przetwarzaniu
                  </b>{" "}
                  (art. 22 RODO).
                </li>
              </ul>
              <p>
                W celu realizacji powyższych praw prosimy o kontakt na adres:{" "}
                <a className="underline" href={`mailto:${OPERATOR_CONTACT}`}>
                  {OPERATOR_CONTACT}
                </a>
                . Administrator udziela odpowiedzi bez zbędnej zwłoki, nie później niż w terminie
                jednego miesiąca od otrzymania żądania.
              </p>
              <p>
                Użytkownikowi przysługuje ponadto{" "}
                <b>prawo wniesienia skargi do organu nadzorczego</b> — Prezesa Urzędu Ochrony Danych
                Osobowych (PUODO); aktualne dane kontaktowe są dostępne na{" "}
                <a
                  className="underline"
                  href="https://uodo.gov.pl"
                  target="_blank"
                  rel="noreferrer"
                >
                  uodo.gov.pl
                </a>
                , jeżeli uzna, że przetwarzanie jego danych osobowych narusza przepisy RODO.
              </p>
            </DocSection>

            <DocSection title="§ 5. Cookies, pamięć przeglądarki i statystyki">
              <p>
                Art. 399 Prawa komunikacji elektronicznej reguluje przechowywanie informacji
                na urządzeniu i dostęp do niej, również przy użyciu localStorage, sessionStorage
                i IndexedDB, a nie tylko cookies. Wyjątek z art. 399 ust. 3 dotyczy czynności
                niezbędnych do transmisji lub dostarczenia usługi żądanej przez Użytkownika.
                Pozostałe zapisy wymagające zgody podlegają art. 399 ust. 1 i 2.
              </p>
              <ul>
                <li>
                  <b>Logowanie i bezpieczeństwo:</b> dane sesji są zapisywane w pamięci przeglądarki;
                  znacznik potwierdzenia konta w sessionStorage dotyczy bieżącej karty. Dostawca
                  logowania Lovable Cloud otrzymuje dane potrzebne do uwierzytelnienia. Przy
                  wyborze logowania Google także Google przetwarza dane zgodnie ze swoją polityką,
                  a Platforma otrzymuje dane konta niezbędne do logowania i profilu.
                </li>
                <li>
                  <b>Wybór zgód i preferencje:</b> wybór banera, jego wersja i data są zapisywane
                  w localStorage; dla zalogowanych osób również w rejestrze zgód Platformy.
                  O zgodę na statystyki i marketing pytamy ponownie po 183 dniach od odmowy
                  i po roku od zgody. Język i zamknięcie okna powitalnego są zapamiętywane w localStorage do usunięcia danych przeglądarki.
                </li>
                <li>
                  <b>Robocze ogłoszenie:</b> formularz i wybrane pliki mogą być zapisane lokalnie
                  w IndexedDB, aby wrócić do ogłoszenia po połączeniu Stripe. Szkic starszy niż
                  24 godziny nie jest przywracany; sam zapis może pozostać na urządzeniu do
                  usunięcia szkicu, nadpisania lub wyczyszczenia danych przeglądarki.
                </li>
                <li>
                  <b>Afiliacja:</b> po zgodzie na kategorię afiliacyjną cookie
                  „vaultx_ref_[identyfikator produktu]” zapisuje na maksymalnie 30 dni podpisane
                  przez serwer potwierdzenie polecenia: identyfikator produktu, identyfikator
                  polecającego i datę wejścia z linku. Platforma odczytuje je przy zakupie, aby
                  przypisać prowizję. Bez zgody potwierdzenie pozostaje tylko w otwartej stronie
                  i znika po jej zamknięciu.
                  Wycofanie zgody w ustawieniach cookies od razu usuwa zapisane wcześniej
                  cookies afiliacyjne z tej przeglądarki.
                </li>
              </ul>
              <h3 className="font-semibold text-foreground">Statystyki odwiedzin Lovable</h3>
              <p>
                Na opublikowanej stronie statystyki Lovable zapisują odwiedzone strony, źródło
                wejścia, kraj, przeglądarkę, system operacyjny, rodzaj urządzenia, czas na stronie,
                szybkość ładowania, błędy oraz kliknięcia przycisków i linków. Nie używają cookies,
                niczego nie zapisują na urządzeniu odwiedzającego, nie zachowują adresów IP
                i nie identyfikują osób ani powracających odwiedzających. Dane szczegółowe są
                przechowywane przez 90 dni, a dzienne podsumowania przez rok.
              </p>
              <p>
                Baner przekazuje wybór do statystyk Lovable przez sygnał Google Consent Mode.
                Kliknięcia przycisków i linków są wysyłane dopiero po zgodzie na kategorię
                analityczną. Bez zgody, a także gdy przeglądarka wysyła sygnał Global Privacy
                Control, nie są rejestrowane. Odwiedziny, czas na stronie, szybkość ładowania i błędy są zapisywane dla każdego
                odwiedzającego bez cookies i bez identyfikowania osób. Platforma nie wysyła
                własnych dodatkowych zdarzeń do tego narzędzia.
              </p>
              <p>
                Lovable zbiera te dane dla nas.
                {" "}<a href="https://lovable.dev/privacy" className="underline" target="_blank" rel="noreferrer">Polityka prywatności Lovable</a>
                {" "}wyjaśnia, jak je przetwarza. Podstawą przetwarzania statystyk służących
                utrzymaniu i poprawie serwisu jest prawnie uzasadniony interes Administratora
                (art. 6 ust. 1 lit. f RODO), w zakresie, w którym RODO ma zastosowanie.
              </p>
              <p>
                W sprawdzonym kodzie nie ma Google Analytics, pikseli reklamowych Meta ani
                innych narzędzi remarketingu. Sam wybór kategorii marketingowej lub analitycznej
                w banerze nie oznacza uruchomienia takich narzędzi.
                Ustawienia zgód można ponownie otworzyć przez „Ustawienia cookies” w stopce;
                dane lokalne można również usunąć lub zablokować w przeglądarce.
                Usunięcie danych niezbędnych może spowodować wylogowanie lub utratę szkicu.
              </p>
            </DocSection>

            <DocSection title="§ 6. Bezpieczeństwo danych i okres ich przechowywania">
              <ol>
                <li>
                  Administrator stosuje odpowiednie środki techniczne i organizacyjne zapewniające
                  ochronę przetwarzanych danych osobowych, adekwatne do zagrożeń oraz kategorii
                  danych, w szczególności:
                  <ul>
                    <li>
                      szyfrowanie transmisji danych przy użyciu protokołu <b>TLS/SSL (HTTPS)</b>;
                    </li>
                    <li>
                      przechowywanie haseł Użytkowników wyłącznie w postaci kryptograficznego skrótu
                      (hash), bez możliwości ich odczytania;
                    </li>
                    <li>kontrolę dostępu opartą o mechanizm Row-Level Security w bazie danych;</li>
                    <li>
                      pseudonimizację danych tam, gdzie jest to możliwe, oraz zasadę minimalizacji
                      danych;
                    </li>
                    <li>
                      regularne kopie zapasowe oraz monitorowanie bezpieczeństwa infrastruktury;
                    </li>
                    <li>
                      przekazywanie danych płatniczych wyłącznie licencjonowanym dostawcom usług
                      płatniczych — Administrator nie przechowuje pełnych numerów kart płatniczych.
                    </li>
                  </ul>
                </li>
                <li>
                  Dane osobowe przetwarzane są przez okres niezbędny do realizacji celów, dla
                  których zostały zebrane, a w szczególności:
                  <ul>
                    <li>
                      dane Konta — przez czas jego istnienia, a po jego usunięciu przez okres
                      przedawnienia roszczeń;
                    </li>
                    <li>
                      dokumentacja podatkowa — co do zasady do upływu terminu przedawnienia
                      zobowiązania podatkowego, zwykle 5 lat od końca roku, w którym upłynął termin
                      płatności podatku (art. 70 § 1 Ordynacji podatkowej), z uwzględnieniem jego
                      zawieszenia lub przerwania. Dokumentacja księgowa — według terminów
                      art. 74 ustawy o rachunkowości, jeżeli ustawa ma zastosowanie;
                    </li>
                    <li>
                      dane przetwarzane na podstawie zgody (marketing) — do czasu wycofania zgody;
                    </li>
                    <li>
                      dane niezbędne do obrony przed roszczeniami lub ich dochodzenia — do czasu
                      przedawnienia roszczeń wynikającego z Kodeksu cywilnego;
                    </li>
                    <li>
                      adresy IP zapisane przy zakupie i pobraniu oraz wynik sprawdzenia polecenia —
                      tak długo jak dane transakcji, której dotyczą, nie dłużej niż do przedawnienia
                      związanych z nią roszczeń;
                    </li>
                    <li>
                      dane w rejestrze zgłoszeń DSA — przez czas niezbędny do obsługi zgłoszenia,
                      odwołania, wykonania właściwego obowiązku prawnego i obrony przed roszczeniami;
                      nie przyjmuje się jednego uniwersalnego okresu wynikającego z DSA.
                    </li>
                  </ul>
                </li>
                <li>Po upływie okresu przechowywania dane są usuwane lub trwale anonimizowane.</li>
              </ol>
            </DocSection>

            <DocSection title="§ 7. Dobrowolność podania danych">
              <p>
                Podanie danych osobowych jest dobrowolne, jednak niepodanie danych oznaczonych jako
                niezbędne może uniemożliwić założenie Konta, zawarcie i wykonanie umowy lub
                skorzystanie z określonych funkcji Platformy (w szczególności wypłat środków ze
                escrow, które wymagają danych identyfikacyjnych oraz weryfikacji KYC u dostawcy
                płatności).
              </p>
            </DocSection>

            <DocSection title="§ 8. Zmiany Polityki Prywatności">
              <p>
                Administrator zastrzega sobie prawo do zmiany niniejszej Polityki w przypadku zmiany
                przepisów prawa, wdrożenia nowych funkcji Platformy lub zmiany dostawców usług. O
                istotnych zmianach Użytkownicy zostaną poinformowani z co najmniej 14-dniowym
                wyprzedzeniem — poprzez komunikat na Platformie lub wiadomość e-mail.
              </p>
            </DocSection>

            <p className="border-t border-border pt-6 text-sm leading-relaxed text-muted-foreground">
              Wszelkie pytania dotyczące ochrony danych osobowych i plików cookies prosimy kierować
              na adres:{" "}
              <a className="underline hover:text-foreground" href={`mailto:${OPERATOR_CONTACT}`}>
                {OPERATOR_CONTACT}
              </a>
              . Zobacz również{" "}
              <Link to="/regulamin" className="underline hover:text-foreground">
                Regulamin serwisu
              </Link>{" "}
              oraz{" "}
              <Link to="/help" className="underline hover:text-foreground">
                Centrum pomocy
              </Link>
              .
            </p>
    </DocLayout>
  );
}
