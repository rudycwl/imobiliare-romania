import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { retrageAnunt } from "@/lib/anunturi";
import { agentieDinCerere } from "@/lib/api-agentii";
import { stergeAnuntDefinitiv } from "@/lib/stergere-anunt";

/** Retrage un anunț de pe site (de ex. proprietatea s-a vândut în programul agenției). */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await agentieDinCerere(req);
  if (!u) return NextResponse.json({ eroare: "Cheie API lipsă sau greșită." }, { status: 401 });
  const id = Number((await params).id);
  // ?definitiv=1: șterge de tot un anunț deja retras sau expirat (cu pozele). Rudy 09.12.2026: dublurile Grand Imob Expert.
  if (new URL(req.url).searchParams.get("definitiv") === "1") {
    const r = await stergeAnuntDefinitiv(id, u.id);
    if (r === "lipsa") return NextResponse.json({ eroare: "Anunțul nu există sau nu e al agenției." }, { status: 404 });
    if (r === "activ") return NextResponse.json({ eroare: "Doar anunțurile retrase sau expirate se pot șterge definitiv. Retrage-l întâi." }, { status: 409 });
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
