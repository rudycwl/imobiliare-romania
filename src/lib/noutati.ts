import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "./db";
import { cheieAlerte } from "./alerte";
import { adresaSite, emailConfigurat, trimiteEmail } from "./email";

// Noutăți pentru agenții: emailuri despre funcții noi din CheiaMea (ex. ștergerea definitivă din cont).
// Andrei pregătește textul în /admin/noutati; emailul pleacă doar când Rudy apasă „Trimite”.
// Merg doar la agențiile confirmate, care n-au cerut dezabonarea; fiecare email are linkul de dezabonare.

/** Cine primește noutățile: agențiile confirmate, cu email, care nu s-au dezabonat. */
export const filtruDestinatari = {
  tip: "agentie",
  agentieConfirmataLa: { not: null },
  email: { not: null },
  faraNoutati: false,
} as const;

export function esteAdresaDeTest(email: string) {
  return /@(example\.(com|org|net)|test\.ro|localhost)$/i.test(email);
}

export async function destinatariNoutati() {
  const lista = await db.utilizator.findMany({
    where: filtruDestinatari,
    select: { id: true, nume: true, email: true },
    orderBy: { nume: "asc" },
  });
  return lista.filter((u) => u.email && !esteAdresaDeTest(u.email)) as { id: string; nume: string; email: string }[];
}

export function semnaturaNoutati(utilizatorId: string) {
  const k = cheieAlerte();
  return k ? createHmac("sha256", k).update(`dezabonare-noutati:${utilizatorId}`).digest("base64url").slice(0, 32) : null;
}

export function semnaturaNoutatiBuna(utilizatorId: string, s: string) {
  const bun = semnaturaNoutati(utilizatorId);
  return !!bun && bun.length === s.length && timingSafeEqual(Buffer.from(bun), Buffer.from(s));
}

export function linkDezabonare(utilizatorId: string) {
  const s = semnaturaNoutati(utilizatorId);
  return s ? `${adresaSite()}/noutati/dezabonare?u=${encodeURIComponent(utilizatorId)}&s=${s}` : null;
}

/** Paragrafele emailului: textul împărțit la rândurile goale. */
export function paragrafe(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
}

/** Trimite o noutate tuturor destinatarilor. Nu o retrimite dacă a plecat deja. */
export async function trimiteNoutate(id: number): Promise<{ ok: boolean; mesaj: string }> {
  if (!emailConfigurat()) return { ok: false, mesaj: "Emailul nu e configurat pe server (lipsește cheia Brevo)." };
  // Rezervăm noutatea înainte de trimitere, ca un dublu clic să nu trimită de două ori.
  const rezervata = await db.noutate.updateMany({ where: { id, trimisLa: null }, data: { trimisLa: new Date() } });
  if (rezervata.count === 0) return { ok: false, mesaj: "Noutatea a fost deja trimisă." };
  const n = await db.noutate.findUnique({ where: { id } });
  if (!n) return { ok: false, mesaj: "Noutatea nu mai există." };

  const lista = await destinatariNoutati();
  let trimise = 0;
  for (const u of lista) {
    const dezabonare = linkDezabonare(u.id);
    const ok = await trimiteEmail({
      catre: u.email,
      subiect: n.subiect,
      paragrafe: paragrafe(n.text),
      buton: n.butonText && n.butonLink ? { text: n.butonText, link: n.butonLink } : undefined,
      subsol: dezabonare
        ? `Primiți acest email pentru că ${u.nume} are cont de agenție pe CheiaMea. Nu mai doriți noutăți? Dezabonare: ${dezabonare}`
        : `Primiți acest email pentru că ${u.nume} are cont de agenție pe CheiaMea. Pentru dezabonare, răspundeți cu „dezabonare”.`,
    });
    if (ok) trimise++;
  }
  await db.noutate.update({ where: { id }, data: { destinatari: lista.length, trimise } });
  return { ok: trimise === lista.length, mesaj: `Trimis la ${trimise} din ${lista.length} agenții.` };
}
