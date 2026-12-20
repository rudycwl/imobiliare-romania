import type { Anunt, TipProprietate, TipUtilizator, Tranzactie } from "@/modules/types";

export const TIPURI: Record<TipProprietate, string> = {
  apartament: "Apartament",
  casa: "Casă / vilă",
  "casa-vacanta": "Casă de vacanță",
  teren: "Teren",
  "spatiu-comercial": "Spațiu comercial",
  birouri: "Spații birouri",
  "cladire-birouri": "Clădire birouri",
  hala: "Hală",
  depozit: "Depozit",
  "hotel-pensiune": "Hotel / pensiune",
};

export const TRANZACTII: Record<Tranzactie, string> = {
  vanzare: "Vânzare",
  inchiriere: "Închiriere",
};

export const TIPURI_UTILIZATOR: Record<TipUtilizator, string> = {
  "persoana-fizica": "Persoană fizică",
  firma: "Firmă",
  agentie: "Agenție imobiliară",
  dezvoltator: "Dezvoltator imobiliar",
};

export function esteTipUtilizator(v: unknown): v is TipUtilizator {
  return typeof v === "string" && v in TIPURI_UTILIZATOR;
}

export function formatPret(a: Pick<Anunt, "pret" | "tranzactie">) {
  const p = new Intl.NumberFormat("ro-RO").format(a.pret) + " €";
  return a.tranzactie === "inchiriere" ? `${p} / lună` : p;
}

/** Ex. „≈ 2.250.000 lei” (rotunjit la mie, la închiriere la zece lei); gol fără curs. */
export function formatLei(a: Pick<Anunt, "pret" | "tranzactie">, curs: number | null) {
  if (!curs) return "";
  const pas = a.tranzactie === "inchiriere" ? 10 : 1000;
  const lei = Math.round((a.pret * curs) / pas) * pas;
  const p = `≈ ${new Intl.NumberFormat("ro-RO").format(lei)} lei`;
  return a.tranzactie === "inchiriere" ? `${p} / lună` : p;
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** „1 anunț”, „2 anunțuri”, „20 de anunțuri”: în română „de” apare de la 20 în sus (101–119 fără „de”). */
export function textAnunturi(n: number, dupa = "") {
  const rest = n % 100;
  const cuvant = n === 1 ? "anunț" : n >= 20 && (rest === 0 || rest >= 20) ? "de anunțuri" : "anunțuri";
  return `${new Intl.NumberFormat("ro-RO").format(n)} ${cuvant}${dupa ? " " + dupa : ""}`;
}
