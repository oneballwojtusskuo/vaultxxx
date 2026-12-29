export function isSellerFile(path: string, sellerId: string): boolean {
  const prefix = `${sellerId}/`;
  return path.startsWith(prefix) && path.length > prefix.length && !path.includes("..") && !path.includes("\\") && !path.includes("%");
}

export function trustedAppOrigin(candidate: string): string {
  try {
    const origin = new URL(candidate).origin;
    if (["https://vlnd.pl", "https://www.vlnd.pl", "https://vlnd.lovable.app", "https://id-preview--09f54668-4a05-4338-8a7c-a20024e1c999.lovable.app", "http://localhost:8080"].includes(origin)) return origin;
  } catch { /* Fall back to the canonical application. */ }
  return "https://vlnd.pl";
}

const PROJECT_ID = "09f54668-4a05-4338-8a7c-a20024e1c999";

/** Sign-in-gated preview hosts of this project. Everything else counts as the public site. */
export function isPreviewHostname(hostname: string, isDevServer = false): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return isDevServer;
  return [
    new RegExp(`^id-preview(?:-[a-z0-9]+)?--${PROJECT_ID}\\.lovable\\.app$`),
    new RegExp(`^live--${PROJECT_ID}(?:-thr[_-][a-z0-9]+)?\\.[a-z0-9-]+\\.lovable\\.app$`),
    new RegExp(`^(?:[a-z0-9-]+--)?${PROJECT_ID}\\.lovableproject(?:-dev)?\\.com$`),
    /^preview(?:-[a-z0-9]+)?--vlnd\.lovable\.app$/,
  ].some((pattern) => pattern.test(host));
}

/**
 * Test payments (free test cards) are accepted only on previews. On the public site a
 * caller could otherwise ask for a test checkout and receive a real product for nothing.
 */
export function allowedPaymentEnv(
  requested: "sandbox" | "live" | undefined,
  isPreview: boolean,
): "sandbox" | "live" {
  if (isPreview) return requested ?? "sandbox";
  if (requested === "sandbox") throw new Error("Płatności testowe są niedostępne na stronie publicznej.");
  return "live";
}
