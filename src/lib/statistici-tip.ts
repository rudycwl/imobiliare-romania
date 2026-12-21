import { TIPURI } from "./etichete";

/** Locuințele: o „chirie” de 15.000 € pe lună sau mai mult la ele e de fapt un preț de vânzare introdus greșit. */
export const LOCUINTE = new Set(["apartament", "casa", "casa-vacanta"]);
export const CHIRIE_MAX_LOCUINTA = 15_000;

/** Chiria e plauzibilă pentru tipul dat (exclude din medii vânzările trecute greșit la închiriere). */
export const chiriePlauzibila = (tip: string, pret: number) => !(LOCUINTE.has(tip) && pret >= CHIRIE_MAX_LOCUINTA);

/** Valoarea din mijloc: un preț foarte mare sau foarte mic nu strică rezultatul, cum se întâmplă la media simplă. */
export function mediana(v: number[]): number | null {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export type Rand = { tip: string; tranzactie: string; pret: number; suprafata: number | null };
export type LinieTip = { tip: string; eticheta: string; vanzare: number; pretMp: number | null; inchiriere: number; chirie: number | null; chirieMp: number | null };

/** De la câte anunțuri arătăm o valoare: din 1–2 anunțuri o „medie” ar induce în eroare. */
export const MIN_TABEL = 3;

/** Tabelul pe tipuri de proprietate: câte anunțuri și prețul tipic, la vânzare și la închiriere. */
export function tabelPeTip(randuri: Rand[]): LinieTip[] {
  return Object.entries(TIPURI)
    .map(([tip, eticheta]) => {
      const v = randuri.filter((r) => r.tip === tip && r.tranzactie === "vanzare");
      const c = randuri.filter((r) => r.tip === tip && r.tranzactie === "inchiriere" && chiriePlauzibila(tip, r.pret));
      const mp = (l: Rand[]) => l.filter((r) => r.suprafata && r.suprafata > 0).map((r) => r.pret / r.suprafata!);
      const val = (l: Rand[], x: number[]) => (l.length >= MIN_TABEL && x.length >= MIN_TABEL ? Math.round(mediana(x)!) : null);
      return {
        tip, eticheta,
        vanzare: v.length, pretMp: val(v, mp(v)),
        inchiriere: c.length, chirie: val(c, c.map((r) => r.pret)),
        chirieMp: (() => { const x = mp(c); return c.length >= MIN_TABEL && x.length >= MIN_TABEL ? Math.round(mediana(x)! * 10) / 10 : null; })(),
      };
    })
    .filter((l) => l.vanzare || l.inchiriere);
}
