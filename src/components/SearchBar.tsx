import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Search } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useI18n } from "../i18n";
import { defaultPeriod, validateDates, localDate } from "../utils/rental";
import { Button } from "./ui/Button";

export function SearchBar() {
  const { locations } = useApp();
  const { t } = useI18n();
  const [term, setTerm] = useState("short");
  const [locationId, setLocationId] = useState("");
  const [start, setStart] = useState(defaultPeriod().start.slice(0, 10));
  const [end, setEnd] = useState(defaultPeriod().end.slice(0, 10));
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  return (
    <form
      className="search-widget"
      onSubmit={(e) => {
        e.preventDefault();
        const problemKey = validateDates({
          start: start + "T10:00",
          end: end + "T10:00",
        });
        setError(problemKey ? t(problemKey) : "");
        if (!problemKey) {
          const query = new URLSearchParams({
            start: start + "T10:00",
            end: end + "T10:00",
            term,
          });
          if (category) query.set("category", category);
          if (locationId) query.set("locationId", locationId);
          navigate(`/cars?${query}`);
        }
      }}
    >
      <div className="rental-tabs" role="group" aria-label="Rental type">
        <button
          type="button"
          className={term === "short" ? "selected" : ""}
          onClick={() => {
            setTerm("short");
            setEnd(localDate(4));
          }}
        >
          {t("searchBar.shortTerm")}
        </button>
        <button
          type="button"
          className={term === "long" ? "selected" : ""}
          onClick={() => {
            setTerm("long");
            setEnd(localDate(31));
          }}
        >
          {t("searchBar.longTerm")} <span>{t("searchBar.save20")}</span>
        </button>
      </div>
      <div className="search-fields">
        <label>
          <span>
            <MapPin size={15} /> {t("searchBar.pickupLocation")}
          </span>
          <select
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          >
            <option value="">{t("app.locationLabel")}</option>
            {locations.map((loc) => (
              <option key={loc.id} value={String(loc.id)}>
                {loc.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("searchBar.pickupDate")}
          <input
            type="date"
            min={localDate()}
            value={start}
            onChange={(e) => setStart(e.target.value)}
            required
          />
        </label>
        <label>
          {t("searchBar.returnDate")}
          <input
            type="date"
            min={start}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            required
          />
        </label>
        <label>
          {t("searchBar.vehicleClass")}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{t("searchBar.allVehicles")}</option>
            <option value="economy">{t("class.economy")}</option>
            <option value="comfort">{t("class.comfort")}</option>
            <option value="suv">{t("class.suv")}</option>
          </select>
        </label>
        <Button type="submit">
          <Search size={18} /> {t("searchBar.findCar")}
        </Button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
