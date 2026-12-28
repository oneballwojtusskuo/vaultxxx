import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "Wróć" link that returns to the previous page in history instead of always
 * dumping the user back on the catalogue. Falls back to /browse when the page
 * was opened directly (e.g. from a shared or affiliate link).
 */
export function BackLink({
  className = "",
  label = "Wróć",
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
      return;
    }
    router.navigate({ to: "/browse" });
  };

  return (
    <button
      type="button"
      onClick={goBack}
      className={cn("mb-6 inline-flex min-h-9 items-center gap-1 text-sm text-muted-foreground hover:text-foreground", className)}
    >
      <ArrowLeft className="h-4 w-4" /> {label}
    </button>
  );
}
