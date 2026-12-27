import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GUIDES } from "@/lib/guides";

const TITLE = "Poradniki dla twórców — vlnd";
const DESC = "Praktyczne poradniki o sprzedaży produktów cyfrowych w Polsce: e-booki, notatki, szablony i zarabianie na poleceniach.";
const URL = "https://vlnd.lovable.app/poradniki";

export const Route = createFileRoute("/poradniki/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 container mx-auto px-4 py-14 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Poradniki dla twórców</h1>
        <p className="mt-3 text-muted-foreground">{DESC}</p>
        <ul className="mt-10 space-y-6">
          {GUIDES.map((g) => (
            <li key={g.slug} className="border-b border-border/50 pb-6">
              <Link to="/poradniki/$slug" params={{ slug: g.slug }} className="text-xl font-semibold hover:text-primary">
                {g.title}
              </Link>
              <p className="mt-2 text-sm text-muted-foreground">{g.description}</p>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
