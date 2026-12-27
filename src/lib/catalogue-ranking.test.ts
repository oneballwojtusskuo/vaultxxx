import { describe, expect, it } from "vitest";
import { RECOMMENDED_PRODUCT_IDS, rankProductsForDiscovery } from "./catalogue-ranking";

const product = (id: string, downloads_count: number, seller_username = "tworca") => ({
  id,
  downloads_count,
  seller_username,
});

describe("catalogue discovery ranking", () => {
  it("puts the most downloaded products ahead of recommendations", () => {
    const recommended = RECOMMENDED_PRODUCT_IDS[0]!;
    const ranked = rankProductsForDiscovery([product(recommended, 0), product("popular", 500), product("downloaded", 20)]);
    expect(ranked.map((p) => p.id)).toEqual(["popular", "downloaded", recommended]);
  });

  it("prioritizes Edyta and selected useful offers when downloads are equal", () => {
    const worksheet = RECOMMENDED_PRODUCT_IDS[1]!;
    const ranked = rankProductsForDiscovery([product("other", 0), product("english", 0, "Edyta"), product(worksheet, 0)]);
    expect(ranked.map((p) => p.id)).toEqual(["english", worksheet, "other"]);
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
