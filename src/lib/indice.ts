import "server-only";
import { db } from "./db";
import { activ } from "./anunturi";
import { cartier, cheieZona } from "./cartiere";

/** Sub atâtea anunțuri nu afișăm o medie: ar fi prețul unui singur vânzător, nu al zonei. */
export const MIN_ANUNTURI = 3;

type Rand = { zona: string; tip: string; tranzactie: string; pret: number; suprafata: number; camere: number | null };

/** Prețuri cerute plauzibile; restul sunt greșeli de tastare (ex. preț în lei, suprafață 1 m²). */
const pretMpValid = (r: Rand) => r.suprafata >= 10 && r.pret / r.suprafata >= 150 && r.pret / r.suprafata <= 15000;
const chirieValida = (r: Rand) => r.pret >= 50 && r.pret <= 10000;

function mediana(v: number[]) {
  if (v.length < MIN_ANUNTURI) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2);
}

export { cheieZona };

function statistici(rows: Rand[]) {
  const apV = rows.filter((r) => r.tip === "apartament" && r.tranzactie === "vanzare" && pretMpValid(r));
  const apC = rows.filter((r) => r.tip === "apartament" && r.tranzactie === "inchiriere" && chirieValida(r));
  const caseV = rows.filter((r) => r.tip === "casa" && r.tranzactie === "vanzare" && pretMpValid(r));
  const mp = apV.map((r) => r.pret / r.suprafata);
  return {
    total: rows.length,
    apartamenteVanzare: apV.length,
    /** Mediana €/m² la apartamentele de vânzare. */
    pretMp: mediana(mp),
    pretMpMin: mp.length >= MIN_ANUNTURI ? Math.round(Math.min(...mp)) : null,
    pretMpMax: mp.length >= MIN_ANUNTURI ? Math.round(Math.max(...mp)) : null,
    apartamenteChirie: apC.length,
    chirie: mediana(apC.map((r) => r.pret)),
    caseVanzare: caseV.length,
    pretMpCase: mediana(caseV.map((r) => r.pret / r.suprafata)),
  };
}

export type StatisticiIndice = ReturnType<typeof statistici>;

const CAMERE = [1, 2, 3, 4] as const;

/** Indicele prețurilor dintr-un oraș: pe tot orașul, pe număr de camere și pe fiecare cartier. */
export async function indiceOras(judet: string, oras: string) {
  const rows: Rand[] = await db.anunt.findMany({
    where: { judet, oras, ...activ() },
    select: { zona: true, tip: true, tranzactie: true, pret: true, suprafata: true, camere: true },
  });

  const grupuri = new Map<string, { nume: string; slug: string; rows: Rand[] }>();
  for (const r of rows) {
    const c = cartier(r.zona, judet, oras);
    const g = grupuri.get(c.slug) ?? { nume: c.nume || "Fără zonă", slug: c.slug, rows: [] as Rand[] };
    g.rows.push(r);
    grupuri.set(c.slug, g);
  }
  const cartiere = [...grupuri.values()]
    .map((g) => ({ nume: g.nume, slug: g.slug, ...statistici(g.rows) }))
    .sort((a, b) => (b.pretMp ?? -1) - (a.pretMp ?? -1) || b.total - a.total);

  const peCamere = CAMERE.map((c) => {
    const ap = rows.filter((r) => r.tip === "apartament" && (c === 4 ? (r.camere ?? 0) >= 4 : r.camere === c));
    const v = ap.filter((r) => r.tranzactie === "vanzare" && pretMpValid(r));
    return {
      camere: c,
      pretVanzare: mediana(v.map((r) => r.pret)),
      vanzare: v.length,
      chirie: mediana(ap.filter((r) => r.tranzactie === "inchiriere" && chirieValida(r)).map((r) => r.pret)),
      inchiriere: ap.filter((r) => r.tranzactie === "inchiriere").length,
    };
  });

  return { oras: statistici(rows), peCamere, cartiere };
}

/** Orașele cu anunțuri, cu prețurile lor mediane, pentru pagina generală a indicelui. */
export async function indiceOrase() {
  const rows = await db.anunt.findMany({
    where: activ(),
    select: { judet: true, oras: true, zona: true, tip: true, tranzactie: true, pret: true, suprafata: true, camere: true },
  });
  const pe = new Map<string, typeof rows>();
  for (const r of rows) {
    const k = `${r.judet}/${r.oras}`;
    const l = pe.get(k);
    if (l) l.push(r);
    else pe.set(k, [r]);
  }
  return [...pe.entries()]
    .map(([k, rs]) => {
      const [judet, oras] = k.split("/");
      return { judet, oras, ...statistici(rs) };
    })
    .sort((a, b) => b.total - a.total);
}

/** Cheia cartierului dintr-un link vechi („iris-auchan” → „iris”), pentru redirecționare și sitemap. */
export const slugActual = (slug: string, judet: string, oras: string) => cartier(slug.replace(/-/g, " "), judet, oras).slug;

/** Un cartier din oraș: statisticile de acum și anunțurile lui. null dacă nu are anunțuri active. */
export async function indiceCartier(judet: string, oras: string, slug: string) {
  const rows = (
    await db.anunt.findMany({
      where: { judet, oras, ...activ() },
      select: { id: true, titlu: true, zona: true, tip: true, tranzactie: true, pret: true, suprafata: true, camere: true, ordine: true },
    })
  ).filter((r) => cartier(r.zona, judet, oras).slug === slug);
  if (!rows.length) return null;
  const peCamere = CAMERE.map((c) => {
    const v = rows.filter((r) => r.tip === "apartament" && r.tranzactie === "vanzare" && pretMpValid(r) && (c === 4 ? (r.camere ?? 0) >= 4 : r.camere === c));
    return { camere: c, pretVanzare: mediana(v.map((r) => r.pret)), vanzare: v.length };
  });
  return {
    nume: cartier(rows[0].zona, judet, oras).nume,
    ...statistici(rows),
    peCamere,
    recente: [...rows].sort((a, b) => b.ordine.getTime() - a.ordine.getTime()).slice(0, 12),
  };
}

/** Evoluția pe ultimele 12 luni (oraș: zona = ""), cele mai vechi primele. */
export function evolutieIndice(judet: string, oras: string, zona = "") {
  return db.indiceLunar
    .findMany({ where: { judet, oras, zona }, orderBy: { luna: "desc" }, take: 12 })
    .then((l) => l.reverse());
}

/** Fotografia lunii curente pentru toate orașele și cartierele cu anunțuri (o pornește timerul de pe server). */
export async function salveazaIndiceLunar(acum = new Date()) {
  const luna = acum.toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" }).slice(0, 7);
  const rows = await db.anunt.findMany({
    where: activ(),
    select: { judet: true, oras: true, zona: true, tip: true, tranzactie: true, pret: true, suprafata: true, camere: true },
  });
  const grupuri = new Map<string, { judet: string; oras: string; zona: string; nume: string; rows: Rand[] }>();
  const adauga = (k: string, g: Omit<{ judet: string; oras: string; zona: string; nume: string }, never>, r: Rand) => {
    const x = grupuri.get(k) ?? { ...g, rows: [] as Rand[] };
    x.rows.push(r);
    grupuri.set(k, x);
  };
  for (const r of rows) {
    adauga(`${r.judet}|${r.oras}|`, { judet: r.judet, oras: r.oras, zona: "", nume: "" }, r);
    const c = cartier(r.zona, r.judet, r.oras);
    if (c.slug) adauga(`${r.judet}|${r.oras}|${c.slug}`, { judet: r.judet, oras: r.oras, zona: c.slug, nume: c.nume.slice(0, 80) }, r);
  }
  let scrise = 0;
  for (const g of grupuri.values()) {
    const s = statistici(g.rows);
    const date = { nume: g.nume, pretMp: s.pretMp, chirie: s.chirie, pretMpCase: s.pretMpCase, anunturi: s.total };
    await db.indiceLunar.upsert({
      where: { luna_judet_oras_zona: { luna, judet: g.judet, oras: g.oras, zona: g.zona } },
      create: { luna, judet: g.judet, oras: g.oras, zona: g.zona, ...date },
      update: date,
    });
    scrise++;
  }
  return { luna, scrise };
}
