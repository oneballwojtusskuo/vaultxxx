import { describe, expect, it } from "vitest";
import { guestFreeDownloadUrl } from "./guest-download";
import { verifyDownloadToken } from "./download-token";

const id = "3f2b7c1e-8a4d-4c6f-9b1a-2d5e7f8a9b0c";

describe("guest free download link", () => {
  it("gives a free order a direct link to its own transaction", async () => {
    const url = await guestFreeDownloadUrl({ status: "released", transactionId: id }, "s");
    const token = decodeURIComponent(url!.split("t=")[1] ?? "");
    expect(await verifyDownloadToken("s", token)).toBe(id);
  });
  it("gives no link to an order that still waits for payment", async () => {
    expect(await guestFreeDownloadUrl({ status: "pending", transactionId: id }, "s")).toBeNull();
    expect(await guestFreeDownloadUrl({ status: "failed", transactionId: id }, "s")).toBeNull();
  });
});
