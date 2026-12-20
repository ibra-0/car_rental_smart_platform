import { useState } from "react";
import { Mountain, Plane, Sparkles } from "lucide-react";
import { useI18n, type TranslationKey } from "../i18n";
import { Button } from "./ui/Button";

interface Props {
  searching: boolean;
  error: TranslationKey | null;
  onSearch: (text: string) => void;
  onEdit: () => void;
}

export function TripPrompt({ searching, error, onSearch, onEdit }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState("");

  function edit(value: string) {
    setText(value);
    onEdit();
  }

  return (
    <form
      className="trip-prompt"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim().length >= 3) onSearch(text.trim());
      }}
    >
      <div className="row">
        <Sparkles className="accent" aria-hidden />
        <h2>
          <label htmlFor="trip-request">{t("finder.prompt")}</label>
        </h2>
      </div>
      <textarea
        id="trip-request"
        value={text}
        required
        maxLength={500}
        placeholder={t("finder.airportExample")}
        aria-describedby="trip-privacy"
        onChange={(event) => edit(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            if (!searching) event.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <div className="prompt-actions">
        <div className="trip-examples">
          <button
            type="button"
            onClick={() => edit(t("finder.airportExample"))}
          >
            <Plane size={16} aria-hidden /> {t("finder.airport")}
          </button>
          <button
            type="button"
            onClick={() => edit(t("finder.mountainExample"))}
          >
            <Mountain size={16} aria-hidden /> {t("finder.mountains")}
          </button>
        </div>
        <Button type="submit" disabled={searching || text.trim().length < 3}>
          {searching ? t("finder.searching") : t("finder.aiSubmit")}
        </Button>
      </div>
      <p id="trip-privacy">{t("finder.privacy")}</p>
      {error && (
        <p className="error" role="alert">
          {t(error)}
        </p>
      )}
    </form>
  );
}
