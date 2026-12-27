import { Link } from "@tanstack/react-router";
import { openCookieSettings } from "@/components/cookie-banner";
import { OPERATOR_CONTACT } from "@/lib/operator";
import { Button } from "@/components/ui/button";

const linkClass = "text-muted-foreground hover:text-foreground hover:underline";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border bg-muted/50 text-sm">
      <div className="page-width grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <span className="font-display text-xl font-bold">vlnd</span>
          <p className="mt-1 text-muted-foreground">Pliki cyfrowe od twórców</p>
        </div>
        <div>
          <p className="font-semibold">Serwis</p>
          <ul className="mt-3 space-y-2">
            <li><Link to="/browse" className={linkClass}>Katalog</Link></li>
            <li><Link to="/sell" className={linkClass}>Sprzedawaj</Link></li>
            <li><Link to="/polecaj-i-zarabiaj" className={linkClass}>Polecaj i zarabiaj</Link></li>
            <li><Link to="/poradniki" className={linkClass}>Poradniki</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Pomoc</p>
          <ul className="mt-3 space-y-2">
            <li><Link to="/help" className={linkClass}>Centrum pomocy</Link></li>
            <li><a href={`mailto:${OPERATOR_CONTACT}`} className={linkClass}>Kontakt</a></li>
            <li><Link to="/report-infringement" className={linkClass}>Zgłoś naruszenie praw autorskich</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Dokumenty</p>
          <ul className="mt-3 space-y-2">
            <li><Link to="/regulamin" className={linkClass}>Regulamin</Link></li>
            <li><Link to="/polityka-prywatnosci" className={linkClass}>Polityka prywatności</Link></li>
            <li><Link to="/moje-dane" className={linkClass}>Moje dane (RODO)</Link></li>
            <li>
              <Button
                type="button"
                variant="link"
                onClick={openCookieSettings}
                className={`h-auto p-0 font-normal ${linkClass}`}
              >
                Ustawienia cookies
              </Button>
            </li>
          </ul>
        </div>
      </div>
      <div className="page-width">
        <p className="border-t border-border py-4 text-xs text-muted-foreground">
          © {new Date().getFullYear()} vlnd
        </p>
      </div>
    </footer>
  );
}
