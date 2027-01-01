import { createFileRoute, Link } from "@tanstack/react-router";
import { GuideArt } from "@/components/guide-art";
import { PageHeading, PageShell } from "@/components/page-layout";
import { SHARE_IMAGE_META } from "@/lib/share-image";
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
      ...SHARE_IMAGE_META,
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Page,
});

function Page() {
  return (
    <PageShell width="wide">
      <PageHeading title="Poradniki dla twórców" description={DESC} />
      <ul className="mt-10 grid gap-12 md:grid-cols-2 lg:mt-14 lg:gap-x-10 lg:gap-y-16">
        {GUIDES.map((g, index) => (
          <li key={g.slug} className={index === 0 ? "md:col-span-2" : undefined}>
            <Link
              to="/poradniki/$slug"
              params={{ slug: g.slug }}
              className={`group grid gap-6 ${index === 0 ? "md:grid-cols-2 md:items-center md:gap-10 lg:gap-16" : ""}`}
            >
              <GuideArt index={index} />
              <div>
                <h2 className={`page-subtitle leading-snug underline-offset-4 group-hover:underline ${index === 0 ? "text-2xl lg:text-[2rem]" : "text-xl lg:text-2xl"}`}>{g.title}</h2>
                <p className="mt-3 leading-relaxed text-foreground/75">{g.description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
