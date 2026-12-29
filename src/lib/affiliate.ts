// Referral (affiliate) cookie helpers — browser only.
// Cookie name is scoped per-product so different products can hold different refs.
// Affiliate cookies are non-essential: they are only written after the visitor
// opted into the "afiliacyjne" category in the cookie banner.

import { affiliationCookiesAllowed, REFERRAL_COOKIE_PREFIX } from "@/lib/cookie-prefs";
import { productShareUrl } from "@/lib/product-links";

const DAYS = 30;

const cookieName = (productId: string) => `${REFERRAL_COOKIE_PREFIX}${productId}`;

export function setReferralCookie(productId: string, referrerId: string) {
  if (typeof document === "undefined") return;
  if (!affiliationCookiesAllowed()) return;
  const maxAge = DAYS * 24 * 60 * 60;
  document.cookie = `${cookieName(productId)}=${encodeURIComponent(
    referrerId,
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function getReferralCookie(productId: string): string | null {
  if (typeof document === "undefined") return null;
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
  document.cookie = `${cookieName(productId)}=; path=/; max-age=0; SameSite=Lax`;
}

export function buildReferralLink(productId: string, referrerId: string, productKey?: string): string {
  const url = new URL(productShareUrl({ id: productId, slug: productKey }));
  url.searchParams.set("ref", referrerId);
  return url.toString();
}
