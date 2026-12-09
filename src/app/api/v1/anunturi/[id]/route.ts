import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { retrageAnunt } from "@/lib/anunturi";
import { agentieDinCerere } from "@/lib/api-agentii";
import { db } from "@/lib/db";
import { stergeObiect } from "@/lib/stocare";

/** Retrage un anunț de pe site (de ex. proprietatea s-a vândut în programul agenției). */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await agentieDinCerere(req);
  if (!u) return NextResponse.json({ eroare: "Cheie API lipsă sau greșită." }, { status: 401 });
  const id = Number((await params).id);
  // ?definitiv=1: șterge de tot un anunț deja retras sau expirat (cu pozele). Rudy 09.12.2026: dublurile Grand Imob Expert.
  if (new URL(req.url).searchParams.get("definitiv") === "1") {
    const a = Number.isInteger(id) && id > 0
      ? await db.anunt.findFirst({ where: { id, proprietarId: u.id }, select: { expiraLa: true, poze: { select: { cheie: true } } } })
      : null;
    if (!a) return NextResponse.json({ eroare: "Anunțul nu există sau nu e al agenției." }, { status: 404 });
    if (a.expiraLa > new Date()) return NextResponse.json({ eroare: "Doar anunțurile retrase sau expirate se pot șterge definitiv. Retrage-l întâi." }, { status: 409 });
    await Promise.all(a.poze.map((p) => stergeObiect(p.cheie).catch((e) => console.error("Poză", e))));
    await db.anunt.delete({ where: { id } });
    revalidatePath(`/agentii/${u.slug}`);
    return NextResponse.json({ sters: id });
  }
  if (!Number.isInteger(id) || id <= 0 || !(await retrageAnunt(id, u.id))) {
    return NextResponse.json({ eroare: "Anunțul nu există sau nu e al agenției." }, { status: 404 });
  }
  revalidatePath("/");
  revalidatePath(`/agentii/${u.slug}`);
  revalidatePath(`/anunt/${id}`);
  return NextResponse.json({ retras: id });
}
