import { NextResponse } from "next/server";
import { cerereDeLaServer } from "@/lib/alerte";
import { trimiteEmail } from "@/lib/email";
import { emailuriAdmin } from "@/lib/fondatori";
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
  if (r.erori.length) {
    console.error(`[postari-automate] #${r.anuntId ?? "-"}: ${r.erori.join(" | ")}`);
    if (!simulare) await anuntaEsecul(r.erori);
  }
  return NextResponse.json(r);
}

/** 22–31.12.2026 postările au eșuat fără ca cineva să afle; acum administratorul primește un e-mail, cel mult unul pe zi. */
let ultimulAnunt = 0;
async function anuntaEsecul(erori: string[]) {
  const deAnuntat = erori.filter((e) => !/^(niciun anunț nou|prea puține anunțuri)/.test(e));
  if (!deAnuntat.length || Date.now() - ultimulAnunt < 20 * 36e5) return;
  ultimulAnunt = Date.now();
  for (const catre of emailuriAdmin())
    await trimiteEmail({
      catre,
      subiect: "Postarea automată pe Facebook / Instagram nu a mers",
      paragrafe: ["Site-ul nu a putut publica postarea programată. Răspunsul primit:", ...deAnuntat],
    }).catch((e) => console.error("Email postări:", e));
}
