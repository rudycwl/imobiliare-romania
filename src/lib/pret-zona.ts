import "server-only";
import { db } from "./db";
import { activ } from "./anunturi";
import { cartier } from "./cartiere";
import { comparatie, mediana, pretMpPlauzibil } from "./pret-zona-calc";

export type PretFataDeZona = {
  pretMp: number;
  medie: number;
  comparabile: number;
  /** „cartier” = aceeași zonă din oraș; „oras” = tot orașul, când în cartier sunt prea puține anunțuri. */
  nivel: "cartier" | "oras";
  procent: number;
  text: string;
};

/** Doar apartamente de vânzare: comparăm €/m² cu mediana celorlalte apartamente de vânzare active din cartier, altfel din oraș. */
export async function pretFataDeZona(a: { id: number; tip: string; tranzactie: string; judet: string; oras: string; zona: string; pret: number; suprafata: number }): Promise<PretFataDeZona | null> {
  if (a.tip !== "apartament" || a.tranzactie !== "vanzare" || !pretMpPlauzibil(a.pret, a.suprafata)) return null;
  const altele = await db.anunt.findMany({
    where: { judet: a.judet, oras: a.oras, tip: "apartament", tranzactie: "vanzare", id: { not: a.id }, ...activ() },
    select: { zona: true, pret: true, suprafata: true },
  });
  const valide = altele.filter((r) => pretMpPlauzibil(r.pret, r.suprafata));
  const cheie = cartier(a.zona, a.judet, a.oras).slug;
  const dinCartier = cheie ? valide.filter((r) => cartier(r.zona, a.judet, a.oras).slug === cheie) : [];
  const pretMp = Math.round(a.pret / a.suprafata);
  for (const [nivel, rows] of [["cartier", dinCartier], ["oras", valide]] as const) {
    const medie = mediana(rows.map((r) => r.pret / r.suprafata));
    if (medie) return { pretMp, medie, comparabile: rows.length, nivel, ...comparatie(pretMp, medie) };
  }
  return null;
}
