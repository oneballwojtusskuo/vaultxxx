import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import {
  getConnectStatus,
  getStripeDashboardLink,
  startConnectOnboarding,
} from "@/lib/connect.functions";
import { formatVerificationDeadline } from "@/lib/connect-requirements";
import { getStripeEnvironment } from "@/lib/stripe";

function safeEnv() {
  try {
    return getStripeEnvironment();
  } catch {
    return null;
  }
}

export function useConnectStatus(enabled = true) {
  const fetchStatus = useServerFn(getConnectStatus);
  const [env, setEnv] = useState<"sandbox" | "live" | null>(null);
  useEffect(() => setEnv(safeEnv()), []);
  const q = useQuery({
    queryKey: ["connect-status", env],
    enabled: enabled && !!env,
    queryFn: () => fetchStatus({ data: { environment: env! } }),
  });
  return { env, ...q };
}

export function ConnectPayoutsCard({
  compact = false,
  returnTo,
  onBeforeRedirect,
}: {
  compact?: boolean;
  returnTo?: "dashboard" | "sell";
  onBeforeRedirect?: () => Promise<unknown>;
}) {
  const { env, data: status, isLoading } = useConnectStatus();
  const qc = useQueryClient();
  const start = useServerFn(startConnectOnboarding);
  const dash = useServerFn(getStripeDashboardLink);
  const [busy, setBusy] = useState(false);

  const connect = async () => {
    if (!env) return toast.error("Płatności nie są skonfigurowane.");
    setBusy(true);
    try {
      const res: any = await start({ data: { environment: env, returnTo } });
      if (res?.error) throw new Error(res.error);
      if (onBeforeRedirect) await onBeforeRedirect();
      window.location.href = res.url;
    } catch (e: any) {
      toast.error(e?.message ?? "Nie udało się połączyć ze Stripe");
      setBusy(false);
    }
  };

  const openDashboard = async () => {
    if (!env) return;
    setBusy(true);
    try {
      const res: any = await dash({ data: { environment: env } });
      if (res?.error) throw new Error(res.error);
      window.open(res.url, "_blank", "noopener");
    } catch (e: any) {
      toast.error(e?.message ?? "Nie udało się otworzyć panelu Stripe");
    } finally {
      setBusy(false);
      qc.invalidateQueries({ queryKey: ["connect-status"] });
    }
  };

  const ready = !!status?.transfersEnabled;
  const reqStatus = status?.requirementsStatus ?? null;
  const deadlineLabel = formatVerificationDeadline(status?.requirementsDeadline);
  const needsAction = !!status?.connected && (!ready || !!reqStatus);

  return (
    <div className="space-y-5 rounded-2xl bg-tint p-5 lg:p-8">
      <div className="flex items-start gap-3">
        {ready ? <CheckCircle2 aria-hidden="true" strokeWidth={1.25} className="size-10 shrink-0 text-tone-teal" /> : <ShieldCheck aria-hidden="true" strokeWidth={1.25} className="size-10 shrink-0 text-tone-blue" />}
        <div className="min-w-0">
          <h2 className="page-subtitle text-lg">
            {ready ? "Konto Stripe połączone" : "Połącz konto Stripe, aby otrzymywać wypłaty"}
          </h2>
          {!compact && (
            <p className="text-sm text-muted-foreground mt-1">
              Wypłaty obsługuje Stripe. Po zwolnieniu depozytu Twoja część ze sprzedaży trafia
              automatycznie na Twoje konto Stripe, a Stripe przelewa ją na Twój rachunek bankowy.
              Numer konta i weryfikację tożsamości podajesz bezpośrednio w Stripe — nie
              przechowujemy ich na vlnd.
            </p>
          )}
          {status?.connected && !ready && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-amber-700">
              <AlertTriangle className="h-4 w-4" /> Dokończ weryfikację w Stripe, aby aktywować
              wypłaty.
            </p>
          )}
          {ready && !status?.payoutsEnabled && (
            <p className="mt-2 text-sm text-muted-foreground">
              Przelewy na bank aktywują się, gdy Stripe zakończy weryfikację.
            </p>
          )}
          {ready && reqStatus && (
            <p className={`mt-2 flex items-start gap-1.5 text-sm font-medium ${reqStatus === "past_due" ? "text-destructive" : "text-tone-amber"}`}>
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                {reqStatus === "past_due"
                  ? "Stripe wymaga pilnego potwierdzenia tożsamości — wypłaty mogą być wstrzymane."
                  : deadlineLabel
                    ? `Stripe wymaga potwierdzenia tożsamości do ${deadlineLabel}, inaczej wypłaty zostaną wstrzymane.`
                    : "Stripe wymaga potwierdzenia tożsamości — bez tego wypłaty zostaną wkrótce wstrzymane."}
              </span>
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(!ready || needsAction) && (
          <Button type="button" onClick={connect} disabled={busy || isLoading}>
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
            {reqStatus
              ? "Uzupełnij weryfikację w Stripe"
              : status?.connected
                ? "Dokończ konfigurację Stripe"
                : "Połącz konto Stripe"}
          </Button>
        )}
        {status?.connected && (
          <Button type="button" variant="outline" onClick={openDashboard} disabled={busy}>
            <ExternalLink className="h-4 w-4 mr-2" /> Panel wypłat Stripe
          </Button>
        )}
      </div>
    </div>
  );
}

/** Top-of-dashboard warning banner shown on every tab when Stripe requires verification. */
export function ConnectVerificationBanner({
  status,
  env,
}: {
  status: { connected: boolean; requirementsStatus?: "currently_due" | "past_due" | null; requirementsDeadline?: string | null } | undefined;
  env: "sandbox" | "live" | null;
}) {
  const start = useServerFn(startConnectOnboarding);
  const [busy, setBusy] = useState(false);
  const reqStatus = status?.connected ? status.requirementsStatus ?? null : null;
  if (!reqStatus) return null;

  const deadlineLabel = formatVerificationDeadline(status?.requirementsDeadline);
  const urgent = reqStatus === "past_due";

  const openVerification = async () => {
    if (!env) return toast.error("Płatności nie są skonfigurowane.");
    setBusy(true);
    try {
      const res: any = await start({ data: { environment: env, returnTo: "dashboard" } });
      if (res?.error) throw new Error(res.error);
      window.location.href = res.url;
    } catch (e: any) {
      toast.error(e?.message ?? "Nie udało się otworzyć weryfikacji Stripe");
      setBusy(false);
    }
  };

  return (
    <div
      role="alert"
      className={`mt-8 flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
        urgent ? "border-destructive/40 bg-destructive/5" : "border-tone-amber/40 bg-tint"
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertTriangle className={`h-5 w-5 shrink-0 mt-0.5 ${urgent ? "text-destructive" : "text-tone-amber"}`} />
        <div className="min-w-0">
          <p className="font-semibold text-foreground">
            {urgent ? "Pilne: uzupełnij weryfikację w Stripe" : "Wymagana weryfikacja konta Stripe"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {urgent
              ? "Stripe wymaga potwierdzenia tożsamości, aby utrzymać lub wznowić wypłaty ze sprzedaży."
              : deadlineLabel
                ? `Potwierdź tożsamość w Stripe do ${deadlineLabel}, inaczej wypłaty ze sprzedaży zostaną wstrzymane.`
                : "Potwierdź tożsamość w Stripe (np. dokument tożsamości), inaczej wypłaty ze sprzedaży zostaną wkrótce wstrzymane."}
          </p>
        </div>
      </div>
      <Button type="button" onClick={openVerification} disabled={busy} className="shrink-0">
        {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
        Uzupełnij weryfikację
      </Button>
    </div>
  );
}
