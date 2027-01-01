import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Public: exchanges an opened referral link for a signed ticket the checkout accepts. */
export const issueReferralTicket = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ productId: z.string().uuid(), referrerId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { issueTicket } = await import("./referral.server");
    return { ticket: await issueTicket(supabaseAdmin, data.productId, data.referrerId) };
  });
