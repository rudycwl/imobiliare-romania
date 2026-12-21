import { TIPURI, TRANZACTII } from "./etichete";

// 21.12.2026 (Rudy: „creează o automatizare să ruleze automat anunțurile din site, fără să consume resurse”):
// textele postărilor automate pe Facebook și Instagram. Fără date de contact (vin din anunț, pe site).

export type AnuntPostare = {
  id: number; titlu: string; tranzactie: string; tip: string; pret: number; suprafata: number;
  camere: number | null; oras: string; zona: string | null; numeOras: string; proprietarId: string;
};

const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);
const eticheta = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

/** Textul postării. Pe Facebook linkul e clicabil (cu UTM); pe Instagram nu, deci numărul anunțului + „link în bio”. */
export function textPostare(a: AnuntPostare, retea: "facebook" | "instagram", site: string): string {
  const chirie = a.tranzactie === "inchiriere";
  const tip = TIPURI[a.tip as keyof typeof TIPURI] ?? a.tip;
  const loc = [a.zona, a.numeOras].filter(Boolean).join(", ");
  const detalii = [`${nr(a.suprafata)} m²`, a.camere ? `${a.camere} ${a.camere === 1 ? "cameră" : "camere"}` : null].filter(Boolean).join(" · ");
  const link = `${site}/anunt/${a.id}`;
  const rand = [
    `🏠 ${tip} ${chirie ? "de închiriat" : "de vânzare"} în ${loc}`,
    a.titlu.length > 140 ? a.titlu.slice(0, 137) + "…" : a.titlu,
    `💶 ${nr(a.pret)} €${chirie ? " / lună" : ""}`,
    `📐 ${detalii}`,
    retea === "facebook"
      ? `👉 Vezi pozele și detaliile: ${link}?utm_source=facebook&utm_medium=social&utm_campaign=anunturi-automate`
      : `👉 Anunțul #${a.id} pe cheiamea.ro (link în bio)`,
    "",
    ["#cheiamea", "#imobiliare", `#${eticheta(a.numeOras)}`, `#${eticheta(tip)}`, chirie ? "#chirie" : `#${eticheta(TRANZACTII.vanzare)}`].join(" "),
  ];
  return rand.join("\n");
}

/** Alege anunțul următor: cel mai nou nepostat pe ambele rețele, de la alt proprietar decât ultimele postări. */
export function alegeAnunt<T extends { id: number; proprietarId: string }>(candidati: T[], proprietariRecenti: string[]): T | null {
  return candidati.find((c) => !proprietariRecenti.includes(c.proprietarId)) ?? candidati[0] ?? null;
}

/** Caruselul de duminică: cel mult `max` anunțuri, câte unul de la fiecare proprietar pe rând (nu 10 de la aceeași agenție). */
export function alegeCarusel<T extends { proprietarId: string }>(candidati: T[], max = 10): T[] {
  const pe = new Map<string, T[]>();
  for (const c of candidati) pe.set(c.proprietarId, [...(pe.get(c.proprietarId) ?? []), c]);
  const cozi = [...pe.values()];
  const ales: T[] = [];
  for (let i = 0; ales.length < max && cozi.some((q) => q.length > i); i++) for (const q of cozi) if (q[i] && ales.length < max) ales.push(q[i]);
  return ales;
}

/** Textul caruselului: un rând pe anunț. Pe Facebook cu linkuri, pe Instagram cu numărul anunțului. */
export function textCarusel(lista: AnuntPostare[], retea: "facebook" | "instagram", site: string): string {
  const nrf = (n: number) => new Intl.NumberFormat("ro-RO").format(n);
  const rand = (a: AnuntPostare, i: number) => {
    const tip = TIPURI[a.tip as keyof typeof TIPURI] ?? a.tip;
    const pret = `${nrf(a.pret)} €${a.tranzactie === "inchiriere" ? "/lună" : ""}`;
    return `${i + 1}. ${tip}, ${a.numeOras} – ${pret}` + (retea === "facebook" ? ` 👉 ${site}/anunt/${a.id}` : ` (#${a.id})`);
  };
  return [
    "🗝️ Anunțurile noi ale săptămânii pe CheiaMea",
    "",
    ...lista.map(rand),
    "",
    retea === "facebook" ? `Toate anunțurile: ${site}/cautare?utm_source=facebook&utm_medium=social&utm_campaign=carusel-saptamanal` : "Toate anunțurile pe cheiamea.ro (link în bio)",
    "",
    "#cheiamea #imobiliare #anunturiimobiliare #apartamente #case",
  ].join("\n");
}
