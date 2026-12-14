"use server";

import { cerePanou } from "@/lib/panou";
import { db } from "@/lib/db";
import { genereazaCheieApi } from "@/lib/api-agentii";

export type StareCheieAdmin = { cheie?: string; eroare?: string } | undefined;

/** 14.12.2026, Rudy: cheia de import o generăm noi din panou, după ce agenția răspunde „DA” (nu mai trebuie s-o genereze ea). */
export async function genereazaCheieImport(_: StareCheieAdmin, f: FormData): Promise<StareCheieAdmin> {
  await cerePanou();
  const id = String(f.get("id") ?? "");
  const u = await db.utilizator.findUnique({ where: { id }, select: { tip: true, agentieConfirmataLa: true, stersLa: true } });
  if (!u || u.stersLa || u.tip !== "agentie") return { eroare: "Cheia de import e doar pentru conturile de agenție." };
  if (!u.agentieConfirmataLa) return { eroare: "Confirmă întâi agenția." };
  return { cheie: await genereazaCheieApi(id) };
}
