import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X, MapPin, CarFront, Globe, Search, Bell } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useI18n, type Language } from "../i18n";
import { localDate } from "../utils/rental";
import { Button } from "./ui/Button";

export function Logo() {
  return (
    <Link className="logo" to="/" aria-label="DriveRent home">
      <span className="logo-mark">
        <CarFront size={23} strokeWidth={2} />
      </span>
      Drive<span>Rent</span>
      <span className="logo-period">.</span>
    </Link>
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  const { user, unreadCount, logout } = useApp();
  const { lang, setLang, t } = useI18n();
  const location = useLocation();

  return (
    <>
      <a className="skip-link" href="#main">
        {t("app.skipToContent")}
      </a>
      <header>
        <div className="container header-inner">
          <Logo />
          <nav
            aria-label={t("nav.mainAria")}
            className={open ? "nav open" : "nav"}
          >
            <NavLink to="/" end onClick={() => setOpen(false)}>
              {t("nav.home")}
            </NavLink>
            <NavLink to="/cars" onClick={() => setOpen(false)}>
              {t("nav.cars")}
            </NavLink>
            <NavLink to="/recommendations" onClick={() => setOpen(false)}>
              {t("nav.recommendations")}{" "}
              <span className="tiny-badge">{t("nav.tryIt")}</span>
            </NavLink>
            <NavLink to="/search" onClick={() => setOpen(false)}>
              {t("nav.search")}
            </NavLink>
            {user && (
              <NavLink to="/dashboard" onClick={() => setOpen(false)}>
                {t("nav.dashboard")}
                {unreadCount > 0 && (
                  <span
                    className="tiny-badge"
                    aria-label={`${unreadCount} unread`}
                  >
                    <Bell size={11} /> {unreadCount}
                  </span>
                )}
              </NavLink>
            )}
            {user?.role === "admin" && (
              <NavLink to="/admin" onClick={() => setOpen(false)}>
                {t("nav.admin")}
              </NavLink>
            )}
          </nav>
          <div className="header-actions">
            <Link
              to="/search"
              className="icon-button desktop-search-btn"
              aria-label={t("nav.search")}
            >
              <Search size={18} />
            </Link>
            <div
              className="lang-switch"
              role="group"
              aria-label={t("nav.language")}
            >
              {(["en", "ru"] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={lang === code ? "active" : ""}
                  aria-pressed={lang === code}
                  onClick={() => setLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            {user ? (
              <Button variant="outline" onClick={logout}>
                {t("nav.signOut")}
              </Button>
            ) : (
              <Button asChild variant="dark">
                <Link to="/login">{t("nav.signIn")}</Link>
              </Button>
            )}
            <button
              className="icon-button mobile-menu"
              aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" key={location.pathname}>
        <Outlet />
      </main>
      <footer>
        <div className="container">
          <div className="footer-main">
            <div>
              <Logo />
              <p>
                {t("footer.tagline1")}
                <br />
                {t("footer.tagline2")}
              </p>
              <span className="footer-place">
                <MapPin size={15} /> {t("app.locationFull")}
              </span>
            </div>
            <div>
              <h4>{t("footer.onTheRoad")}</h4>
              <Link to="/cars">{t("footer.exploreFleet")}</Link>
              <Link
                to={`/cars?${new URLSearchParams({ term: "long", start: localDate(1) + "T10:00", end: localDate(31) + "T10:00" })}`}
              >
                {t("footer.longTerm")}
              </Link>
              <Link to="/recommendations">{t("footer.findMatch")}</Link>
              <Link to="/search">{t("footer.globalSearch")}</Link>
            </div>
            <div>
              <h4>{t("footer.yourAccount")}</h4>
              <Link to="/dashboard">{t("nav.dashboard")}</Link>
              {!user && <Link to="/login">{t("nav.signIn")}</Link>}
              {user?.role === "admin" && (
                <Link to="/admin">{t("nav.admin")}</Link>
              )}
              <a href="/photo-credits.html">{t("footer.photoCredits")}</a>
            </div>
            <div>
              <h4>{t("footer.madeFor")}</h4>
              <p>{t("footer.universityNote")}</p>
              <Globe size={20} />
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              {t("footer.copyright", { year: new Date().getFullYear() })}
            </span>
            <span>{t("footer.almaty")}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
