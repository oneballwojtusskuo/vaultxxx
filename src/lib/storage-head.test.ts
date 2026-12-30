import { afterEach, describe, expect, it, vi } from "vitest";
import { readStorageHead } from "./storage-head.server";

const client = {
  storage: {
    from: () => ({
      createSignedUrl: async () => ({ data: { signedUrl: "https://files.test/big.pdf" }, error: null }),
    }),
  },
};
const MB = 1024 * 1024;

afterEach(() => vi.unstubAllGlobals());

describe("checking large uploads", () => {
  it("reads only the start of a 500 MB file, even when storage sends all of it", async () => {
    let sent = 0;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += MB;
        controller.enqueue(new Uint8Array(MB).fill(7));
        if (sent >= 500 * MB) controller.close();
      },
      cancel() {
        cancelled = true;
      },
    });
    vi.stubGlobal("fetch", async () => new Response(body, { headers: { "content-length": String(500 * MB) } }));

    const head = await readStorageHead(client, "product-files", "seller/big.pdf", 32);

    expect(head?.bytes).toEqual(new Uint8Array(32).fill(7));
    expect(head?.size).toBe(500 * MB);
    expect(sent).toBeLessThanOrEqual(3 * MB);
    expect(cancelled).toBe(true);
  });

  it("reports the full size when storage sends only the requested part", async () => {
    vi.stubGlobal("fetch", async () =>
      new Response(new Uint8Array(32), { status: 206, headers: { "content-range": "bytes 0-31/248101823" } }));
    expect((await readStorageHead(client, "product-files", "seller/big.pdf", 32))?.size).toBe(248101823);
  });

  it("returns nothing for a missing file", async () => {
    vi.stubGlobal("fetch", async () => new Response("missing", { status: 400 }));
    expect(await readStorageHead(client, "product-files", "seller/none.pdf", 32)).toBeNull();
  });
});
