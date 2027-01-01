// Decides who, if anyone, earns the commission on a purchase (server only).
import { getRequest } from "@tanstack/react-start/server";
import { createReferralTicket, verifyReferralTicket } from "./referral-ticket";

type Admin = any;
type ReferredProduct = { id: string; seller_id: string; affiliate_commission_pct: number | null };
export type ReviewReason = "same_network" | "check_failed";

const secret = () => process.env["DOWNLOAD_LINK_SECRET"] ?? "";

/** Every address the request claims. A forged header only adds an entry, it cannot hide the real one. */
function requestIps(): string[] {
  const { headers } = getRequest();
  return ["cf-connecting-ip", "x-real-ip", "x-forwarded-for"]
    .flatMap((name) => (headers.get(name) ?? "").split(","))
    .map((ip) => ip.trim())
    .filter((ip) => ip !== "" && ip.length <= 45)
    .slice(0, 12);
}

async function isActiveAccount(admin: Admin, userId: string): Promise<boolean> {
  const { data, error } = await admin
    .from("profiles").select("id").eq("id", userId).eq("is_banned", false).maybeSingle();
  if (error) throw error;
  return !!data;
}

/** Proof that this visitor opened a referral link, or null when the link earns nothing. */
export async function issueTicket(admin: Admin, productId: string, referrerId: string): Promise<string | null> {
  if (!secret()) throw new Error("Referral signing secret is missing");
  const { data: product, error } = await admin
    .from("products").select("id, seller_id, affiliate_commission_pct")
    .eq("id", productId).eq("status", "published").maybeSingle();
  if (error) throw error;
  if (!product || !(product.affiliate_commission_pct > 0) || product.seller_id === referrerId) return null;
  if (!(await isActiveAccount(admin, referrerId))) return null;
  return createReferralTicket(secret(), productId, referrerId);
}

/**
 * Accepts a referral only with a signed ticket. Purchases by the referrer's own mailbox earn
 * nothing; a shared connection (home, school, mobile network) is left for an administrator.
 */
export async function resolveReferral(
  admin: Admin, ticket: string | null | undefined, product: ReferredProduct, buyerId: string,
): Promise<{ referrerId: string; review: ReviewReason | null } | null> {
  if (!ticket || !secret() || !((product.affiliate_commission_pct ?? 0) > 0)) return null;
  const referrerId = await verifyReferralTicket(secret(), ticket, product.id);
  if (!referrerId || referrerId === buyerId || referrerId === product.seller_id) return null;
  if (!(await isActiveAccount(admin, referrerId))) return null;

  const { data: verdict, error } = await admin.rpc("assess_referral", {
    _referrer_id: referrerId, _buyer_id: buyerId, _ips: requestIps(),
  });
  if (error) {
    console.error("assess_referral failed", error);
    return { referrerId, review: "check_failed" };
  }
  if (verdict === "blocked") return null;
  return { referrerId, review: verdict === "review" ? "same_network" : null };
}
