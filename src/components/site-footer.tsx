import { Link } from "@tanstack/react-router";
import { openCookieSettings } from "@/components/cookie-banner";
import { OPERATOR_CONTACT } from "@/lib/operator";
import { Button } from "@/components/ui/button";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background mt-16">
      <div className="marketplace-shell py-10 space-y-6">
        <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
          <div className="flex items-start gap-2">
            <span className="text-sm leading-relaxed text-muted-foreground">
              © {new Date().getFullYear()} <span className="font-semibold text-foreground">vlnd</span> — marketplace cyfrowy
            </span>
          </div>
          <div className="grid grid-cols-2 items-start gap-x-6 gap-y-4 sm:grid-cols-3">
            <Link
              to="/polecaj-i-zarabiaj"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Polecaj i zarabiaj
            </Link>
            <Link
              to="/poradniki"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Poradniki
            </Link>
            <Link
              to="/help"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Centrum pomocy
            </Link>
            <Link
              to="/regulamin"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Regulamin
            </Link>
            <Link
              to="/polityka-prywatnosci"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Polityka prywatności
            </Link>
            <Link
              to="/moje-dane"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Moje dane (RODO)
            </Link>
            <a
              href={`mailto:${OPERATOR_CONTACT}`}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Kontakt
            </a>
            <Button
              type="button"
              variant="link"
              onClick={openCookieSettings}
              className="h-auto p-0 text-xs font-normal text-muted-foreground justify-start hover:text-foreground transition-colors"
            >
              Ustawienia cookies
            </Button>
            <Link
              to="/report-infringement"
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Zgłoś naruszenie praw autorskich
            </Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
