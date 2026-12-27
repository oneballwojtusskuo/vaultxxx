export interface DiscoverableProduct {
  id?: string;
  downloads_count: number;
  seller_username?: string | null;
}

// Editorial curation for the unfiltered catalogue only. It never changes search
// results, category filtering or a sorting option explicitly chosen by the user.
const LOWER_PRIORITY_SELLERS = new Set(["pracowniaterapii"]);

// A visual first-screen selection, not an endorsement or a quality score.
// Immutable product IDs keep this selection independent of title edits.
export const CURATED_PRODUCT_IDS = [
  "42fe0538-bf6f-4286-a054-da719ee82d61",
  "67003782-a11c-4502-b54b-9c5d2365d946",
  "736b67e6-e824-47b2-8d86-0a23dca0c3af",
  "1be844d4-d74a-4d60-baf6-df603bb3a069",
  "d2e208b0-0306-4f36-bacb-416611847bbb",
  "9cec521e-c324-4a0a-974a-79ae231d02c5",
  "f1b02a8e-62a6-422f-bb91-cf15711102ec",
  "803cbb35-5c00-4d88-a5d5-5ee0652771d2",
  "c87bcef0-6ace-4047-b190-82ed3f505bb0",
  "dcbb732d-fd96-4a17-84ad-47c61cc540cc",
  "f11230f9-ff4c-46cc-ac8e-0fe12b001956",
  "f5107a4a-ccd2-4fd9-be8f-e0ba037607c3",
] as const;
const curatedOrder = new Map<string, number>(CURATED_PRODUCT_IDS.map((id, index) => [id, index]));

function discoveryGroup(product: DiscoverableProduct) {
  const username = product.seller_username?.trim().toLowerCase();
  if (username && LOWER_PRIORITY_SELLERS.has(username)) return 2;
  return Number(product.downloads_count) > 0 ? 0 : 1;
}

/** Stable ranking: visual selection, proven products, other offers, then bulk series. */
export function rankProductsForDiscovery<T extends DiscoverableProduct>(products: T[]): T[] {
  return products
    .map((product, index) => ({ product, index }))
    .sort((a, b) => {
      const aCurated = a.product.id ? curatedOrder.get(a.product.id) : undefined;
      const bCurated = b.product.id ? curatedOrder.get(b.product.id) : undefined;
      const aIsCurated = aCurated !== undefined && discoveryGroup(a.product) !== 2;
      const bIsCurated = bCurated !== undefined && discoveryGroup(b.product) !== 2;
      if (aIsCurated || bIsCurated) {
        return (aIsCurated ? aCurated! : CURATED_PRODUCT_IDS.length) - (bIsCurated ? bCurated! : CURATED_PRODUCT_IDS.length);
      }
      const groupDifference = discoveryGroup(a.product) - discoveryGroup(b.product);
      if (groupDifference !== 0) return groupDifference;
      const downloadsDifference = Number(b.product.downloads_count) - Number(a.product.downloads_count);
      return downloadsDifference || a.index - b.index;
    })
    .map(({ product }) => product);
}
