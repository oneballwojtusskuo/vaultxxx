/**
 * Reads only the beginning of a stored file.
 *
 * Product files can weigh hundreds of megabytes while the server has far less
 * memory, so checks must never use `download()`, which loads the whole file.
 */

type SignedUrlClient = {
  storage: {
    from: (bucket: string) => {
      createSignedUrl: (
        path: string,
        expiresIn: number,
      ) => PromiseLike<{ data: { signedUrl: string } | null; error: unknown }>;
    };
  };
};

export type StorageHead = { bytes: Uint8Array; size: number };

/** Returns null when the file does not exist or cannot be read. */
export async function readStorageHead(
  client: SignedUrlClient,
  bucket: string,
  path: string,
  maxBytes: number,
): Promise<StorageHead | null> {
  const { data: signed, error } = await client.storage.from(bucket).createSignedUrl(path, 60);
  if (error || !signed) return null;

  const response = await fetch(signed.signedUrl, {
    headers: { range: `bytes=0-${maxBytes - 1}` },
  });
  // An empty file has no first byte, so storage answers "range not satisfiable".
  if (response.status === 416) {
    await response.body?.cancel();
    return { bytes: new Uint8Array(0), size: 0 };
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    return null;
  }

  // Stop after maxBytes even when storage ignores the range and sends everything.
  const reader = response.body.getReader();
  const buffer = new Uint8Array(maxBytes);
  let length = 0;
  while (length < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    const part = value.subarray(0, maxBytes - length);
    buffer.set(part, length);
    length += part.length;
  }
  await reader.cancel();

  const total = Number(
    response.headers.get("content-range")?.split("/")[1] ?? response.headers.get("content-length"),
  );
  return { bytes: buffer.slice(0, length), size: Number.isFinite(total) && total > 0 ? total : length };
}
