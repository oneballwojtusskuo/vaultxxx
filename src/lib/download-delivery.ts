/**
 * Rules for handing a purchased file to the buyer's device.
 * Files are sent from our own address as a generic attachment, so browsers
 * (Safari on iPhone included) save them instead of opening a built-in viewer.
 */

const IN_APP_MARKERS =
  /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|TikTok|musical_ly|Bytedance|Snapchat|Pinterest|LinkedInApp|Line\/|; wv\)/i;

/**
 * In-app browsers (Instagram, Facebook, TikTok…) cannot save files at all.
 * For them we keep the plain link, which at least shows the file on screen.
 */
export function isInAppBrowser(userAgent: string | null | undefined): boolean {
  const ua = userAgent ?? "";
  if (!ua) return false;
  if (IN_APP_MARKERS.test(ua)) return true;
  // Real iOS browsers (Safari, Chrome, Firefox) all carry "Safari/"; embedded web views do not.
  return /iPhone|iPad|iPod/i.test(ua) && !/Safari\//i.test(ua);
}

/** Response headers that make every browser save the file under the given name. */
export function attachmentHeaders(fileName: string, upstream?: Headers): Headers {
  const ascii = fileName.replace(/[^\x20-\x7e]+/g, "_").replace(/["\\]/g, "_").trim() || "plik";
  const headers = new Headers({
    "content-type": "application/octet-stream",
    "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
  });
  if (upstream) {
    // A re-encoded body no longer matches the stored length.
    if (!upstream.get("content-encoding")) {
      const length = upstream.get("content-length");
      if (length) headers.set("content-length", length);
    }
    for (const key of ["content-range", "accept-ranges"]) {
      const value = upstream.get(key);
      if (value) headers.set(key, value);
    }
  }
  return headers;
}
