import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { isPreviewHostname } from "./lib/access-security";
import { attachSupabaseAuth } from "@/lib/supabase-auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

/** Other websites cannot show vlnd inside their own page and trick people into clicking (previews must stay embeddable). */
const frameMiddleware = createMiddleware().server(async ({ next, request }) => {
  const result = await next();
  if (!isPreviewHostname(new URL(request.url).hostname, import.meta.env.DEV)) {
    try {
      result.response.headers.set("content-security-policy", "frame-ancestors 'self'");
    } catch {
      // Redirect responses can have read-only headers and nothing to frame.
    }
  }
  return result;
});

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [frameMiddleware, errorMiddleware],
}));
