"use server";

import { revalidatePath } from "next/cache";
import { utilizatorCurent } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminPanou } from "@/lib/panou";
import { areAgent, citesteToken } from "@/lib/poza-agent";
import { cheieNouaAgent, MAX_MARIME, TIPURI_POZE } from "@/lib/poze";
import { asiguraCors, exista, stergeObiect, stocareConfigurata, urlIncarcare } from "@/lib/stocare";

/** Cine pune poza: agenția din contul ei, administratorul din panou sau agentul, cu linkul personal. */
export type Acces = { fel: "cont" } | { fel: "panou"; id: string } | { fel: "link"; token: string };

/** Agenția la care are voie `acces` să schimbe poza agentului `nume`; null dacă nu are voie. */
async function agentia(acces: Acces, nume: string): Promise<string | null> {
  let id: string | null = null;
  if (acces.fel === "link") {
    const t = citesteToken(String(acces.token));
    id = t && t.nume === nume ? t.proprietarId : null;
  } else if (acces.fel === "panou") id = (await adminPanou()) ? String(acces.id) : null;
  else if (acces.fel === "cont") id = (await utilizatorCurent())?.id ?? null;
  return id && (await areAgent(id, nume)) ? id : null;
}

const FARA_DREPT = "Linkul a expirat sau agentul nu mai are anunțuri. Cere agenției un link nou.";

export async function cerePozaAgent(acces: Acces, nume: string, tip: string, marime: number) {
  if (!stocareConfigurata()) return { eroare: "Încărcarea pozelor nu e activă." };
  const id = await agentia(acces, nume);
  if (!id) return { eroare: FARA_DREPT };
  if (!TIPURI_POZE.includes(tip) || !(marime > 0) || marime > MAX_MARIME) return { eroare: "Poza trebuie să fie JPG sau WebP, de cel mult 2 MB." };
  const cheie = cheieNouaAgent(id, tip);
  await asiguraCors();
  return { url: urlIncarcare(cheie, tip, marime), cheie };
}

export async function confirmaPozaAgent(acces: Acces, nume: string, cheie: string) {
  const id = await agentia(acces, nume);
  if (!id) return { eroare: FARA_DREPT };
  if (!cheie.replace(/^local\//, "").startsWith(`agenti/${id}/`) || (await db.pozaAgent.findUnique({ where: { cheie } }))) return { eroare: "Poza nu e validă." };
  if (!(await exista(cheie))) return { eroare: "Poza nu a ajuns pe server. Încearcă din nou." };
  const unde = { proprietarId_nume: { proprietarId: id, nume } };
  const veche = await db.pozaAgent.findUnique({ where: unde });
  await db.pozaAgent.upsert({ where: unde, create: { proprietarId: id, nume, cheie }, update: { cheie } });
  if (veche) await stergeObiect(veche.cheie).catch((e) => console.error("Poză agent", e));
  revalidatePath("/", "layout");
  return {};
}

export async function stergePozaAgent(acces: Acces, nume: string) {
  const id = await agentia(acces, nume);
  if (!id) return { eroare: FARA_DREPT };
  const p = await db.pozaAgent.findUnique({ where: { proprietarId_nume: { proprietarId: id, nume } } });
  if (p) {
    await db.pozaAgent.delete({ where: { id: p.id } });
    await stergeObiect(p.cheie).catch((e) => console.error("Poză agent", e));
    revalidatePath("/", "layout");
  }
  return {};
}
