import { slugify } from "./etichete";
import { getJudet } from "./geo";
import date from "./sate.generat.json";

// Satele și localitățile componente din SIRUTA, legate de comuna sau orașul lor (generate de scripts/genereaza-localitati.ts).
// Pe site nu au pagini proprii: un anunț din „Dezmir” stă la comuna Apahida, cu zona „Dezmir”.
// Doar pentru server (importuri): fișierul are ~0,5 MB.

const SATE = date as unknown as Record<string, Record<string, [string, string][]>>;

/**
 * Comuna/orașul de care ține satul `text` din județul `judet` (slug sau nume).
 * Întoarce null dacă nu există satul sau dacă în județ sunt mai multe sate cu același nume (nu ghicim).
 */
export function uatPentruSat(judet: string, text: string): { oras: string; numeOras: string; sat: string } | null {
  const j = getJudet(slugify(judet).replace(/^judetul-/, "")) ?? null;
  const sj = j?.slug ?? "";
  const s = slugify(text).replace(/^(satul|sat|comuna|com)-/, "");
  const lista = SATE[sj]?.[s];
  if (!j || !lista || lista.length !== 1) return null;
  const [oras, sat] = lista[0];
  const o = j.orase.find((x) => x.slug === oras);
  return o ? { oras: o.slug, numeOras: o.nume, sat } : null;
}

/**
 * Ultimele 1–3 cuvinte ale unui text care sunt un sat din județ (ex. „…-vanzare-jucu-de-sus” → Jucu de Sus).
 * Pentru linkurile și titlurile care scriu doar satul.
 */
export function satDinCoada(judet: string, text: string) {
  const cuv = slugify(text).split("-").filter(Boolean);
  for (let n = Math.min(3, cuv.length); n >= 1; n--) {
    const g = uatPentruSat(judet, cuv.slice(-n).join("-"));
    if (g) return { ...g, rest: cuv.slice(0, -n).join(" ") };
  }
  return null;
}
