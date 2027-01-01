// Referral commissions paused for an administrator (server only).
import { createStripeClient, getServerStripeEnv, type StripeEnv } from "@/lib/stripe.server";

type Admin = any;
export type ReferralReview = { status: "pending" | "approved" | "rejected"; reason: string };

/** Ids per request, so a long history does not exceed the address length limit. */
const CHUNK = 100;

export async function referralReviewsOf(admin: Admin, transactionIds: string[]): Promise<Map<string, ReferralReview>> {
  const reviews = new Map<string, ReferralReview>();
  for (let i = 0; i < transactionIds.length; i += CHUNK) {
    const { data, error } = await admin
      .from("referral_reviews")
      .select("transaction_id, status, reason")
      .in("transaction_id", transactionIds.slice(i, i + CHUNK));
    if (error) throw error;
    for (const r of data ?? []) reviews.set(r.transaction_id, { status: r.status, reason: r.reason });
  }
  return reviews;
}

export async function referralReviewStatuses(admin: Admin, transactionIds: string[]) {
  const reviews = await referralReviewsOf(admin, transactionIds);
  return new Map([...reviews].map(([id, review]) => [id, review.status]));
}

/** Re-checks unpaid commissions against the referrer's current connections. False when it could not. */
export async function flagReferralCommissions(admin: Admin, userId: string): Promise<boolean> {
  const { error } = await admin.rpc("flag_referral_commissions", { _user_id: userId });
  if (error) console.error("flag_referral_commissions failed", error);
  return !error;
}

/**
 * Sends creators the commission of rejected referrals when their share had already left.
 * Sales not paid out yet need nothing: the normal payout uses the raised seller amount.
 */
export async function returnRejectedCommissions(admin: Admin) {
  const { data: reviews, error } = await admin
    .from("referral_reviews")
    .select("transaction_id, transactions!inner(seller_id, seller_amount, currency, stripe_env, stripe_transfer_id, stripe_payment_intent_id)")
    .eq("status", "rejected")
    .is("return_transfer_id", null)
    .not("transactions.stripe_transfer_id", "is", null)
    .limit(50);
  if (error) {
    console.error("rejected referral lookup failed", error);
    return;
  }
  for (const { transaction_id: id, transactions: tx } of reviews ?? []) {
    try {
      const env: StripeEnv = (tx.stripe_env as StripeEnv) ?? getServerStripeEnv();
      const stripe = createStripeClient(env);
      const sent = await stripe.transfers.retrieve(tx.stripe_transfer_id);
      const missing = Math.round(Number(tx.seller_amount) * 100) - sent.amount;
      let transferId = "not_needed";
      if (missing > 0) {
        const destination = typeof sent.destination === "string" ? sent.destination : sent.destination?.id;
        if (!destination) throw new Error("Original transfer has no destination");
        const charge = typeof sent.source_transaction === "string" ? sent.source_transaction : sent.source_transaction?.id;
        const transfer = await stripe.transfers.create(
          {
            amount: missing,
            currency: sent.currency,
            destination,
            transfer_group: id,
            ...(charge ? { source_transaction: charge } : {}),
            metadata: { transactionId: id, kind: "referral_return" },
          },
          { idempotencyKey: `referral-return-${id}` },
        );
        transferId = transfer.id;
      }
      await admin.from("referral_reviews").update({ return_transfer_id: transferId }).eq("transaction_id", id);
    } catch (e: any) {
      // Left open, so the hourly sweep tries again.
      console.error("Referral commission return failed", id, e?.message);
    }
  }
}
