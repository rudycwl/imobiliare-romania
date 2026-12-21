import { ImageResponse } from "next/og";
import sharp from "sharp";
import { db } from "@/lib/db";
import { activ } from "@/lib/anunturi";
import { adresaSite } from "@/lib/email";
import { TIPURI } from "@/lib/etichete";
import { getOras } from "@/lib/geo";
import { urlPublic } from "@/lib/stocare";

export const dynamic = "force-dynamic";

const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);

// Imaginea postărilor automate: coperta anunțului 1080×1350 (4:5) cu banda CheiaMea jos (sigla, prețul, locul),
// ca postările să se recunoască în feed (Rudy, 21.12.2026). JPEG, pentru că Instagram primește doar JPEG.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return new Response(null, { status: 404 });
  const a = await db.anunt.findFirst({
    where: { id, ...activ() },
    select: { pret: true, tranzactie: true, tip: true, suprafata: true, camere: true, judet: true, oras: true, zona: true, poze: { orderBy: [{ ordine: "asc" }, { id: "asc" }], take: 1, select: { cheie: true } } },
  });
  const p = a?.poze[0];
  if (!a || !p) return new Response(null, { status: 404 });
  const u = urlPublic(p.cheie);
  const r = await fetch(u.startsWith("/") ? adresaSite() + u : u, { signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (!r?.ok) return new Response(null, { status: 502 });
  const foto = await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize(1080, 1350, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
  const chirie = a.tranzactie === "inchiriere";
  const loc = [a.zona, getOras(a.judet, a.oras)?.nume ?? a.oras].filter(Boolean).join(", ");
  const detalii = [TIPURI[a.tip as keyof typeof TIPURI] ?? a.tip, `${nr(a.suprafata)} m²`, a.camere ? `${a.camere} ${a.camere === 1 ? "cameră" : "camere"}` : null].filter(Boolean).join(" · ");
  const png = await new ImageResponse(
    (
      <div style={{ width: 1080, height: 1350, display: "flex", position: "relative" }}>
        <img src={`data:image/jpeg;base64,${foto.toString("base64")}`} width={1080} height={1350} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ position: "absolute", top: 36, left: 36, display: "flex", background: chirie ? "#0b2545" : "#f97316", color: "#fff", padding: "12px 26px", borderRadius: 999, fontSize: 34, fontWeight: 800 }}>
          {chirie ? "DE ÎNCHIRIAT" : "DE VÂNZARE"}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", gap: 10, padding: "34px 44px 36px", background: "rgba(11,37,69,0.97)", color: "#fff" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 800, color: "#fdba74" }}>{`${nr(a.pret)} €${chirie ? " / lună" : ""}`}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <svg width="64" height="64" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="40" fill="#fff" />
                <path d="M40 15.4 L61.6 33.4 V58.6 H18.4 V33.4 Z" fill="#F97316" />
                <circle cx="40" cy="38.8" r="6.3" fill="#0B2545" />
                <path d="M36.85 41.5 h6.3 l2.25 10.8 h-10.8 z" fill="#0B2545" />
              </svg>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
                Cheia<span style={{ color: "#fdba74" }}>Mea</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>{loc}</div>
          <div style={{ display: "flex", fontSize: 32, opacity: 0.85 }}>{`${detalii} · cheiamea.ro`}</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350 },
  ).arrayBuffer();
  const jpg = await sharp(Buffer.from(png)).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
}
