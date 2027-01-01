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
  vi.stubGlobal("window", Object.assign(new EventTarget(), { gtag }));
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
    const { getReferralTicket, rememberReferral } = await import("./affiliate");
    jar.set("inne", "1");
    saveCookiePrefs(ALL_ON);
    rememberReferral(PRODUCT, "polecajacy");
    expect(await getReferralTicket(PRODUCT)).toBe("polecajacy");

    saveCookiePrefs({ ...ALL_ON, affiliation: false });
    expect(await getReferralTicket(PRODUCT)).toBeNull();
    expect(jar.get("inne")).toBe("1");
  });

  it("keeps a referral when consent comes only after opening the affiliate link", async () => {
    const { jar } = browser();
    const { ALL_OFF, ALL_ON, saveCookiePrefs } = await import("./cookie-prefs");
    const { getReferralTicket, rememberReferral } = await import("./affiliate");
    expect(rememberReferral(PRODUCT, "polecajacy")).toBe(false);
    expect(jar.size).toBe(0);

    saveCookiePrefs(ALL_OFF);
    expect(jar.size).toBe(0);
    expect(await getReferralTicket(PRODUCT)).toBeNull();

    saveCookiePrefs(ALL_ON);
    expect(await getReferralTicket(PRODUCT)).toBe("polecajacy");
  });

  it("checkout waits for the referral ticket and asks again after a lost connection", async () => {
    browser();
    const { ALL_ON, saveCookiePrefs } = await import("./cookie-prefs");
    const { captureReferral, getReferralTicket } = await import("./affiliate");
    saveCookiePrefs(ALL_ON);
    const issue = vi.fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ ticket: "podpisany-bilet" });
    void captureReferral(PRODUCT, "33333333-3333-3333-3333-333333333333", issue);
    expect(await getReferralTicket(PRODUCT)).toBe("podpisany-bilet");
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
