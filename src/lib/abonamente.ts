import "server-only";
import { db } from "./db";
import { ANUNTURI_GRATUITE, getAbonament, type Abonament } from "./tarife";

type ContAgentie = { tip: string; gratuitPanaLa: Date | null; abonament: string | null; abonamentPanaLa: Date | null };

/** Perioada gratuită (Fondatoare, luni bonus) are toate funcțiile, deci nivelul Nelimitat. */
const NIVEL_GRATUIT = "nelimitat";

/** Abonamentul activ al unei agenții, sau null. */
export function abonamentActiv(u: ContAgentie, acum = new Date()): Abonament | null {
  if (u.tip !== "agentie") return null;
  // Întâi perioada gratuită: abonamentul plătit în timpul ei începe abia după (altfel „Pro” ar limita imediat agenția la 100 de anunțuri).
  if (u.gratuitPanaLa && u.gratuitPanaLa > acum) return getAbonament(NIVEL_GRATUIT);
  if (u.abonamentPanaLa && u.abonamentPanaLa > acum) return getAbonament(u.abonament);
  return null;
}

/** Câte anunțuri active poate avea un cont; null = nelimitat. Fără abonament, o agenție are limita gratuită. */
export function limitaPentru(u: ContAgentie) {
  const a = abonamentActiv(u);
  return a ? a.anunturi : ANUNTURI_GRATUITE;
}

const ZI = 864e5;

/** Activează sau prelungește abonamentul după o plată: 30 de zile sau 12 luni. Creditele se reîncarcă imediat. */
export async function activeazaAbonament(utilizatorId: string, cod: string, anual: boolean) {
  const a = getAbonament(cod);
  if (!a) throw new Error(`Abonament necunoscut: ${cod}`);
  const u = await db.utilizator.findUniqueOrThrow({ where: { id: utilizatorId } });
  const acum = new Date();
  // La reînnoirea aceluiași abonament, perioada se adaugă la cea rămasă; la schimbarea abonamentului începe de azi.
  // Plătit în perioada gratuită (Fondatoare, luni bonus), începe după ea.
  const reinnoire = u.abonament === cod && u.abonamentPanaLa && u.abonamentPanaLa > acum ? u.abonamentPanaLa.getTime() : 0;
  const gratuit = u.gratuitPanaLa && u.gratuitPanaLa > acum ? u.gratuitPanaLa.getTime() : 0;
  const start = new Date(Math.max(reinnoire, gratuit, acum.getTime()));
  await db.utilizator.update({
    where: { id: utilizatorId },
    data: {
      abonament: cod,
      plataAnuala: anual,
      abonamentPanaLa: new Date(start.getTime() + (anual ? 365 : 30) * ZI),
      // În perioada gratuită rămân creditele ei; cele ale abonamentului vin când începe el.
      ...(gratuit
        ? {}
        : {
            creditReactualizari: a.credite.reactualizari,
            creditTop: a.credite.top7,
            crediteReincarcareLa: new Date(acum.getTime() + 30 * ZI),
          }),
    },
  });
}

/** Reîncarcă creditele lunare dacă a trecut luna; întoarce creditele curente. */
export async function credite(utilizatorId: string) {
  const u = await db.utilizator.findUniqueOrThrow({ where: { id: utilizatorId } });
  const a = abonamentActiv(u);
  const acum = new Date();
  if (a && (!u.crediteReincarcareLa || u.crediteReincarcareLa <= acum)) {
    const r = await db.utilizator.update({
      where: { id: utilizatorId },
      data: { creditReactualizari: a.credite.reactualizari, creditTop: a.credite.top7, crediteReincarcareLa: new Date(acum.getTime() + 30 * ZI) },
    });
    return { reactualizari: r.creditReactualizari, top: r.creditTop, abonament: a };
  }
  return { reactualizari: a ? u.creditReactualizari : 0, top: a ? u.creditTop : 0, abonament: a };
}
