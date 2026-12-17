import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  ShieldCheck,
  CarFront,
  MapPin,
  Sparkles,
  CalendarCheck,
  KeyRound,
} from "lucide-react";
import type { Car, CarClass } from "../types";
import { carService } from "../services/carService";
import { useI18n } from "../i18n";
import { SearchBar } from "../components/SearchBar";
import { CarGrid, Benefits } from "../components/Common";
import { Button } from "../components/ui/Button";

export default function Home() {
  const { t } = useI18n();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    carService
      .list({}, 12, 0)
      .then((page) => {
        if (active) setCars(page.items);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories: { id: CarClass; name: string; copy: string }[] = [
    { id: "economy", name: t("class.economy"), copy: t("home.catEconomyCopy") },
    { id: "comfort", name: t("class.comfort"), copy: t("home.catComfortCopy") },
    { id: "suv", name: t("class.suv"), copy: t("home.catSuvCopy") },
  ];

  return (
    <>
      <section className="hero container">
        <div className="hero-photo">
          <img
            src="/images/hero.jpg"
            alt="Dark sports car on an open road"
            fetchPriority="high"
          />
          <div className="hero-shade" />
          <div className="hero-copy">
            <span className="hero-label">
              <span /> {t("home.heroLabel")}
            </span>
            <h1>
              {t("home.heroTitle1")}
              <br />
              {t("home.heroTitle2")}
            </h1>
            <p>
              {t("home.heroText1")}
              <br />
              {t("home.heroText2")}
            </p>
            <Button asChild>
              <Link to="/cars">{t("home.heroCta")}</Link>
            </Button>
          </div>
          <div className="hero-caption">
            <MapPin size={16} />
            <span>{t("home.heroCaption")}</span>
          </div>
          <div className="hero-side">{t("home.heroSide")}</div>
        </div>
        <SearchBar />
      </section>
      <Benefits />
      <section className="section container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t("home.featuredEyebrow")}</span>
            <h2>{t("home.featuredTitle")}</h2>
            <p>{t("home.featuredText")}</p>
          </div>
          <Button asChild variant="outline">
            <Link to="/cars">{t("home.viewAllCars")}</Link>
          </Button>
        </div>
        {loading ? (
          <div className="loading" role="status">
            {t("app.loading")}
          </div>
        ) : failed ? (
          <p className="error" role="alert">
            {t("error.catalog")}
          </p>
        ) : cars.length ? (
          <>
            <CarGrid cars={cars.slice(0, 3)} />
            <p className="photo-note">{t("home.photoNote")}</p>
          </>
        ) : (
          <p>{t("error.emptyTitle")}</p>
        )}
      </section>
      <section className="categories-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{t("home.categoriesEyebrow")}</span>
              <h2>{t("home.categoriesTitle")}</h2>
            </div>
            <p>{t("home.categoriesText")}</p>
          </div>
          <div className="category-grid category-grid-3">
            {categories.map((c) => {
              const vehicle = cars.find((car) => car.carClass === c.id);
              return (
                <Link
                  className="category-card"
                  to={`/cars?category=${c.id}`}
                  key={c.id}
                >
                  {vehicle && (
                    <img
                      src={vehicle.displayImageUrl}
                      alt={`${vehicle.brand} ${vehicle.model}`}
                      loading="lazy"
                    />
                  )}
                  <div>
                    <h3>{c.name}</h3>
                    <p>{c.copy}</p>
                  </div>
                  <span className="category-icon">
                    <CarFront size={19} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      <section className="section container finder-banner">
        <div className="finder-art">
          <Compass strokeWidth={0.7} />
          <div className="finder-art-label">
            <Sparkles size={18} /> {t("home.finderArtLabel")}
          </div>
        </div>
        <div>
          <span className="eyebrow">{t("home.finderEyebrow")}</span>
          <h2>
            {t("home.finderTitle1")}
            <br />
            {t("home.finderTitle2")}
          </h2>
          <p>{t("home.finderText")}</p>
          <Button asChild variant="dark">
            <Link to="/recommendations">
              <Sparkles size={17} /> {t("home.finderCta")}
            </Link>
          </Button>
        </div>
      </section>
      <section className="section container how-section" id="how-it-works">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t("home.howEyebrow")}</span>
            <h2>{t("home.howTitle")}</h2>
          </div>
        </div>
        <div className="steps">
          {[
            [CarFront, t("home.step1Title"), t("home.step1Text")],
            [CalendarCheck, t("home.step2Title"), t("home.step2Text")],
            [KeyRound, t("home.step3Title"), t("home.step3Text")],
          ].map(([Icon, title, text], i) => {
            const I = Icon as typeof CarFront;
            return (
              <div key={String(title)}>
                <div className="step-icon">
                  <I size={25} />
                  <span>{i + 1}</span>
                </div>
                <h3>{String(title)}</h3>
                <p>{String(text)}</p>
              </div>
            );
          })}
        </div>
      </section>
      <section className="closing-banner container">
        <div>
          <ShieldCheck size={27} />
          <h2>
            {t("home.closingTitle1")}
            <br />
            {t("home.closingTitle2")}
          </h2>
        </div>
        <Button asChild>
          <Link to="/cars">{t("home.closingCta")}</Link>
        </Button>
      </section>
    </>
  );
}
