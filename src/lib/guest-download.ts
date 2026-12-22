import { createDownloadToken } from "./download-token";

/**
 * Direct download link for a guest's free order, so the file is one tap away
 * and creating an account stays optional. Paid orders never get a link here:
 * they are unlocked only after the payment is confirmed.
 */
export async function guestFreeDownloadUrl(
  result: { status: string; transactionId?: string },
  secret: string | undefined,
): Promise<string | null> {
  if (result.status !== "released" || !result.transactionId || !secret) return null;
  return `/api/public/download?t=${encodeURIComponent(await createDownloadToken(secret, result.transactionId))}`;
}
