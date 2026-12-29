import { beforeEach, describe, expect, it, vi } from "vitest";

const PRODUCT = "11111111-1111-1111-1111-111111111111";

/** Minimal browser: a cookie jar, storage and the Consent Mode function. */
function browser() {
  const jar = new Map<string, string>();
  const store = new Map<string, string>();
  const gtag = vi.fn();
  vi.stubGlobal("document", {
    get cookie() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    set cookie(raw: string) {
      const [pair = "", ...attrs] = raw.split("; ");
      const [name = "", value = ""] = pair.split("=");
      if (attrs.includes("max-age=0")) jar.delete(name);
      else jar.set(name, value);
    },
  });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.stubGlobal("window", { gtag, dispatchEvent: vi.fn() });
  vi.stubGlobal("navigator", {});
  return { jar, gtag };
}

describe("cookie choices", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it("withdrawing affiliate consent removes stored referrals and keeps other cookies", async () => {
    const { jar } = browser();
    const { ALL_ON, saveCookiePrefs } = await import("./cookie-prefs");
    const { getReferralCookie, setReferralCookie } = await import("./affiliate");
    jar.set("inne", "1");
    saveCookiePrefs(ALL_ON);
    setReferralCookie(PRODUCT, "polecajacy");
    expect(getReferralCookie(PRODUCT)).toBe("polecajacy");

    saveCookiePrefs({ ...ALL_ON, affiliation: false });
    expect(getReferralCookie(PRODUCT)).toBeNull();
    expect(jar.get("inne")).toBe("1");
  });

  it("passes each analytics choice on to the statistics", async () => {
    const { gtag } = browser();
    const { ALL_OFF, getCookiePrefs, saveCookiePrefs } = await import("./cookie-prefs");
    saveCookiePrefs({ ...ALL_OFF, analytics: true });
    expect(gtag).toHaveBeenCalledWith("consent", "update", { analytics_storage: "granted" });
    expect(getCookiePrefs()).toEqual({ ...ALL_OFF, analytics: true });

    saveCookiePrefs(ALL_OFF);
    expect(gtag).toHaveBeenCalledWith("consent", "update", { analytics_storage: "denied" });
    expect(getCookiePrefs()).toEqual(ALL_OFF);
  });
});
