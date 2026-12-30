import { supabase } from "@/lib/supabase-browser";

/**
 * Uploads a file to storage and reports how many bytes have left the device.
 * The storage client uses fetch, which cannot report upload progress.
 */
export async function uploadWithProgress(
  bucket: "product-previews" | "product-files",
  path: string,
  file: File,
  onProgress: (sentBytes: number) => void,
): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sesja wygasła. Zaloguj się ponownie i spróbuj jeszcze raz.");

  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file);

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const target = path.split("/").map(encodeURIComponent).join("/");
    request.open("POST", `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${bucket}/${target}`);
    request.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
    request.setRequestHeader("authorization", `Bearer ${token}`);
    request.setRequestHeader("x-upsert", "false");
    request.upload.onprogress = (event) => onProgress(Math.min(event.loaded, file.size));
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(file.size);
        resolve();
        return;
      }
      console.error("Upload failed", request.status, request.responseText);
      reject(
        new Error(
          request.status === 413 || request.responseText.includes("maximum allowed size")
            ? `Plik „${file.name}” jest za duży.`
            : `Nie udało się przesłać pliku „${file.name}”. Spróbuj ponownie.`,
        ),
      );
    };
    request.onerror = () =>
      reject(new Error("Przesyłanie zostało przerwane. Sprawdź internet i spróbuj ponownie."));
    request.onabort = () => reject(new Error("Przesyłanie zostało przerwane."));
    request.send(body);
  });
}
