import "server-only";
import { db } from "./db";
import { activ } from "./anunturi";
import { adresaSite } from "./email";
import { getOras } from "./geo";
import { inregistreazaPostare } from "./postari-sociale";
import { alegeAnunt, alegeCarusel, textCarusel, textPostare, type AnuntPostare } from "./postare-text";

// 21.12.2026 (Rudy): anunțurile din site se postează singure pe pagina de Facebook CheiaMea și pe Instagram @cheiamea.ro,
// direct de pe server (timerul cheiamea-postari, de 2 ori pe zi), fără sarcini Claude. Fiecare postare se înregistrează,
// deci proprietarul primește automat e-mail cu linkul („fiecare client are dreptul să știe, să vadă”, 17.11.2026).
// Setări în pagina de configurare: META_TOKEN (obligatoriu), META_PAGINA_ID (implicit pagina CheiaMea).

const GRAPH = "https://graph.facebook.com/v21.0";
const PAGINA_IMPLICITA = "122112321081532828";

async function graph(cale: string, metoda: "GET" | "POST", param: Record<string, string>) {
  const token = process.env.META_TOKEN?.trim();
  const p = new URLSearchParams({ ...param, access_token: token ?? "" });
  const r = await fetch(metoda === "GET" ? `${GRAPH}/${cale}?${p}` : `${GRAPH}/${cale}`, {
    method: metoda,
    ...(metoda === "POST" ? { body: p } : {}),
    signal: AbortSignal.timeout(60000),
  });
  const j = (await r.json().catch(() => ({}))) as any;
  if (!r.ok || j.error) throw new Error(`Meta ${cale}: ${j.error?.message ?? r.status}`);
  return j;
}

const asteapta = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Anunțurile care pot fi postate: active, cu poză, nepostate încă pe Facebook (cele mai noi întâi). */
async function candidati(): Promise<AnuntPostare[]> {
  const rows = await db.anunt.findMany({
    where: { ...activ(), poze: { some: {} }, postariSociale: { none: { retea: "facebook" } } },
    orderBy: [{ publicatLa: "desc" }, { id: "desc" }],
    take: 40,
    select: { id: true, titlu: true, tranzactie: true, tip: true, pret: true, suprafata: true, camere: true, judet: true, oras: true, zona: true, proprietarId: true },
  });
  return rows.map((r) => ({ ...r, numeOras: getOras(r.judet, r.oras)?.nume ?? r.oras }));
}

export type RezultatAutomat = { anuntId?: number; facebook?: string; instagram?: string; erori: string[]; simulare?: { facebook: string; instagram: string; imagine: string } };

/** Postează un anunț pe Facebook și Instagram (cu `simulare`, doar arată ce ar posta). */
export async function posteazaUrmatorul({ simulare = false } = {}): Promise<RezultatAutomat> {
  const recente = await db.postareSociala.findMany({ orderBy: { creatLa: "desc" }, take: 6, select: { anunt: { select: { proprietarId: true } } } });
  const a = alegeAnunt(await candidati(), recente.map((r) => r.anunt.proprietarId));
  if (!a) return { erori: ["niciun anunț nou cu poze de postat"] };
  const site = adresaSite();
  const imagine = `${site}/api/postari-sociale/imagine/${a.id}`;
  const fb = textPostare(a, "facebook", site);
  const ig = textPostare(a, "instagram", site);
  if (simulare) return { anuntId: a.id, erori: [], simulare: { facebook: fb, instagram: ig, imagine } };
  if (!process.env.META_TOKEN?.trim()) return { anuntId: a.id, erori: ["META_TOKEN nu e setat în pagina de configurare"] };

  const pagina = process.env.META_PAGINA_ID?.trim() || PAGINA_IMPLICITA;
  const rez: RezultatAutomat = { anuntId: a.id, erori: [] };
  try {
    const p = await graph(`${pagina}/photos`, "POST", { url: imagine, caption: fb });
    const idPostare = String(p.post_id ?? `${pagina}_${p.id}`).split("_").pop();
    rez.facebook = `https://www.facebook.com/${pagina}/posts/${idPostare}`;
    await inregistreazaPostare({ anuntId: a.id, retea: "facebook", url: rez.facebook });
  } catch (e: any) {
    rez.erori.push(String(e.message ?? e));
  }
  try {
    const { instagram_business_account: cont } = await graph(pagina, "GET", { fields: "instagram_business_account" });
    if (!cont?.id) throw new Error("pagina nu are cont Instagram de firmă legat");
    const c = await graph(`${cont.id}/media`, "POST", { image_url: imagine, caption: ig });
    for (let i = 0; i < 10; i++) {
      const s = await graph(c.id, "GET", { fields: "status_code" });
      if (s.status_code === "FINISHED") break;
      if (s.status_code === "ERROR") throw new Error("Instagram a respins imaginea");
      await asteapta(3000);
    }
    const m = await graph(`${cont.id}/media_publish`, "POST", { creation_id: c.id });
    const { permalink } = await graph(m.id, "GET", { fields: "permalink" });
    rez.instagram = permalink;
    if (permalink) await inregistreazaPostare({ anuntId: a.id, retea: "instagram", url: permalink });
  } catch (e: any) {
    rez.erori.push(String(e.message ?? e));
  }
  return rez;
}

// 21.12.2026 (Rudy: „la sfârșit de săptămână trebuie făcut un soi de carusel cu anunțurile din săptămâna ce a trecut”):
// duminică la 12:00, un carusel cu cel mult 10 anunțuri publicate în ultimele 7 zile (proprietari diferiți), pe FB și IG.
export async function posteazaCarusel({ simulare = false } = {}): Promise<RezultatAutomat & { anunturi?: number[] }> {
  const rows = await db.anunt.findMany({
    where: { ...activ(), poze: { some: {} }, publicatLa: { gte: new Date(Date.now() - 7 * 864e5) } },
    orderBy: [{ publicatLa: "desc" }, { id: "desc" }],
    take: 300,
    select: { id: true, titlu: true, tranzactie: true, tip: true, pret: true, suprafata: true, camere: true, judet: true, oras: true, zona: true, proprietarId: true },
  });
  const lista = alegeCarusel(rows.map((r) => ({ ...r, numeOras: getOras(r.judet, r.oras)?.nume ?? r.oras })), 10);
  if (lista.length < 2) return { erori: ["prea puține anunțuri noi săptămâna asta pentru carusel"] };
  const site = adresaSite();
  const img = (id: number) => `${site}/api/postari-sociale/imagine/${id}`;
  const fb = textCarusel(lista, "facebook", site);
  const ig = textCarusel(lista, "instagram", site);
  const ids = lista.map((a) => a.id);
  if (simulare) return { anunturi: ids, erori: [], simulare: { facebook: fb, instagram: ig, imagine: img(ids[0]) } };
  if (!process.env.META_TOKEN?.trim()) return { anunturi: ids, erori: ["META_TOKEN nu e setat în pagina de configurare"] };
  const pagina = process.env.META_PAGINA_ID?.trim() || PAGINA_IMPLICITA;
  const rez: RezultatAutomat & { anunturi?: number[] } = { anunturi: ids, erori: [] };
  try {
    const foto: string[] = [];
    for (const id of ids) foto.push((await graph(`${pagina}/photos`, "POST", { url: img(id), published: "false" })).id);
    const param: Record<string, string> = { message: fb };
    foto.forEach((f, i) => (param[`attached_media[${i}]`] = JSON.stringify({ media_fbid: f })));
    const p = await graph(`${pagina}/feed`, "POST", param);
    rez.facebook = `https://www.facebook.com/${pagina}/posts/${String(p.id).split("_").pop()}`;
    for (const id of ids) await inregistreazaPostare({ anuntId: id, retea: "facebook", url: rez.facebook });
  } catch (e: any) {
    rez.erori.push(String(e.message ?? e));
  }
  try {
    const { instagram_business_account: cont } = await graph(pagina, "GET", { fields: "instagram_business_account" });
    if (!cont?.id) throw new Error("pagina nu are cont Instagram de firmă legat");
    const copii: string[] = [];
    for (const id of ids) copii.push((await graph(`${cont.id}/media`, "POST", { image_url: img(id), is_carousel_item: "true" })).id);
    const c = await graph(`${cont.id}/media`, "POST", { media_type: "CAROUSEL", children: copii.join(","), caption: ig });
    for (let i = 0; i < 20; i++) {
      const s = await graph(c.id, "GET", { fields: "status_code" });
      if (s.status_code === "FINISHED") break;
      if (s.status_code === "ERROR") throw new Error("Instagram a respins caruselul");
      await asteapta(3000);
    }
    const m = await graph(`${cont.id}/media_publish`, "POST", { creation_id: c.id });
    const { permalink } = await graph(m.id, "GET", { fields: "permalink" });
    rez.instagram = permalink;
    if (permalink) for (const id of ids) await inregistreazaPostare({ anuntId: id, retea: "instagram", url: permalink });
  } catch (e: any) {
    rez.erori.push(String(e.message ?? e));
  }
  return rez;
}
