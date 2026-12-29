import "server-only";
import { cookies } from "next/headers";
import { LANG_COOKIE, THEME_COOKIE, toLang, toTheme } from "./config";
import { createI18n } from "./create-i18n";
import { LISTING_CONTENT_NE } from "./messages-listing";
import { VILLA_CONTENT_NE } from "./villa-content-ne";

/** Language and look the visitor chose. English and light until they choose. */
export async function getPreferences() {
  const jar = await cookies();
  return {
    lang: toLang(jar.get(LANG_COOKIE)?.value),
    theme: toTheme(jar.get(THEME_COOKIE)?.value),
  };
}

export async function getI18n() {
  const { lang } = await getPreferences();
  return {
    ...createI18n(lang),
    /** Text that belongs to a villa, such as a rule or a photo caption. Kept on the server, because it is long. */
    content: (text: string) => (lang === "ne" ? VILLA_CONTENT_NE[text] ?? LISTING_CONTENT_NE[text] ?? text : text),
  };
}

export type ServerI18n = Awaited<ReturnType<typeof getI18n>>;
