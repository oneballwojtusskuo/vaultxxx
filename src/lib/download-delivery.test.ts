import { describe, expect, it } from "vitest";
import { attachmentHeaders, isInAppBrowser } from "./download-delivery";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.3 Mobile/15E148 Safari/604.1";
const IPHONE_INSTAGRAM =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const ANDROID_FACEBOOK =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]";

describe("purchased file delivery", () => {
  it("saves a PDF to the device instead of opening it in the browser", () => {
    const headers = attachmentHeaders("Arsenal Riposty.pdf", new Headers({ "content-type": "application/pdf", "content-length": "3200980" }));
    expect(headers.get("content-disposition")).toMatch(/^attachment; filename="Arsenal Riposty\.pdf"/);
    expect(headers.get("content-type")).toBe("application/octet-stream");
    expect(headers.get("content-length")).toBe("3200980");
  });

  it("never lets a file name break out of the header", () => {
    const value = attachmentHeaders('zły"\r\nplik.pdf').get("content-disposition") ?? "";
    expect(value).not.toMatch(/[\r\n]/);
    expect(value.match(/"/g)?.length).toBe(2);
  });

  it("forces saving in real browsers and keeps the plain link in in-app browsers", () => {
    expect(isInAppBrowser(IPHONE_SAFARI)).toBe(false);
    expect(isInAppBrowser(ANDROID_CHROME)).toBe(false);
    expect(isInAppBrowser(null)).toBe(false);
    expect(isInAppBrowser(IPHONE_INSTAGRAM)).toBe(true);
    expect(isInAppBrowser(ANDROID_FACEBOOK)).toBe(true);
  });
});
