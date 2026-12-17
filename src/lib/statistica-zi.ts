import { db } from "./db";
import { ziRomania } from "./zi-romania";

export { ziRomania };


/** Numără pe ziua de azi o vizualizare sau o apăsare pe „Sună”. O eroare aici nu oprește cererea. */
export async function noteazaZi(anuntId: number, camp: "vizualizari" | "telefon"): Promise<void> {
  const zi = ziRomania();
  try {
    await db.statisticaZi.upsert({
      where: { anuntId_zi: { anuntId, zi } },
      create: { anuntId, zi, [camp]: 1 },
      update: { [camp]: { increment: 1 } },
    });
  } catch (e) {
    console.error("[statistica-zi]", anuntId, camp, e instanceof Error ? e.message : e);
  }
}
