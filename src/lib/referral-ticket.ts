/**
 * HMAC-signed proof that a visitor opened a referral link:
 * "<productId>.<referrerId>.<issuedAtSeconds>.<hexSig>". Server-only use (needs secret).
 */
export const REFERRAL_DAYS = 30;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function sign(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`referral:${value}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createReferralTicket(
  secret: string, productId: string, referrerId: string, now = Date.now(),
): Promise<string> {
  const value = `${productId}.${referrerId}.${Math.floor(now / 1000)}`;
  return `${value}.${await sign(secret, value)}`;
}

/** Returns the referrer when the ticket is authentic, unexpired and issued for this product. */
export async function verifyReferralTicket(
  secret: string, ticket: string, productId: string, now = Date.now(),
): Promise<string | null> {
  const [product, referrer, issued, sig, extra] = ticket.split(".");
  if (extra !== undefined || !product || !referrer || !issued || !sig) return null;
  if (product !== productId || !UUID.test(referrer) || !/^\d+$/.test(issued)) return null;
  const age = now / 1000 - Number(issued);
  if (age < -60 || age > REFERRAL_DAYS * 24 * 60 * 60) return null;
  const expected = await sign(secret, `${product}.${referrer}.${issued}`);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? referrer : null;
}
