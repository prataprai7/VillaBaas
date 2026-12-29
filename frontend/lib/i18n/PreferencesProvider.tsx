"use client";

import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, Lang, Theme, THEME_COOKIE } from "./config";
import { createI18n, I18n } from "./create-i18n";

interface Preferences {
  i18n: I18n;
  theme: Theme;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
}

const PreferencesContext = createContext<Preferences | null>(null);

const remember = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
};

interface Props {
  lang: Lang;
  initialTheme: Theme;
  className: string;
  children: ReactNode;
}

/**
 * Holds the visitor's language and look, and draws the element that carries
 * them. The older pages are outside it and stay as they are.
 */
export function PreferencesProvider({ lang, initialTheme, className, children }: Props) {
  const router = useRouter();
  const [theme, setThemeState] = useState(initialTheme);

  const value = useMemo<Preferences>(
    () => ({
      i18n: createI18n(lang),
      theme,
      setLang: (next) => {
        remember(LANG_COOKIE, next);
        router.refresh(); // the server draws the page again in the new language
      },
      setTheme: (next) => {
        remember(THEME_COOKIE, next);
        setThemeState(next);
      },
    }),
    [lang, theme, router]
  );

  return (
    <PreferencesContext.Provider value={value}>
      <div className={className} lang={lang} data-theme={theme}>
        {children}
      </div>
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): Preferences {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences needs a PreferencesProvider above it");
  return value;
}

export const useI18n = () => usePreferences().i18n;
