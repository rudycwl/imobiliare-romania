import "server-only";
import { db } from "./db";
import { stergeObiect } from "./stocare";

/**
 * Șterge definitiv un anunț retras sau expirat al proprietarului, cu pozele lui.
 * Dacă anunțul venea de pe site-ul agenției, linkul e ținut minte, ca preluarea automată să nu-l readucă.
 * Întoarce: "sters", "lipsa" (nu există / nu e al lui) sau "activ" (trebuie retras întâi).
 */
export async function stergeAnuntDefinitiv(id: number, proprietarId: string): Promise<"sters" | "lipsa" | "activ"> {
  if (!Number.isInteger(id) || id <= 0) return "lipsa";
  const a = await db.anunt.findFirst({ where: { id, proprietarId }, select: { expiraLa: true, sursaLink: true, poze: { select: { cheie: true } } } });
  if (!a) return "lipsa";
  if (a.expiraLa > new Date()) return "activ";
  if (a.sursaLink) {
    await db.linkIgnorat.upsert({ where: { proprietarId_link: { proprietarId, link: a.sursaLink } }, create: { proprietarId, link: a.sursaLink }, update: {} });
  }
  await Promise.all(a.poze.map((p) => stergeObiect(p.cheie).catch((e) => console.error("Poză", e))));
  await db.anunt.delete({ where: { id } });
  return "sters";
}
