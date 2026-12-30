"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { cerePanou } from "@/lib/panou";
import { tipDupaMutare } from "@/lib/mutare-tip";

/**
 * Mută un cont de firmă la dezvoltatori (sau înapoi), după ce firma confirmă în scris (Rudy, 30.12.2026, ELITIAN).
 * Se schimbă doar tipul: emailul, parola, anunțurile, plățile și facturile rămân ale aceluiași cont.
 */
export async function mutaTipCont(_: undefined, f: FormData): Promise<undefined> {
  await cerePanou();
  const id = String(f.get("id") ?? "");
  const din = String(f.get("din") ?? "");
  const nou = tipDupaMutare(din);
  if (!nou || f.get("confirmat") !== "on") return;
  // „tip: din” în condiție: un dublu clic sau o pagină veche nu mută contul de două ori.
  await db.utilizator.updateMany({ where: { id, tip: din, stersLa: null }, data: { tip: nou } });
  revalidatePath("/", "layout");
}
