export type Lang = "en" | "ne";
export type Theme = "light" | "dark";

export const LANG_COOKIE = "vk_lang";
export const THEME_COOKIE = "vk_theme";

export const toLang = (value?: string): Lang => (value === "ne" ? "ne" : "en");
export const toTheme = (value?: string): Theme => (value === "dark" ? "dark" : "light");
