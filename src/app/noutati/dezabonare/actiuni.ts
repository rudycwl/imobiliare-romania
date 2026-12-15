"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { semnaturaNoutatiBuna } from "@/lib/noutati";

export async function dezaboneaza(f: FormData) {
  const u = String(f.get("u") ?? "");
  const s = String(f.get("s") ?? "");
  if (!semnaturaNoutatiBuna(u, s)) redirect("/noutati/dezabonare");
  await db.utilizator.updateMany({ where: { id: u }, data: { faraNoutati: true } });
  redirect(`/noutati/dezabonare?${new URLSearchParams({ u, s, gata: "1" })}`);
}
