export type ConnectRequirementStatus = "currently_due" | "past_due";

export interface ConnectRequirements {
  status: ConnectRequirementStatus | null;
  deadline: string | null;
}

function isActionableStatus(v: unknown): v is ConnectRequirementStatus {
  return v === "past_due" || v === "currently_due";
}

function validIsoDate(v: unknown): string | null {
  if (typeof v !== "string" || !v) return null;
  const ms = Date.parse(v);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/**
 * Extracts creator-actionable Stripe Connect v2 verification requirements.
 * Ignores `eventually_due` and requirements currently awaiting Stripe review.
 */
export function parseConnectRequirements(acct: any): ConnectRequirements {
  const reqs = acct?.requirements;
  if (!reqs || typeof reqs !== "object") return { status: null, deadline: null };

  let status: ConnectRequirementStatus | null = null;
  if (Array.isArray(reqs.entries)) {
    for (const entry of reqs.entries) {
      if (entry?.awaiting_action_from !== "user") continue;
      const entryStatus = entry?.minimum_deadline?.status;
      if (entryStatus === "past_due") {
        status = "past_due";
        break;
      }
      if (entryStatus === "currently_due") status = "currently_due";
    }
  } else {
    const summaryStatus = reqs?.summary?.minimum_deadline?.status;
    if (isActionableStatus(summaryStatus)) status = summaryStatus;
  }

  const deadline = status ? validIsoDate(reqs?.summary?.minimum_deadline?.time) : null;
  return { status, deadline };
}

/**
 * Sends one notification when requirements first appear (`currently_due`)
 * and escalates once if they become `past_due`. Resets once cleared.
 */
export function shouldNotifyConnectVerification(
  prevNotified: ConnectRequirementStatus | null | undefined,
  nextStatus: ConnectRequirementStatus | null,
): boolean {
  if (!nextStatus) return false;
  if (nextStatus === "past_due") return prevNotified !== "past_due";
  return prevNotified == null;
}

export function formatVerificationDeadline(deadline: string | null | undefined): string | null {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });
}

export function buildVerificationNotification(
  status: ConnectRequirementStatus,
  deadline: string | null,
): { title: string; body: string } {
  const dateLabel = formatVerificationDeadline(deadline);
  if (status === "past_due") {
    return {
      title: "Pilne: uzupełnij weryfikację konta Stripe",
      body: "Stripe wymaga potwierdzenia tożsamości, aby wznowić lub utrzymać wypłaty ze sprzedaży. Otwórz zakładkę Wypłaty i dokończ weryfikację.",
    };
  }
  return {
    title: "Wymagana weryfikacja konta Stripe",
    body: dateLabel
      ? `Stripe prosi o potwierdzenie tożsamości do ${dateLabel}, inaczej wypłaty zostaną wstrzymane. Otwórz zakładkę Wypłaty i uzupełnij dane.`
      : "Stripe prosi o potwierdzenie tożsamości, inaczej wypłaty ze sprzedaży zostaną wkrótce wstrzymane. Otwórz zakładkę Wypłaty i uzupełnij dane.",
  };
}