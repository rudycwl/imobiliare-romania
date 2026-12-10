"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cerePanou } from "@/lib/panou";
import { db } from "@/lib/db";
import { trimiteNoutate } from "@/lib/noutati";

function gata(mesaj: string): never {
  revalidatePath("/admin/noutati");
  redirect(`/admin/noutati?${new URLSearchParams({ m: mesaj.slice(0, 300) })}`);
}

const camp = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);

/** Salvează o noutate nouă sau modifică una netrimisă. */
export async function salveazaNoutate(f: FormData) {
  await cerePanou();
  const id = Number(f.get("id") || 0);
  const date = {
    subiect: camp(f, "subiect", 150),
    text: camp(f, "text", 4000),
    butonText: camp(f, "butonText", 60) || null,
    butonLink: camp(f, "butonLink", 300) || null,
  };
  if (!date.subiect || !date.text) gata("Subiectul și textul sunt obligatorii.");
  if (date.butonLink && !/^https:\/\/cheiamea\.ro(\/|$)/.test(date.butonLink)) gata("Linkul butonului trebuie să fie pe https://cheiamea.ro.");
  if (id) {
    const r = await db.noutate.updateMany({ where: { id, trimisLa: null }, data: date });
    if (r.count === 0) gata("O noutate trimisă nu se mai poate modifica.");
    gata("Noutatea a fost salvată.");
  }
  await db.noutate.create({ data: date });
  gata("Noutatea a fost salvată. Verifică textul, apoi apasă „Trimite”.");
}

export async function stergeNoutate(f: FormData) {
  await cerePanou();
  const r = await db.noutate.deleteMany({ where: { id: Number(f.get("id")), trimisLa: null } });
  gata(r.count ? "Noutatea netrimisă a fost ștearsă." : "O noutate trimisă nu se șterge.");
}

export async function trimite(f: FormData) {
  await cerePanou();
  const r = await trimiteNoutate(Number(f.get("id")));
  gata(r.mesaj);
}
