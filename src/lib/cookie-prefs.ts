// The visitor's cookie choices — browser only.
// Analytics and marketing are mirrored to lib/consent, which signals the tags.
import { readChoice, saveChoices } from "@/lib/consent";

export const COOKIE_BANNER_VERSION = "2026-02";
export const COOKIE_PREFS_KEY = "vlnd_cookie_consent_v2";
export const REFERRAL_COOKIE_PREFIX = "vaultx_ref_";

export type CookiePrefs = {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  affiliation: boolean;
};

export const ALL_OFF: CookiePrefs = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  affiliation: false,
};

export const ALL_ON: CookiePrefs = {
  necessary: true,
  functional: true,
  analytics: true,
  marketing: true,
  affiliation: true,
};

// Keeps the answer for the open page when the browser blocks storage.
let unsaved: CookiePrefs | null = null;

export function getCookiePrefs(): CookiePrefs | null {
  if (typeof window === "undefined") return null;
  if (unsaved) return unsaved;
  try {
    const raw = localStorage.getItem(COOKIE_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: string; prefs?: CookiePrefs };
    if (parsed.version !== COOKIE_BANNER_VERSION || !parsed.prefs) return null;
    return {
      ...ALL_OFF,
      ...parsed.prefs,
      necessary: true,
      analytics: readChoice("analytics") === "granted",
      marketing: readChoice("advertising") === "granted",
    };
  } catch {
    return null;
  }
}

/** Affiliate cookies are only allowed once the visitor opted in. */
export function affiliationCookiesAllowed(): boolean {
  return getCookiePrefs()?.affiliation === true;
}

function removeReferralCookies() {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (name?.startsWith(REFERRAL_COOKIE_PREFIX)) {
      document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
    }
  }
}

export function saveCookiePrefs(prefs: CookiePrefs) {
  try {
    localStorage.setItem(
      COOKIE_PREFS_KEY,
      JSON.stringify({ version: COOKIE_BANNER_VERSION, prefs, at: new Date().toISOString() }),
    );
    unsaved = null;
  } catch {
    unsaved = prefs;
  }
  if (!prefs.affiliation) removeReferralCookies();
  saveChoices({
    analytics: prefs.analytics ? "granted" : "denied",
    advertising: prefs.marketing ? "granted" : "denied",
  });
}
