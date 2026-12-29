// Referral (affiliate) cookie helpers — browser only.
// Cookie name is scoped per-product so different products can hold different refs.
// Affiliate cookies are non-essential: they are only written after the visitor
// opted into the "afiliacyjne" category in the cookie banner.

import { onConsentChange } from "@/lib/consent";
import { affiliationCookiesAllowed, REFERRAL_COOKIE_PREFIX } from "@/lib/cookie-prefs";
import { productShareUrl } from "@/lib/product-links";

const DAYS = 30;

const cookieName = (productId: string) => `${REFERRAL_COOKIE_PREFIX}${productId}`;

// Referrals seen before the visitor agreed. Kept only in the open page, never on the device.
const awaitingConsent = new Map<string, string>();
let watchingConsent = false;

/**
 * Stores who referred the visitor. Without consent the referral waits in the open
 * page and is stored once the visitor agrees. Returns whether it is stored now.
 */
export function rememberReferral(productId: string, referrerId: string): boolean {
  if (typeof document === "undefined") return false;
  if (affiliationCookiesAllowed()) {
    awaitingConsent.delete(productId);
    setReferralCookie(productId, referrerId);
    return true;
  }
  awaitingConsent.set(productId, referrerId);
  if (!watchingConsent) {
    watchingConsent = true;
    onConsentChange(() => {
      if (!affiliationCookiesAllowed()) return;
      for (const [id, referrer] of awaitingConsent) setReferralCookie(id, referrer);
      awaitingConsent.clear();
    });
  }
  return false;
}

function setReferralCookie(productId: string, referrerId: string) {
  const maxAge = DAYS * 24 * 60 * 60;
  document.cookie = `${cookieName(productId)}=${encodeURIComponent(
    referrerId,
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function getReferralCookie(productId: string): string | null {
  if (typeof document === "undefined" || !affiliationCookiesAllowed()) return null;
  const name = cookieName(productId) + "=";
  const parts = document.cookie.split(";");
  for (const p of parts) {
    const c = p.trim();
    if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length));
  }
  return null;
}

export function clearReferralCookie(productId: string) {
  if (typeof document === "undefined") return;
  awaitingConsent.delete(productId);
  document.cookie = `${cookieName(productId)}=; path=/; max-age=0; SameSite=Lax`;
}

export function buildReferralLink(productId: string, referrerId: string, productKey?: string): string {
  const url = new URL(productShareUrl({ id: productId, slug: productKey }));
  url.searchParams.set("ref", referrerId);
  return url.toString();
}
