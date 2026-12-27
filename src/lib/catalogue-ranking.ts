export interface DiscoverableProduct {
  downloads_count: number;
  seller_username?: string | null;
}

// Editorial curation for the unfiltered catalogue only. It never changes search
// results, category filtering or a sorting option explicitly chosen by the user.
const LOWER_PRIORITY_SELLERS = new Set(["pracowniaterapii"]);

function discoveryGroup(product: DiscoverableProduct) {
  const username = product.seller_username?.trim().toLowerCase();
  if (username && LOWER_PRIORITY_SELLERS.has(username)) return 2;
  return Number(product.downloads_count) > 0 ? 0 : 1;
}

/** Stable ranking: proven products first, other offers next, curated bulk series last. */
export function rankProductsForDiscovery<T extends DiscoverableProduct>(products: T[]): T[] {
  return products
    .map((product, index) => ({ product, index }))
    .sort((a, b) => {
      const groupDifference = discoveryGroup(a.product) - discoveryGroup(b.product);
      if (groupDifference !== 0) return groupDifference;
      const downloadsDifference = Number(b.product.downloads_count) - Number(a.product.downloads_count);
      return downloadsDifference || a.index - b.index;
    })
    .map(({ product }) => product);
}
