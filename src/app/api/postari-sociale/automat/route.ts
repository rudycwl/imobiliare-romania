import { NextResponse } from "next/server";
import { cerereDeLaServer } from "@/lib/alerte";
import { posteazaCarusel, posteazaUrmatorul } from "@/lib/postare-automata";

export const dynamic = "force-dynamic";

// Postarea automată a unui anunț pe Facebook + Instagram (timerul cheiamea-postari, cu cheia serverului).
//   POST /api/postari-sociale/automat              → postează
//   POST /api/postari-sociale/automat?simulare=1   → doar arată anunțul ales și textele
//   POST /api/postari-sociale/automat?tip=carusel  → caruselul de duminică (anunțurile din ultimele 7 zile)
export async function POST(req: Request) {
  if (!cerereDeLaServer(req)) return NextResponse.json({ eroare: "neautorizat" }, { status: 401 });
  const simulare = new URL(req.url).searchParams.get("simulare") === "1";
  const tip = new URL(req.url).searchParams.get("tip");
  const r = tip === "carusel" ? await posteazaCarusel({ simulare }) : await posteazaUrmatorul({ simulare });
  if (r.erori.length) console.error(`[postari-automate] #${r.anuntId ?? "-"}: ${r.erori.join(" | ")}`);
  return NextResponse.json(r);
}
