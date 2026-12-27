import { expect, it } from "vitest";
import { plural } from "./plural";

it("odmienia rzeczownik po liczbie", () => {
  const forms = [0, 1, 2, 5, 12, 14, 21, 22, 112, 162].map((n) => plural(n, "produkt", "produkty", "produktów"));
  expect(forms).toEqual([
    "produktów", "produkt", "produkty", "produktów", "produktów",
    "produktów", "produktów", "produkty", "produktów", "produkty",
  ]);
});
