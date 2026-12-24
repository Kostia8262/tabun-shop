// Текст згоди під формою підписки; код версії зберігається в панелі розсилок разом із підпискою.
// Змінили текст — нова версія (старі коди лишаються в панелі як доказ, на що людина погоджувалась).
import type { Lang } from "./i18n";

export const CONSENT: Record<Lang, { version: string; text: string }> = {
  uk: { version: "tabun-footer-2026-12-uk", text: "Підписуючись, ви погоджуєтесь отримувати листи TABUN про нові куртки й знижки. Відписатися можна в кожному листі." },
  en: { version: "tabun-footer-2026-12-en", text: "By subscribing, you agree to receive TABUN emails about new jackets and offers. You can unsubscribe in any email." },
};
export const CONSENT_VERSION = CONSENT.uk.version;
export const CONSENT_TEXT = CONSENT.uk.text;
