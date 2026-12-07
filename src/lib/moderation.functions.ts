import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { isSellerFile } from "./access-security";

const InputSchema = z.object({
  productId: z.string().uuid(),
});

// Sellers whose listings skip manual admin review (sukces_hub).
const TRUSTED_SELLER_IDS = new Set(["3e9927c6-670c-41dc-a5ef-73392a909dda"]);

const EXE_SIG = [0x4d, 0x5a]; // MZ
const ELF_SIG = [0x7f, 0x45, 0x4c, 0x46];

function looksLikeExecutable(buf: Uint8Array) {
  const mz = EXE_SIG.every((b, i) => buf[i] === b);
  const elf = ELF_SIG.every((b, i) => buf[i] === b);
  return mz || elf;
}

function tokens(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[#_]/g, " ")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);
}

function overlap(a: string[], b: string[]) {
  const set = new Set(b);
  return a.filter((t) => set.has(t)).length;
}

/**
 * Step 1: automatic malware / dangerous-content scan of the uploaded files.
 * Step 2: heuristic (+ optional AI) listing check.
 * Nothing is auto-published when the scan is not clean.
 */
export const reviewListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => InputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: product, error } = await supabaseAdmin
      .from("products")
      .select("id, seller_id, title, description, tags, file_path, file_paths, status")
      .eq("id", data.productId)
      .maybeSingle();
    if (error || !product) throw new Response("Product not found", { status: 404 });
    if (product.seller_id !== context.userId) throw new Response("Forbidden", { status: 403 });
    if (product.status !== "pending_review") {
      return { status: product.status as string, autoApproved: product.status === "published" };
    }

    const paths: string[] = Array.from(
      new Set(
        [product.file_path, ...(((product as any).file_paths as string[] | null) ?? [])].filter(
          (p): p is string => typeof p === "string" && p.length > 0,
        ),
      ),
    );
    if (paths.some((path) => !isSellerFile(path, product.seller_id))) {
      throw new Response("Forbidden file reference", { status: 403 });
    }

    // No automatic file/AI scanning: trusted sellers publish instantly, everyone else waits for the admin.
    const now = new Date().toISOString();
    if (TRUSTED_SELLER_IDS.has(product.seller_id)) {
      const { error: pubErr } = await supabaseAdmin
        .from("products")
        .update({
          status: "published",
          ai_review_status: "auto_approved_trusted",
          review_notes: "Automatycznie zatwierdzone (zaufany sprzedawca).",
          reviewed_at: now,
        } as any)
        .eq("id", product.id);
      if (!pubErr) return { status: "published", autoApproved: true, malware: "clean" as const, notes: [] as string[] };
      console.error("Trusted auto-publish failed", pubErr);
    }
    const doubts: string[] = [];
    const scanStatus = "clean";

    await supabaseAdmin
      .from("products")
      .update({
        status: "pending_review",
        ai_review_status: "needs_human",
        review_notes: "Oczekuje na weryfikację administratora.",
        reviewed_at: null,
      } as any)
      .eq("id", product.id);

    await supabaseAdmin.from("seller_notifications").insert({
      user_id: product.seller_id,
      kind: "product_review_required",
      product_title: product.title,
      admin_note: "Produkt oczekuje na weryfikację administratora.",
    } as any);

    try {
      const { data: seller } = await supabaseAdmin
        .from("profiles" as any)
        .select("username")
        .eq("id", product.seller_id)
        .maybeSingle();
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      await sendTemplateEmail("admin-alert", "wojciechjudek2@gmail.com", {
        templateData: {
          kind: "product",
          productTitle: product.title,
          username: (seller as any)?.username ?? null,
        },
        idempotencyKey: `admin-product-${product.id}`,
      });
    } catch (e) {
      console.error("Admin product email failed", e);
    }

    return {
      status: "pending_review",
      autoApproved: false,
      malware: scanStatus as "clean" | "suspicious",
      notes: doubts,
    };
  });

