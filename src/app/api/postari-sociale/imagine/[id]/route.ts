import sharp from "sharp";
import { db } from "@/lib/db";
import { activ } from "@/lib/anunturi";
import { adresaSite } from "@/lib/email";
import { urlPublic } from "@/lib/stocare";

export const dynamic = "force-dynamic";

// Coperta anunțului ca JPEG 1080×1350 (4:5), pentru postările automate: Instagram primește doar JPEG,
// iar pozele de pe site sunt WebP. Doar anunțurile active; altfel 404.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return new Response(null, { status: 404 });
  const p = await db.poza.findFirst({ where: { anuntId: id, anunt: activ() }, orderBy: [{ ordine: "asc" }, { id: "asc" }] });
  if (!p) return new Response(null, { status: 404 });
  const u = urlPublic(p.cheie);
  const r = await fetch(u.startsWith("/") ? adresaSite() + u : u, { signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (!r?.ok) return new Response(null, { status: 502 });
  const jpg = await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize(1080, 1350, { fit: "cover" }).jpeg({ quality: 85, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
}
