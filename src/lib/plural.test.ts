import { describe, expect, it } from "vitest";
import { plural } from "./plural";

describe("Polish product counts", () => {
  it("uses singular only for one", () => {
    expect(plural(1, "produkt", "produkty", "produktów")).toBe("produkt");
    expect(plural(21, "produkt", "produkty", "produktów")).toBe("produktów");
  });
  it("handles two to four, with the teen exception", () => {
    expect(plural(4, "produkt", "produkty", "produktów")).toBe("produkty");
    expect(plural(14, "produkt", "produkty", "produktów")).toBe("produktów");
    expect(plural(24, "produkt", "produkty", "produktów")).toBe("produkty");
    expect(plural(0, "produkt", "produkty", "produktów")).toBe("produktów");
  });
});
