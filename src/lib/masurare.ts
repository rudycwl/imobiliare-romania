/**
 * Măsurarea (Google Analytics 4 și pixelul Meta), doar cu acordul vizitatorului din bannerul de cookie-uri.
 * Rudy, 08.12.2026: „Recomandarea mea: întâi GA4 și pixelul … Abia apoi testul mic, pe un singur oraș. -- ocupa-te”.
 * ID-urile se pun în /configurare (NEXT_PUBLIC_GA4_ID = „G-…”, NEXT_PUBLIC_META_PIXEL_ID = cifre). Fără ele nu se încarcă nimic.
 */
// Proprietatea GA4 „CheiaMea” (cont cheiamearo@gmail.com, fluxul web cheiamea.ro, 08.12.2026). ID-ul de măsurare e public
// (apare în pagină); din /configurare se poate înlocui.
export const ID_GA4 = (process.env.NEXT_PUBLIC_GA4_ID || "G-0WP51LZ65V").trim();
// Pixelul Meta „CheiaMea” (compania Meta CheiaMea, contul de reclame CheiaMea act_2231172290803214), creat 09.12.2026.
export const ID_PIXEL = (process.env.NEXT_PUBLIC_META_PIXEL_ID || "2204114353833880").trim();
export const MASURARE_CONFIGURATA = /^G-[A-Z0-9]{4,}$/.test(ID_GA4) || /^\d{6,20}$/.test(ID_PIXEL);

/**
 * Alegerea din banner (cookie-ul cm_cookie): „nu” = doar necesare; „s” = statistici (sursa vizitei + Google Analytics);
 * „sm” = statistici + marketing (pixelul Meta); „da” = acordul vechi, doar pentru statisticile noastre (fără terți).
 */
export type Alegere = "nu" | "da" | "s" | "sm";
export const citesteAlegere = (): Alegere | null => (typeof document === "undefined" ? null : ((document.cookie.match(/(?:^|;\s*)cm_cookie=(nu|da|s|sm)(?:;|$)/)?.[1] as Alegere) ?? null));
export const acordStatistici = (a: Alegere | null) => a === "da" || a === "s" || a === "sm";
export const acordTerti = (a: Alegere | null) => a === "s" || a === "sm";
export const acordMarketing = (a: Alegere | null) => a === "sm";

type Fereastra = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };

/** Evenimentele care contează pentru reclame: cont nou, anunț publicat, telefon afișat. */
export function masoara(eveniment: "inregistrare" | "anunt_publicat" | "telefon", date: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as Fereastra;
  w.gtag?.("event", eveniment === "inregistrare" ? "sign_up" : eveniment, date);
  if (eveniment === "inregistrare") w.fbq?.("track", "CompleteRegistration", date);
  else if (eveniment === "anunt_publicat") w.fbq?.("track", "Lead", { content_category: "anunt", ...date });
  else w.fbq?.("track", "Contact", date);
}
