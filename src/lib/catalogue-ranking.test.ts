import { describe, expect, it } from "vitest";
import { CURATED_PRODUCT_IDS, rankProductsForDiscovery } from "./catalogue-ranking";

const product = (id: string, downloads_count: number, seller_username = "tworca") => ({
  id,
  downloads_count,
  seller_username,
});

describe("catalogue discovery ranking", () => {
  it("leads with the manual visual selection in its chosen order", () => {
    const first = CURATED_PRODUCT_IDS[0];
    const second = CURATED_PRODUCT_IDS[1];
    const ranked = rankProductsForDiscovery([
      product("popular", 500), product(second, 0), product(first, 0),
    ]);
    expect(ranked.map((p) => p.id)).toEqual([first, second, "popular"]);
  });

  it("does not recycle curated positions when a listing is absent or mutate the input", () => {
    const input = [product("other", 0), product(CURATED_PRODUCT_IDS[3], 0), product(CURATED_PRODUCT_IDS[1], 0)];
    const before = input.map((p) => p.id);
    expect(rankProductsForDiscovery(input).map((p) => p.id)).toEqual([CURATED_PRODUCT_IDS[1], CURATED_PRODUCT_IDS[3], "other"]);
    expect(input.map((p) => p.id)).toEqual(before);
  });
  it("puts products with downloads before offers without downloads", () => {
    const ranked = rankProductsForDiscovery([
      product("nowa", 0),
      product("sprawdzona", 3),
    ]);
    expect(ranked.map((p) => p.id)).toEqual(["sprawdzona", "nowa"]);
  });

  it("puts the Pracownia Terapii bulk series after all other catalogue offers", () => {
    const ranked = rankProductsForDiscovery([
      product("seria-1", 0, "pracowniaterapii"),
      product("inna-oferta", 0, "matthiola"),
      product("seria-2", 0, "PracowniaTerapii"),
    ]);
    expect(ranked.map((p) => p.id)).toEqual(["inna-oferta", "seria-1", "seria-2"]);
  });

  it("keeps the curated seller last even if one of its products has downloads", () => {
    const ranked = rankProductsForDiscovery([
      product("seria", 5, "pracowniaterapii"),
      product("pozostala", 0, "mevi"),
    ]);
    expect(ranked.map((p) => p.id)).toEqual(["pozostala", "seria"]);
  });

  it("preserves the original order when ranking signals are equal", () => {
    const ranked = rankProductsForDiscovery([
      product("pierwsza", 0, "a"),
      product("druga", 0, "b"),
    ]);
    expect(ranked.map((p) => p.id)).toEqual(["pierwsza", "druga"]);
  });
});
