// Generează lista completă a localităților din registrul SIRUTA (INS), prin pachetele npm
//   @nspot/geo-pack-romania-uat (3.181 UAT: municipii, orașe, comune; CC-BY-4.0)
//   @nspot/geo-pack-romania-localities (12.959 sate + 790 localități componente; ODbL-1.0)
// Rudy 09.12.2026: „toate localitatile din fiecare judet, comuna din tara … ca sa nu mai fie probleme”.
//
// Rulare (pachetele despachetate cu `npm pack` + `tar`):
//   npx tsx scripts/genereaza-localitati.ts <cale/uat/pack.json> <cale/localitati/pack.json>
// Scrie src/modules/judete/localitati.generat.ts (UAT-urile care nu sunt deja în fișierele județelor)
// și src/lib/sate.generat.json (satul → comuna/orașul de care ține, pe județe). Bucureștiul rămâne cu sectoarele lui.
import { readFileSync, writeFileSync } from "fs";
import { JUDETE_ALESE as JUDETE } from "@/modules/judete";
import { slugify } from "@/lib/etichete";

type Prop = { name: string; slug: string; tags: string[]; parent: string };
const [caleUat, caleLoc] = process.argv.slice(2);
const uat: Prop[] = JSON.parse(readFileSync(caleUat, "utf8")).regions.features.map((f: { properties: Prop }) => f.properties);
const loc: Prop[] = JSON.parse(readFileSync(caleLoc, "utf8")).localities.features.map((f: { properties: Prop }) => f.properties);

const curat = (n: string) => n.replace(/^(Municipiul|Orașul|Oraș)\s+/i, "").trim();
const tipUat = (t: string[]) => (t.includes("municipiu") ? "municipiu" : t.includes("oras") ? "oras" : t.includes("sector") ? "sector" : "comuna");

const judetDupaSlug = new Map(JUDETE.map((j) => [j.slug, j]));
// Slugul nostru al fiecărui UAT din pachet (păstrăm slugurile existente: linkurile și anunțurile vechi rămân valabile).
const slugUat = new Map<string, { judet: string; slug: string; nume: string }>();
const extra: Record<string, { slug: string; nume: string; tip: string }[]> = {};
const nepotrivite: string[] = [];
/** Felul (municipiu/oraș/comună) al localităților alese de mână. */
const tipAlese: Record<string, Record<string, string>> = {};

for (const p of uat) {
  const j = judetDupaSlug.get(p.parent);
  if (!j || j.slug === "bucuresti") continue;
  const nume = curat(p.name);
  const s = slugify(nume);
  // Același UAT, scris altfel în lista noastră (Roșiorii de Vede = „Roșiori de Vede” în SIRUTA).
  const alias: Record<string, string> = { "rosiori-de-vede": "rosiorii-de-vede" };
  const existent = j.orase.find((o) => o.slug === s || slugify(o.nume) === s || o.slug === alias[s]);
  if (existent) {
    slugUat.set(p.slug, { judet: j.slug, slug: existent.slug, nume: existent.nume });
    (tipAlese[j.slug] ??= {})[existent.slug] = tipUat(p.tags);
    continue;
  }
  const lista = (extra[j.slug] ??= []);
  // Două UAT-uri cu același nume în același județ (rar): al doilea primește codul județului în slug.
  const slug = lista.some((o) => o.slug === s) ? `${s}-${j.cod.toLowerCase()}` : s;
  lista.push({ slug, nume, tip: tipUat(p.tags) });
  slugUat.set(p.slug, { judet: j.slug, slug, nume });
}
for (const j of JUDETE) {
  if (j.slug === "bucuresti") continue;
  for (const o of j.orase) if (![...slugUat.values()].some((u) => u.judet === j.slug && u.slug === o.slug)) nepotrivite.push(`${j.slug}/${o.slug}`);
}
const ro = new Intl.Collator("ro");
// Ordinea: municipiile, orașele, apoi comunele, fiecare grup alfabetic.
const ordine = { municipiu: 0, oras: 1, comuna: 2, sector: 3 } as Record<string, number>;
for (const l of Object.values(extra)) l.sort((a, b) => ordine[a.tip] - ordine[b.tip] || ro.compare(a.nume, b.nume));

// Satele și localitățile componente: județ → slugul satului → [slugul UAT-ului, numele satului] (pot fi mai multe cu același nume).
const sate: Record<string, Record<string, [string, string][]>> = {};
for (const p of loc) {
  const u = slugUat.get(p.parent);
  if (!u) continue;
  const s = slugify(p.name);
  const lista = ((sate[u.judet] ??= {})[s] ??= []);
  if (!lista.some(([x]) => x === u.slug)) lista.push([u.slug, p.name]);
}

const antet = `// GENERAT de scripts/genereaza-localitati.ts – nu edita de mână.
// Sursa: INS SIRUTA, prin @nspot/geo-pack-romania-uat (CC-BY-4.0). Localitățile alese de mână (cu pagini și poze) stau în fișierele județelor.
import type { Oras } from "../types";

`;
writeFileSync(
  "src/modules/judete/localitati.generat.ts",
  antet +
    `export const TIP_ALESE: Record<string, Record<string, Oras["tip"]>> = ${JSON.stringify(tipAlese)};\n\n` +
    `export const LOCALITATI_GENERATE: Record<string, Oras[]> = ${JSON.stringify(extra, null, 0).replace(/\},\{/g, "},\n  {").replace(/\],"/g, "],\n\"")};\n`,
);
writeFileSync("src/lib/sate.generat.json", JSON.stringify(sate));
const nrExtra = Object.values(extra).reduce((n, l) => n + l.length, 0);
const nrSate = Object.values(sate).reduce((n, o) => n + Object.keys(o).length, 0);
console.log(JSON.stringify({ uatInPachet: uat.length, uatNoi: nrExtra, sate: nrSate, nepotrivite }));
