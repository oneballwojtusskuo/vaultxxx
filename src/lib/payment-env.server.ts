import { getRequest } from "@tanstack/react-start/server";
import { allowedPaymentEnv, isPreviewHostname } from "./access-security";
import type { StripeEnv } from "./stripe.server";

/** Payment environment for the current request, decided by the address it was sent to. */
export function requestPaymentEnv(requested?: StripeEnv): StripeEnv {
  const hostname = new URL(getRequest().url).hostname;
  return allowedPaymentEnv(requested, isPreviewHostname(hostname, import.meta.env.DEV));
}
