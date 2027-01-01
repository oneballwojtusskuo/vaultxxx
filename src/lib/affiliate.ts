// Referral (affiliate) cookie helpers — browser only.
// Cookie name is scoped per-product so different products can hold different refs.
// The cookie holds a ticket signed by the server, not a bare account id.
// Affiliate cookies are non-essential: they are only written after the visitor
// opted into the "afiliacyjne" category in the cookie banner.

import { onConsentChange } from "@/lib/consent";
import { affiliationCookiesAllowed, REFERRAL_COOKIE_PREFIX } from "@/lib/cookie-prefs";
import { isProductId, productShareUrl } from "@/lib/product-links";

const DAYS = 30;
/** Checkout never waits longer than this for a ticket. */
const TICKET_WAIT_MS = 5000;

type IssueTicket = (input: {
  data: { productId: string; referrerId: string };
}) => Promise<{ ticket: string | null }>;

const cookieName = (productId: string) => `${REFERRAL_COOKIE_PREFIX}${productId}`;

// Referrals seen before the visitor agreed. Kept only in the open page, never on the device.
const awaitingConsent = new Map<string, string>();
let watchingConsent = false;

// The ticket request of each product opened from a link, so checkout can wait for it or repeat it.
const requests = new Map<string, { done: Promise<boolean>; repeat: () => Promise<boolean> }>();

/**
 * Exchanges an opened referral link for a signed ticket and remembers it. Returns false when
 * the server could not be reached; checkout then tries once more.
 */
export function captureReferral(productId: string, referrerId: string, issue: IssueTicket): Promise<boolean> {
  const request = async () => {
    try {
      const { ticket } = await issue({ data: { productId, referrerId } });
      if (ticket) rememberReferral(productId, ticket);
      return true;
    } catch {
      return false;
    }
  };
  const done = request();
  requests.set(productId, { done, repeat: request });
  return done;
}

/**
 * Stores the referral ticket. Without consent it waits in the open page and is stored
 * once the visitor agrees. Returns whether it is stored now.
 */
export function rememberReferral(productId: string, ticket: string): boolean {
  if (typeof document === "undefined") return false;
  if (affiliationCookiesAllowed()) {
    awaitingConsent.delete(productId);
    setReferralCookie(productId, ticket);
    return true;
  }
  awaitingConsent.set(productId, ticket);
  if (!watchingConsent) {
    watchingConsent = true;
    onConsentChange(() => {
      if (!affiliationCookiesAllowed()) return;
      for (const [id, waiting] of awaitingConsent) setReferralCookie(id, waiting);
      awaitingConsent.clear();
    });
  }
  return false;
}

function setReferralCookie(productId: string, ticket: string) {
  const maxAge = DAYS * 24 * 60 * 60;
  document.cookie = `${cookieName(productId)}=${encodeURIComponent(
    ticket,
  )}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function readReferralCookie(productId: string): string | null {
  if (typeof document === "undefined" || !affiliationCookiesAllowed()) return null;
  const name = cookieName(productId) + "=";
  const parts = document.cookie.split(";");
  for (const p of parts) {
    const c = p.trim();
    if (c.startsWith(name)) return decodeURIComponent(c.slice(name.length));
  }
  return null;
}

/** Referrer from a cookie saved before tickets existed; it still has to be exchanged. */
export function unsignedReferrer(productId: string): string | null {
  const value = readReferralCookie(productId);
  return value && isProductId(value) ? value : null;
}

/** The ticket to send with a purchase. */
export async function getReferralTicket(productId: string): Promise<string | null> {
  const request = requests.get(productId);
  if (request) {
    const settled = request.done.then((reached) => reached || request.repeat());
    await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, TICKET_WAIT_MS))]);
  }
  const value = readReferralCookie(productId);
  return value && !isProductId(value) ? value : null;
}

export function clearReferralCookie(productId: string) {
  if (typeof document === "undefined") return;
  awaitingConsent.delete(productId);
  requests.delete(productId);
  document.cookie = `${cookieName(productId)}=; path=/; max-age=0; SameSite=Lax`;
}

export function buildReferralLink(productId: string, referrerId: string, productKey?: string): string {
  const url = new URL(productShareUrl({ id: productId, slug: productKey }));
  url.searchParams.set("ref", referrerId);
  return url.toString();
}
