import { Children, isValidElement, type ReactNode } from "react";
import { PageShell } from "@/components/page-layout";
import { slugifyHeading } from "@/lib/headings";

type SectionProps = { id?: string; title: string; children: ReactNode };

/** Long document: contents on the left on desktop, readable column on the right. */
export function DocLayout({ title, meta, children }: { title: string; meta: ReactNode; children: ReactNode }) {
  const sections = Children.toArray(children).flatMap((child) =>
    isValidElement<SectionProps>(child) && child.type === DocSection ? [child.props] : [],
  );
  return (
    <PageShell>
      <header className="max-w-3xl">
        <h1 className="page-title text-[2rem] leading-tight lg:text-[2.75rem]">{title}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{meta}</p>
      </header>
      <div className="mt-10 grid gap-14 border-t border-border pt-10 lg:mt-14 lg:grid-cols-[250px_minmax(0,1fr)] lg:pt-14">
        <nav aria-label="Spis treści" className="hidden lg:block">
          <ol className="sticky top-8 max-h-[calc(100vh_-_4rem)] space-y-3 overflow-y-auto text-sm leading-snug">
            {sections.map((section) => (
              <li key={section.title}>
                <a href={`#${section.id ?? slugifyHeading(section.title)}`} className="text-muted-foreground hover:text-primary">{section.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="min-w-0 max-w-[720px] space-y-12">{children}</article>
      </div>
    </PageShell>
  );
}

export function DocSection({ id, title, children }: SectionProps) {
  return (
    <section id={id ?? slugifyHeading(title)} className="scroll-mt-8">
      <h2 className="page-subtitle text-xl lg:text-2xl">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-foreground/80 [&_a]:text-primary [&_b]:font-semibold [&_b]:text-foreground [&_li]:mb-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6">
        {children}
      </div>
    </section>
  );
}
