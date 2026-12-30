import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export type UploadState = {
  phase: "uploading" | "checking" | "saving";
  fileName: string;
  sentBytes: number;
  totalBytes: number;
};

const megabytes = (bytes: number) =>
  (bytes / (1024 * 1024)).toLocaleString("pl-PL", { maximumFractionDigits: 1 });

export const uploadPercent = (state: UploadState) =>
  state.totalBytes > 0 ? Math.min(100, Math.floor((state.sentBytes / state.totalBytes) * 100)) : 0;

/** Shown while a listing is being sent; also warns before the page is closed mid-upload. */
export function UploadStatus({ state }: { state: UploadState }) {
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const percent = uploadPercent(state);
  const title =
    state.phase === "uploading"
      ? "Trwa przesyłanie plików"
      : state.phase === "checking"
        ? "Sprawdzam przesłany plik"
        : "Zapisuję ogłoszenie";

  return (
    <div className="space-y-3 rounded-xl bg-tint p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p role="status" className="flex min-w-0 items-center gap-2 font-semibold text-foreground">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          {title}
        </p>
        <span className="shrink-0 font-semibold tabular-nums text-foreground">{percent}%</span>
      </div>
      <Progress value={percent} aria-label="Postęp przesyłania" />
      <div className="space-y-1 text-sm text-muted-foreground">
        {state.phase !== "saving" && <p className="truncate">{state.fileName}</p>}
        <p className="tabular-nums">
          Przesłano {megabytes(state.sentBytes)} z {megabytes(state.totalBytes)} MB
        </p>
        <p>Nie zamykaj tej strony. Duże pliki mogą się wysyłać kilka minut.</p>
      </div>
    </div>
  );
}
