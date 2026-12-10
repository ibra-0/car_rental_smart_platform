import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { en, type TranslationKey } from "./en";
import { ru } from "./ru";

export type Language = "en" | "ru";

const STORAGE_KEY = "driverent-lang";
const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  en,
  ru,
};

export function translate(
  lang: Language,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let text: string = dictionaries[lang][key] ?? en[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

function readInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ru") return stored;
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return "en";
}

interface I18nState {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors.
    }
  }, [lang]);

  function setLang(next: Language) {
    setLangState(next);
  }

  return (
    <I18nContext.Provider
      value={{
        lang,
        setLang,
        t: (key, params) => translate(lang, key, params),
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("LanguageProvider is missing");
  return ctx;
}

export type { TranslationKey };
