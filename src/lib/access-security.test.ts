import { describe, expect, it } from "vitest";
import { allowedPaymentEnv, isPreviewHostname, isSellerFile, trustedAppOrigin } from "./access-security";

describe("private file and return URL boundaries", () => {
  it("allows only the seller's own non-traversing file path", () => {
    expect(isSellerFile("seller/book.pdf", "seller")).toBe(true);
    for (const path of ["other/book.pdf", "seller/../other.pdf", "seller/%2e%2e/other.pdf", "seller/", "seller/\\other.pdf"]) expect(isSellerFile(path, "seller")).toBe(false);
  });
  it("rejects external Stripe return origins", () => {
    expect(trustedAppOrigin("https://vlnd.pl/sell")).toBe("https://vlnd.pl");
    expect(trustedAppOrigin("https://evil.example/sell")).toBe("https://vlnd.pl");
    expect(trustedAppOrigin("https://vlnd.pl.evil.example")).toBe("https://vlnd.pl");
    expect(trustedAppOrigin("http://localhost:8080/sell")).toBe("http://localhost:8080");
  });
});

describe("test payments", () => {
  const id = "09f54668-4a05-4338-8a7c-a20024e1c999";
  it("are refused on every public address, so nobody gets a paid product with a test card", () => {
    for (const host of ["vlnd.pl", "www.vlnd.pl", "vlnd.lovable.app", "localhost", `id-preview--${id}.lovable.app.evil.example`, "id-preview--other.lovable.app"]) {
      expect(() => allowedPaymentEnv("sandbox", isPreviewHostname(host))).toThrow();
      expect(allowedPaymentEnv(undefined, isPreviewHostname(host))).toBe("live");
      expect(allowedPaymentEnv("live", isPreviewHostname(host))).toBe("live");
    }
  });
  it("keep working in the preview", () => {
    expect(allowedPaymentEnv("sandbox", isPreviewHostname(`id-preview--${id}.lovable.app`))).toBe("sandbox");
    expect(allowedPaymentEnv("sandbox", isPreviewHostname("localhost", true))).toBe("sandbox");
  });
});
