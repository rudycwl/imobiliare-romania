import "server-only";
import { chiriePlauzibila, tabelPeTip } from "./statistici-tip";
import type { Prisma } from "@prisma/client";
import type { Anunt, TipProprietate, Tranzactie } from "@/modules/types";
import { db } from "./db";
import { numeZona } from "./cartiere";
import { faraRanduriContact, siteAgentie } from "./descriere-contact";
import { pozaAgentului } from "./poza-agent";
import { TIPURI, TRANZACTII } from "./etichete";
import { laUtilizator } from "./utilizatori";
import { ZILE_VALABILITATE } from "./tarife";
import { limitaPentru } from "./abonamente";
import { ruleazaReactualizari } from "./promovari";
import { getOras } from "./geo";
import { cheieProprietate, suprafataApropiata } from "./duplicate";
import { punctPublic } from "./locatie";
import type { CampuriCaracteristici } from "./caracteristici";

export type Filtre = {
  q?: string;
  judet?: string;
  oras?: string;
  tip?: string;
  tranzactie?: string;
  pretMin?: string;
  pretMax?: string;
  camere?: string;
  /** Suprafața utilă, în m². */
  supMin?: string;
  supMax?: string;
  /** "1" = doar anunțurile cu poze. */
  poze?: string;
  /** Tipul de vânzător: persoana-fizica | firma | agentie */
  oferit?: string;
  /** Id-ul proprietarului (ex. pagina unei agenții). */
  proprietar?: string;
  sort?: string;
  /** Include și anunțurile expirate (doar în contul proprietarului). */
  toate?: boolean;
};

/** Condiția pentru anunțurile publice: neexpirate și trecute de moderare. */
export const activ = (): Prisma.AnuntWhereInput => ({ expiraLa: { gt: new Date() }, moderare: "ok" });

const LIMITA = 60;

const cuProprietar = { proprietar: true } satisfies Prisma.AnuntInclude;
type AnuntDb = Prisma.AnuntGetPayload<{ include: typeof cuProprietar }>;

function laAnunt(a: AnuntDb, acum = new Date()) {
  // Strada și numărul ies din server doar cu bifa „Arată pe site locația exactă”; punctul e cel public (src/lib/locatie.ts).
  // Telefonul agentului nu pleacă în pagină: îl dă doar /api/anunt/[id]/telefon, la clic.
  const { strada, numar, agentNume, agentTelefon: _t, ...rest } = a;
  const p = punctPublic(a);
  const loc = {
    lat: p?.lat ?? null,
    lng: p?.lng ?? null,
    locatieAproximativa: p?.aproximativ ?? true,
    strada: a.locatieExacta ? strada : null,
    numar: a.locatieExacta ? numar : null,
  };
  return {
    ...rest,
    ...loc,
    agent: a.proprietar.agentPeAnunt ? agentNume : null,
    /** Codul ofertei de pe site-ul sau din programul agenției. Regulă (Rudy, 20.12.2026): apare la toate agențiile care îl au. */
    codOferta: a.proprietar.tip === "agentie" ? a.externId : null,
    evidentiat: !!a.evidentiatPanaLa && a.evidentiatPanaLa > acum,
    /** Afișat în zona „Promovate” (Top în oraș sau prima pagină a județului). */
    promovat: false as boolean,
    tip: a.tip as TipProprietate,
    tranzactie: a.tranzactie as Tranzactie,
    proprietar: laUtilizator(a.proprietar),
  } satisfies Anunt & { proprietar: unknown; evidentiat: boolean; promovat: boolean; agent: string | null; codOferta: string | null };
}

export type AnuntCuProprietar = ReturnType<typeof laAnunt>;

function unde(f: Filtre): Prisma.AnuntWhereInput {
  const q = f.q?.trim();
  const pretMin = Number(f.pretMin) || undefined;
  const pretMax = Number(f.pretMax) || undefined;
  const camere = Number(f.camere) || undefined;
  const supMin = Number(f.supMin) || undefined;
  const supMax = Number(f.supMax) || undefined;
  return {
    ...(f.toate ? {} : activ()),
    judet: f.judet || undefined,
    // Orașul contează doar dacă e din județul ales (pe /cautare și /harta județul se poate schimba).
    oras: f.oras && f.judet && getOras(f.judet, f.oras) ? f.oras : undefined,
    tip: f.tip && f.tip in TIPURI ? f.tip : undefined,
    tranzactie: f.tranzactie && f.tranzactie in TRANZACTII ? f.tranzactie : undefined,
    pret: pretMin || pretMax ? { gte: pretMin, lte: pretMax } : undefined,
    camere: camere ? { gte: camere } : undefined,
    suprafata: supMin || supMax ? { gte: supMin, lte: supMax } : undefined,
    poze: f.poze === "1" ? { some: {} } : undefined,
    proprietarId: f.proprietar || undefined,
    proprietar: f.oferit ? { tip: f.oferit } : undefined,
    // „Mănăștur” găsește și anunțurile scrise „Manastur”.
    OR: q
      ? [...new Set([q, q.normalize("NFD").replace(/[\u0300-\u036f]/g, "")])].flatMap((t) => [
          { titlu: { contains: t, mode: "insensitive" as const } },
          { descriere: { contains: t, mode: "insensitive" as const } },
          { zona: { contains: t, mode: "insensitive" as const } },
        ])
      : undefined,
  };
}

/** Întoarce primele anunțuri care corespund filtrelor și numărul lor total. Promovatele (Top în oraș,
 * prima pagină a județului) vin primele, doar la ordonarea implicită. */
/** `pagina` (de la 1): pentru listele fără anunțuri promovate sus, ca profilul agenției. */
export async function cautaAnunturi(f: Filtre, limita = LIMITA, pagina = 1) {
  await ruleazaReactualizari();
  const where = unde(f);
  const ordini: Record<string, Prisma.AnuntOrderByWithRelationInput[]> = {
    "pret-asc": [{ pret: "asc" }, { id: "desc" }],
    "pret-desc": [{ pret: "desc" }, { id: "desc" }],
    "suprafata-desc": [{ suprafata: "desc" }, { id: "desc" }],
  };
  const implicit = !(f.sort && f.sort in ordini);
  const orderBy = implicit ? [{ ordine: "desc" as const }, { id: "desc" as const }] : ordini[f.sort!];
  const acum = new Date();
  const promo: Prisma.AnuntWhereInput | null =
    !implicit || f.toate ? null : f.oras ? { topPanaLa: { gt: acum } } : f.judet ? { primaPaginaPanaLa: { gt: acum } } : null;
  const promovate = promo ? await db.anunt.findMany({ where: { AND: [where, promo] }, orderBy, take: 6, include: cuProprietar }) : [];
  const [lista, total] = await Promise.all([
    db.anunt.findMany({
      where: promovate.length ? { AND: [where, { id: { notIn: promovate.map((a) => a.id) } }] } : where,
      orderBy,
      take: limita - promovate.length,
      skip: promovate.length ? 0 : (Math.max(1, pagina) - 1) * limita,
      include: cuProprietar,
    }),
    db.anunt.count({ where }),
  ]);
  return {
    anunturi: [...promovate.map((a) => ({ ...laAnunt(a, acum), promovat: true })), ...lista.map((a) => laAnunt(a, acum))],
    total,
  };
}

export async function getAnunt(id: string) {
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) return null;
  const a = await db.anunt.findUnique({ where: { id: n }, include: cuProprietar });
  if (!a) return null;
  const u = a.proprietar;
  // Regulă (Rudy, 20.12.2026): contactul care e deja în dreapta, lângă butonul de telefon, nu se mai repetă în descriere.
  const cuAgent = u.agentPeAnunt && !!a.agentNume;
  return {
    ...laAnunt(a),
    descriereAfisata: faraRanduriContact(a.descriere, cuAgent ? undefined : [u.telefon]),
    pozaAgent: cuAgent ? await pozaAgentului(u.id, a.agentNume!) : null,
    siteAgentie: u.tip === "agentie" ? siteAgentie(a.sursaLink) ?? siteAgentie(u.site) : null,
  };
}

/** Numărul de anunțuri pe județ sau, dacă e dat județul, pe orașele lui. */
export async function numarAnunturi(judet?: string): Promise<Record<string, number>> {
  const r = judet
    ? await db.anunt.groupBy({ by: ["oras"], where: { judet, ...activ() }, _count: true })
    : await db.anunt.groupBy({ by: ["judet"], where: activ(), _count: true });
  return Object.fromEntries(r.map((x) => ["oras" in x ? x.oras : x.judet, x._count]));
}

/** Numărul de anunțuri publice pe tipul proprietății (pentru categoriile de pe pagina de start). */
export async function numarPeTip(): Promise<Record<string, number>> {
  const r = await db.anunt.groupBy({ by: ["tip"], where: activ(), _count: true });
  return Object.fromEntries(r.map((x) => [x.tip, x._count]));
}

/** Numărul de anunțuri publice pe tranzacție și tip, ex. { vanzare: { apartament: 120 }, inchiriere: {...} } (secțiunea de categorii de pe prima pagină). */
export async function numarPeTranzactieTip(): Promise<Record<string, Record<string, number>>> {
  const r = await db.anunt.groupBy({ by: ["tranzactie", "tip"], where: activ(), _count: true });
  const o: Record<string, Record<string, number>> = {};
  for (const x of r) (o[x.tranzactie] ??= {})[x.tip] = x._count;
  return o;
}

/** Câte anunțuri publice se potrivesc filtrelor; cu `dupa`, doar cele publicate de atunci încoace. */
export function numarPotriviri(f: Filtre, dupa?: Date) {
  return db.anunt.count({ where: { AND: [unde(f), dupa ? { publicatLa: { gt: dupa } } : {}] } });
}

/** Anunțurile publicate după `dupa` care se potrivesc filtrelor, cele mai noi primele (pentru alertele pe email). */
export function anunturiNoi(f: Filtre, dupa: Date, limita = 10) {
  return db.anunt.findMany({
    where: { AND: [unde(f), { publicatLa: { gt: dupa } }] },
    orderBy: { publicatLa: "desc" },
    take: limita,
    select: { id: true, titlu: true, pret: true, tranzactie: true, oras: true, judet: true, zona: true },
  });
}

/** Anunțurile mai vechi decât `dupa` care se potrivesc filtrelor și s-au ieftinit de atunci (pentru alertele pe email). */
export async function anunturiIeftinite(f: Filtre, dupa: Date, limita = 10) {
  const lista = await db.anunt.findMany({
    where: { AND: [unde(f), { publicatLa: { lte: dupa } }, { istoricPret: { some: { la: { gt: dupa } } } }] },
    orderBy: { ordine: "desc" },
    take: 50,
    select: {
      id: true, titlu: true, pret: true, tranzactie: true, oras: true, judet: true, zona: true,
      istoricPret: { where: { la: { lte: dupa } }, orderBy: { la: "desc" }, take: 1, select: { pret: true } },
    },
  });
  return lista
    .map(({ istoricPret, ...a }) => ({ ...a, pretVechi: istoricPret[0]?.pret ?? null }))
    // Scăderile sub 1% (rotunjiri) nu merită un email.
    .filter((a): a is typeof a & { pretVechi: number } => a.pretVechi !== null && a.pret <= a.pretVechi * 0.99)
    .slice(0, limita);
}

/** Anunțurile favorite ale unui utilizator, cele mai recent salvate primele (inclusiv cele expirate). */
export async function anunturiFavorite(utilizatorId: string) {
  const f = await db.favorit.findMany({
    where: { utilizatorId },
    orderBy: { creatLa: "desc" },
    include: { anunt: { include: cuProprietar } },
  });
  const acum = new Date();
  return f.map((x) => laAnunt(x.anunt, acum));
}

export type AnuntNou = Omit<Anunt, "id" | "publicatLa" | "expiraLa" | "imagine" | "proprietarId"> &
  Partial<CampuriCaracteristici> & { strada?: string | null; numar?: string | null; locatieExacta?: boolean };

const peste = (zile: number) => new Date(Date.now() + zile * 864e5);

/** Locul pe hartă; fără punctul proprietarului rămâne gol și îl completează geocodarea (src/lib/geocodare.ts). */
export type PunctAnunt = { lat: number | null; lng: number | null; punctProprietar: boolean };

export async function creeazaAnunt(proprietarId: string, a: AnuntNou, punct: PunctAnunt) {
  // 21.12.2026: „Investiție cu chiriaș existent… 129.000 €” intra ca închiriere din cauza cuvântului „chiriaș”;
  // la locuințe, o chirie de la 15.000 € pe lună în sus e de fapt un preț de vânzare.
  const tranzactie = a.tranzactie === "inchiriere" && !chiriePlauzibila(a.tip, a.pret) ? "vanzare" : a.tranzactie;
  return db.anunt.create({
    data: {
      ...a,
      tranzactie,
      ...punct,
      proprietarId,
      imagine: "#64748b",
      expiraLa: peste(ZILE_VALABILITATE),
      cheieProprietate: cheieProprietate(a),
      istoricPret: { create: { pret: a.pret } },
    },
  });
}

/** Notează noul preț în istoric, doar dacă diferă de ultimul notat. */
export async function notaPret(anuntId: number, pret: number) {
  const ultim = await db.istoricPret.findFirst({ where: { anuntId }, orderBy: { la: "desc" }, select: { pret: true } });
  if (ultim?.pret !== pret) await db.istoricPret.create({ data: { anuntId, pret } });
}

/** Modifică un anunț propriu; întoarce false dacă anunțul nu e al lui. */
export async function editeaza(id: number, proprietarId: string, a: AnuntNou, punct: PunctAnunt) {
  const r = await db.anunt.updateMany({ where: { id, proprietarId }, data: { ...a, ...punct, cheieProprietate: cheieProprietate(a) } });
  if (r.count > 0) await notaPret(id, a.pret);
  return r.count > 0;
}

/** Aceeași proprietate publicată de alți vânzători (altă agenție): același oraș, cartier, tip, camere și suprafață ±3%. */
export async function aceeasiProprietate(a: { id: number; proprietarId: string; cheieProprietate: string | null; suprafata: number }) {
  if (!a.cheieProprietate) return [];
  const lista = await db.anunt.findMany({
    where: { cheieProprietate: a.cheieProprietate, proprietarId: { not: a.proprietarId }, id: { not: a.id }, ...activ() },
    select: { id: true, pret: true, suprafata: true, tranzactie: true, proprietar: { select: { nume: true, tip: true } } },
    orderBy: { pret: "asc" },
    take: 20,
  });
  return lista.filter((x) => suprafataApropiata(x.suprafata, a.suprafata)).slice(0, 5);
}

/** Istoricul de preț al unui anunț, cel mai vechi primul. */
export function istoricPret(anuntId: number) {
  return db.istoricPret.findMany({ where: { anuntId }, orderBy: { la: "asc" }, select: { pret: true, la: true }, take: 50 });
}

/** Câte anunțuri active poate avea un cont; null = fără limită (abonamentul Nelimitat). */
export async function limitaAnunturi(utilizatorId: string) {
  return limitaPentru(await db.utilizator.findUniqueOrThrow({ where: { id: utilizatorId } }));
}

export function anunturiActive(proprietarId: string) {
  // Și cele aflate în verificare ocupă un loc, altfel limita s-ar putea ocoli.
  return db.anunt.count({ where: { proprietarId, expiraLa: { gt: new Date() } } });
}

/** Mai poate publica (sau reactiva) un anunț fără să treacă de limită? */
export async function poatePublica(u: { id: string }) {
  const limita = await limitaAnunturi(u.id);
  return limita === null || (await anunturiActive(u.id)) < limita;
}

/** Prelungește cu 60 de zile de azi; întoarce false dacă anunțul nu e al lui. */
export async function prelungesteAnunt(id: number, proprietarId: string) {
  const r = await db.anunt.updateMany({ where: { id, proprietarId, moderare: { not: "respins" } }, data: { expiraLa: peste(ZILE_VALABILITATE) } });
  return r.count > 0;
}

/** Retrage anunțul de pe site (îl marchează expirat acum). */
export async function retrageAnunt(id: number, proprietarId: string) {
  const r = await db.anunt.updateMany({ where: { id, proprietarId }, data: { expiraLa: new Date() } });
  return r.count > 0;
}

const MIN_MEDIE = 5;

/** Statistici pentru paginile de oraș/județ: număr de anunțuri, prețuri tipice la apartamente și tabelul pe tipuri. */
export async function statisticiZona(judet: string, oras?: string) {
  const zona = { judet, oras: oras || undefined, ...activ() };
  const randuri = await db.anunt.findMany({ where: zona, select: { tip: true, tranzactie: true, pret: true, suprafata: true } });
  const peTip = tabelPeTip(randuri);
  const ap = peTip.find((l) => l.tip === "apartament");
  // 21.12.2026 (Rudy): media simplă a chiriilor ieșea enormă (vânzări „cu chiriaș” trecute la închiriere, 129.000 €/lună);
  // acum: valoarea din mijloc (mediana), fără chiriile imposibile la locuințe, și doar de la MIN_MEDIE anunțuri.
  const nAp = (t: string) => randuri.filter((r) => r.tip === "apartament" && r.tranzactie === t && (t === "vanzare" || chiriePlauzibila(r.tip, r.pret))).length;
  return {
    vanzare: randuri.filter((r) => r.tranzactie === "vanzare").length,
    inchiriere: randuri.filter((r) => r.tranzactie === "inchiriere").length,
    pretMp: ap && nAp("vanzare") >= MIN_MEDIE ? ap.pretMp : null,
    chirieMedie: ap && nAp("inchiriere") >= MIN_MEDIE ? ap.chirie : null,
    peTip,
  };
}

const campuriHarta = {
  id: true, titlu: true, pret: true, tranzactie: true, tip: true, suprafata: true, camere: true,
  zona: true, judet: true, oras: true, lat: true, lng: true, imagine: true, punctProprietar: true, locatieExacta: true,
} satisfies Prisma.AnuntSelect;

/** Anunțurile care se potrivesc filtrelor și au loc pe hartă (doar câmpurile pentru hartă), plus totalul. */
export async function puncteHarta(f: Filtre, limita = 3000) {
  await ruleazaReactualizari();
  const where = unde(f);
  const [puncte, total] = await Promise.all([
    db.anunt.findMany({ where: { AND: [where, { lat: { not: null }, lng: { not: null } }] }, orderBy: [{ ordine: "desc" }, { id: "desc" }], take: limita, select: campuriHarta }),
    db.anunt.count({ where }),
  ]);
  // Fără bifa „locația exactă”, pe hartă apare punctul aproximativ (vezi src/lib/locatie.ts).
  return {
    puncte: puncte.map(({ punctProprietar: _p, locatieExacta: _e, ...p }) => {
      const pp = punctPublic({ ...p, punctProprietar: _p, locatieExacta: _e })!;
      return { ...p, zona: numeZona(p.zona, p.judet, p.oras), lat: pp.lat, lng: pp.lng };
    }),
    total,
  };
}

export type PunctHarta = Awaited<ReturnType<typeof puncteHarta>>["puncte"][number];
