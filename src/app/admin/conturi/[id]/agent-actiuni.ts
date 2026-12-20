"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { cerePanou } from "@/lib/panou";

/** Pornește sau oprește „Agentul pe anunțuri” în locul agenției, când ea a cerut asta în scris (Intermedia, 16.12.2026). */
export async function comutaAgentPeAnunt(_: undefined, f: FormData): Promise<undefined> {
  await cerePanou();
  const id = String(f.get("id") ?? "");
  await db.utilizator.updateMany({
    where: { id, tip: "agentie", stersLa: null, agentieConfirmataLa: { not: null } },
    data: { agentPeAnunt: f.get("porneste") === "1" },
  });
  revalidatePath("/", "layout");
}
