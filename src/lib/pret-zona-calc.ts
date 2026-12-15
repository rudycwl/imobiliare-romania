// Calcule pure pentru pagina anunțului (fără bază de date), ca să poată fi testate:
// „Actualizat acum X ore” (anunțurile preluate din linkul de pe site-ul agenției) și prețul pe m² față de media zonei.

/** „acum câteva minute”, „acum o oră”, „acum 5 ore”, „ieri”, „acum 3 zile”. */
export function textAcum(la: Date, acum = new Date()): string {
  const min = Math.max(0, Math.floor((acum.getTime() - la.getTime()) / 60_000));
  if (min < 60) return "acum câteva minute";
  const ore = Math.floor(min / 60);
  if (ore === 1) return "acum o oră";
  if (ore < 24) return `acum ${ore} ${ore < 20 ? "ore" : "de ore"}`;
  const zile = Math.floor(ore / 24);
  if (zile === 1) return "ieri";
  return `acum ${zile} ${zile < 20 ? "zile" : "de zile"}`;
}

/** Afișăm „Actualizat” doar dacă ultima verificare a reușit și e din ultimele 2 zile (altfel informația ar induce în eroare). */
export function actualizareRecenta(
  a: { sursaLink: string | null; sursaActiva: boolean; sursaStare: string | null; sursaVerificatLa: Date | null },
  acum = new Date(),
): Date | null {
  if (!a.sursaLink || !a.sursaActiva || a.sursaStare !== "ok" || !a.sursaVerificatLa) return null;
  return acum.getTime() - a.sursaVerificatLa.getTime() <= 48 * 3_600_000 ? a.sursaVerificatLa : null;
}

/** Sub atâtea anunțuri comparabile nu afișăm comparația (ar fi prețul unui singur vânzător). */
export const MIN_COMPARABILE = 3;

export function mediana(v: number[]): number | null {
  if (v.length < MIN_COMPARABILE) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

/** Prețuri plauzibile pe m² (aceleași limite ca la indicele de prețuri). */
export const pretMpPlauzibil = (pret: number, suprafata: number) => suprafata >= 10 && pret / suprafata >= 150 && pret / suprafata <= 15000;

/** Diferența procentuală, rotunjită; sub ±3% spunem „la nivelul mediei”. */
export function comparatie(pretMp: number, medie: number): { procent: number; text: string } {
  const procent = Math.round(((pretMp - medie) / medie) * 100);
  if (Math.abs(procent) < 3) return { procent, text: "la nivelul mediei" };
  return { procent, text: procent < 0 ? `cu ${-procent}% sub media` : `cu ${procent}% peste media` };
}
