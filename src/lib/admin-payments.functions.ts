import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** Admin-only overview of all orders, payouts and their statuses. */
export const listAdminPayments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getAdminClientForContext } = await import("@/lib/admin-auth.server");
    const admin = await getAdminClientForContext(context);

    const { data: txs, error } = await admin
      .from("transactions")
      .select(
        "id,product_id,buyer_id,seller_id,amount,buyer_price,currency,status,source,created_at,held_at,auto_release_at,released_at,disputed_at,dispute_reason,seller_amount,platform_amount,affiliate_amount,affiliate_user_id,payout_status,payout_error,stripe_env,stripe_session_id,stripe_payment_intent_id,stripe_transfer_id",
      )
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;

    const { data: payouts, error: pErr } = await admin
      .from("affiliate_payouts")
      .select("id,user_id,amount,currency,status,paid_at,created_at,environment,stripe_transfer_id,error")
      .order("created_at", { ascending: false })
      .limit(200);
    if (pErr) throw pErr;

    const productIds = [...new Set((txs ?? []).map((t) => t.product_id).filter(Boolean))] as string[];
    const userIds = [
      ...new Set(
        [
          ...(txs ?? []).flatMap((t) => [t.buyer_id, t.seller_id, t.affiliate_user_id]),
          ...(payouts ?? []).map((p) => p.user_id),
        ].filter(Boolean),
      ),
    ] as string[];

    const [{ data: products }, { data: profiles }, usersRes] = await Promise.all([
      productIds.length
        ? admin.from("products").select("id,title").in("id", productIds)
        : Promise.resolve({ data: [] as { id: string; title: string }[] }),
      userIds.length
        ? admin.from("profiles").select("id,username,display_name").in("id", userIds)
        : Promise.resolve({ data: [] as any[] }),
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    const titles = new Map((products ?? []).map((p: any) => [p.id, p.title as string]));
    const emails = new Map((usersRes.data?.users ?? []).map((u) => [u.id, u.email ?? null]));
    const names = new Map(
      (profiles ?? []).map((p: any) => [p.id, (p.username || p.display_name || null) as string | null]),
    );
    const who = (id: string | null) =>
      id ? { id, name: names.get(id) ?? null, email: emails.get(id) ?? null } : null;

    const { referralReviewsOf } = await import("@/lib/referral-review.server");
    const reviews = await referralReviewsOf(admin, (txs ?? []).map((t) => t.id));

    return {
      transactions: (txs ?? []).map((t) => ({
        ...t,
        referral_review: reviews.get(t.id) ?? null,
        product_title: t.product_id ? titles.get(t.product_id) ?? "(usunięty produkt)" : "—",
        buyer: who(t.buyer_id),
        seller: who(t.seller_id),
        affiliate: who(t.affiliate_user_id),
      })),
      payouts: (payouts ?? []).map((p) => ({ ...p, user: who(p.user_id) })),
    };
  });

/** Admin-only: release one escrowed sale now and transfer the seller share via Stripe Connect. */
export const adminReleaseEscrow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { transactionId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input?.transactionId ?? "")) throw new Error("Invalid id");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { getAdminClientForContext } = await import("@/lib/admin-auth.server");
    const admin = await getAdminClientForContext(context);
    const { data: tx, error } = await admin
      .from("transactions")
      .update({ status: "released" as any, released_at: new Date().toISOString(), payout_status: "queued" } as any)
      .eq("id", data.transactionId)
      .eq("status", "held" as any)
      .select("id")
      .maybeSingle();
    if (error) return { error: error.message };
    if (!tx) return { error: "Zamówienie nie jest w depozycie." };
    const { payoutSellerForTransaction } = await import("@/lib/connect.server");
    await payoutSellerForTransaction(admin as any, tx.id);
    const { data: after } = await admin
      .from("transactions")
      .select("payout_status,payout_error,stripe_transfer_id")
      .eq("id", tx.id)
      .maybeSingle();
    return { ok: true, ...(after ?? {}) };
  });

/** Admin-only: pays a paused referral commission as usual, or gives it back to the creator. */
export const decideReferralReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ transactionId: z.string().uuid(), approve: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { getAdminClientForContext } = await import("@/lib/admin-auth.server");
    const admin = await getAdminClientForContext(context);
    const { data: outcome, error } = await admin.rpc("resolve_referral_review", {
      _transaction_id: data.transactionId,
      _approve: data.approve,
      _admin_id: context.userId,
    });
    if (error) return { error: error.message };
    if (outcome === "rejected") {
      const { returnRejectedCommissions } = await import("@/lib/referral-review.server");
      await returnRejectedCommissions(admin);
    }
    return { outcome };
  });
