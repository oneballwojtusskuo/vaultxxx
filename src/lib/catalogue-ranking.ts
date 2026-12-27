export interface DiscoverableProduct {
  id?: string;
  downloads_count: number;
  seller_username?: string | null;
}

// Editorial curation for the unfiltered catalogue only. It never changes search
// results, category filtering or a sorting option explicitly chosen by the user.
const LOWER_PRIORITY_SELLERS = new Set(["pracowniaterapii"]);

// Hand-picked listings with clean covers that open the unfiltered catalogue, in this order.
// IDs keep the selection stable when a title changes; a withdrawn listing is simply skipped.
export const CURATED_PRODUCT_IDS: readonly string[] = [
  "67003782-a11c-4502-b54b-9c5d2365d946", // Baza motywów literackich i kontekstów – matura 2027 z polski
  "42fe0538-bf6f-4286-a054-da719ee82d61", // Arkusz remontowy: porównanie wycen i budżet
  "9cec521e-c324-4a0a-974a-79ae231d02c5", // Zimowe opowieści Rudiego – dzień próbny | Misja:Czytanie 7+
  "f33e873c-f341-40cf-9ca5-01e6f93b1bd3", // LET’S WRITE & LET’S SPEAK! – Matura z angielskiego | Pisanie
  "1be844d4-d74a-4d60-baf6-df603bb3a069", // THE WEDDING EDIT – luksusowy planer ślubny PREMIUM
  "a3a48b9d-5f2f-451e-980d-7ff373663f1d", // Biuletyn Polskiej Federacji DKF Nr 10/62 Październik 1963 r.
  "d2e208b0-0306-4f36-bacb-416611847bbb", // Dziennik auta: serwis, koszty, terminy i stłuczka
  "803cbb35-5c00-4d88-a5d5-5ee0652771d2", // Matma dla debila - pewniaki na 60% (Matura 2027, podstawa)
  "dcbb732d-fd96-4a17-84ad-47c61cc540cc", // Planer produktywności dla studenta
  "f11230f9-ff4c-46cc-ac8e-0fe12b001956", // Czego brakuje w wycenie remontu? Darmowa checklista
  "c87bcef0-6ace-4047-b190-82ed3f505bb0", // EMOCJE – karty pracy dla dzieci  rozpoznawanie, terapia, PDF
  "f5107a4a-ccd2-4fd9-be8f-e0ba037607c3", // W razie czego: teczka ważnych informacji dla bliskich
];

function discoveryGroup(product: DiscoverableProduct) {
  const username = product.seller_username?.trim().toLowerCase();
  if (username && LOWER_PRIORITY_SELLERS.has(username)) return 2;
  return Number(product.downloads_count) > 0 ? 0 : 1;
}

function curatedPosition(product: DiscoverableProduct) {
  const position = product.id ? CURATED_PRODUCT_IDS.indexOf(product.id) : -1;
  return position === -1 ? CURATED_PRODUCT_IDS.length : position;
}

/** Stable ranking: hand-picked covers, proven products, other offers, then bulk series. */
export function rankProductsForDiscovery<T extends DiscoverableProduct>(products: T[]): T[] {
  return products
    .map((product, index) => ({ product, index }))
    .sort((a, b) => {
      const curatedDifference = curatedPosition(a.product) - curatedPosition(b.product);
      if (curatedDifference !== 0) return curatedDifference;
      const groupDifference = discoveryGroup(a.product) - discoveryGroup(b.product);
      if (groupDifference !== 0) return groupDifference;
      const downloadsDifference = Number(b.product.downloads_count) - Number(a.product.downloads_count);
      return downloadsDifference || a.index - b.index;
    })
    .map(({ product }) => product);
}
