import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translate, type AppLanguage } from "./translations";

const STORAGE_KEY = "nctb-kids-language";

type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  speechLang: "bn-BD" | "en-US";
  locale: "bn-BD" | "en-US";
};

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined,
);

function readStoredLanguage(): AppLanguage {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "en" ? "en" : "bn";
  } catch {
    return "bn";
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() =>
    typeof window === "undefined" ? "bn" : readStoredLanguage(),
  );

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures and keep the in-memory choice.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "bn" ? "bn" : "en";
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key, vars) => translate(language, key, vars),
      speechLang: language === "bn" ? "bn-BD" : "en-US",
      locale: language === "bn" ? "bn-BD" : "en-US",
    }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

export function localizedSubjectTitle(
  subject: { title?: string; title_bn?: string } | null | undefined,
  language: AppLanguage,
) {
  if (!subject) return language === "en" ? "Lesson" : "পাঠ";
  if (language === "en") return subject.title || subject.title_bn || "Lesson";
  return subject.title_bn || subject.title || "পাঠ";
}
