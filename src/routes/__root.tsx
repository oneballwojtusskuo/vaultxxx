import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/sonner";
import { PaymentTestModeBanner } from "@/components/payment-test-mode-banner";
import { WelcomePopup } from "@/components/welcome-popup";
import { OnboardingDialog } from "@/components/onboarding-dialog";
import { CookieBanner } from "@/components/cookie-banner";
import { CONSENT_DEFAULTS_SCRIPT } from "@/lib/consent-defaults";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="text-4xl font-bold tracking-tight">vlnd</p>
        <h1 className="page-title mt-10 text-[2rem] leading-tight">Nie ma takiej strony</h1>
        <p className="mt-3 leading-relaxed text-foreground/75">
          Adres jest nieprawidłowy albo strona została przeniesiona.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Wróć na stronę główną
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="page-title text-[2rem] leading-tight">Strona się nie wczytała</h1>
        <p className="mt-3 leading-relaxed text-foreground/75">
          Coś poszło nie tak po naszej stronie. Spróbuj ponownie albo wróć na stronę główną.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Spróbuj ponownie
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-input bg-background px-6 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            Strona główna
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "google-site-verification", content: "agZCLt-RaoqEOEG4VbUrL4GZJw3Z9C7Ms6GvF4-fgwA" },
      { name: "google-site-verification", content: "evHSL7oMb1VOo5h-RCiU0_1Zuyqqn8YgwHu2iwKzikk" },
      { title: "vlnd — kupuj, sprzedawaj i wymieniaj materiały cyfrowe" },
      {
        name: "description",
        content:
          "Premium marketplace cyfrowy. Grafiki, e-booki, muzyka, kod, kursy, modele 3D — kup, sprzedaj lub wymień z innymi twórcami.",
      },
      { property: "og:title", content: "vlnd — kupuj, sprzedawaj i wymieniaj materiały cyfrowe" },
      {
        property: "og:description",
        content:
          "Premium marketplace cyfrowy. Grafiki, e-booki, muzyka, kod, kursy, modele 3D — kup, sprzedaj lub wymień z innymi twórcami.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "vlnd — kupuj, sprzedawaj i wymieniaj materiały cyfrowe" },
      {
        name: "twitter:description",
        content:
          "Premium marketplace cyfrowy. Grafiki, e-booki, muzyka, kod, kursy, modele 3D — kup, sprzedaj lub wymień z innymi twórcami.",
      },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap" },
      { rel: "stylesheet", href: appCss },
    ],
    scripts: [{ children: CONSENT_DEFAULTS_SCRIPT }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: (props) => (
    <ErrorComponent error={props.error as Error} reset={props.reset} />
  ),
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isHomepage = pathname === "/" || pathname === "/browse";

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PaymentTestModeBanner />
        <div className={isHomepage ? undefined : "vlnd-platform"}>
          <Outlet />
        </div>
        <WelcomePopup />
        <OnboardingDialog />
        <CookieBanner />

        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
