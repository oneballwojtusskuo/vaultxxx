import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cn } from "@/lib/utils";

/** Header, centred content column and footer shared by the sub-pages. */
export function PageShell({ width = "default", className, children }: { width?: "narrow" | "default" | "wide"; className?: string; children: ReactNode }) {
  const max = width === "wide" ? "max-w-[1240px]" : width === "narrow" ? "max-w-[820px]" : "max-w-[1080px]";
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <SiteHeader />
      <main className={cn("mx-auto w-full flex-1 px-4 py-10 lg:px-8 lg:py-16", max, className)}>{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHeading({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 max-w-2xl">
        <h1 className="page-title text-[2rem] leading-tight lg:text-[2.75rem]">{title}</h1>
        {description && <p className="mt-3 leading-relaxed text-foreground/75 lg:text-lg">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

const TONES = {
  coral: "text-tone-coral",
  teal: "text-tone-teal",
  blue: "text-tone-blue",
  amber: "text-tone-amber",
  violet: "text-tone-violet",
} as const;
export type Tone = keyof typeof TONES;

/** Large thin line icon next to a short text, meant to sit between hairlines. */
export function Topic({ icon: Icon, tone, title, as: Heading = "h2", children }: { icon: LucideIcon; tone: Tone; title: string; as?: "h2" | "h3"; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[44px_minmax(0,1fr)] gap-5 lg:grid-cols-[64px_minmax(0,1fr)] lg:gap-7">
      <Icon aria-hidden="true" strokeWidth={1.25} className={cn("mt-1 size-11 lg:size-14", TONES[tone])} />
      <div>
        <Heading className="page-subtitle text-lg lg:text-xl">{title}</Heading>
        <p className="mt-2 leading-relaxed text-foreground/75">{children}</p>
      </div>
    </div>
  );
}

/** Settings-style row: what it is on the left, the controls on the right. */
export function FormSection({ title, description, children }: { title: ReactNode; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-border py-9 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14 lg:py-11">
      <div>
        <h2 className="page-subtitle text-xl">{title}</h2>
        {description && <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</div>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, tone = "violet", children, action }: { icon: LucideIcon; tone?: Tone; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center">
      <Icon aria-hidden="true" strokeWidth={1.25} className={cn("size-14", TONES[tone])} />
      <p className="mt-5 max-w-sm leading-relaxed text-foreground/75">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Key figures in one row, separated by hairlines. */
export function Figures({ items }: { items: { label: string; value: string | number }[] }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-y-6", items.length === 3 ? "sm:grid-cols-3" : "md:grid-cols-4")}>
      {items.map((item) => (
        <div key={item.label} className="border-l border-border pl-4 lg:pl-6">
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 text-2xl font-medium tabular-nums lg:text-3xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
