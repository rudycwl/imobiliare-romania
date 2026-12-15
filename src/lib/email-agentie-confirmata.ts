import "server-only";
import { adresaSite, trimiteEmail } from "./email";

// Emailul trimis agenției când Rudy o confirmă din /admin/conturi (Rudy 11.12.2026: „DA” la varianta automată).
// Răspunsurile ajung la agentii@cheiamea.ro, ca la outreach.

export function textConfirmare(a: { nume: string; site?: string | null }, fondator: boolean) {
  const site = a.site?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return [
    "Bună ziua,",
    `Contul ${a.nume} pe CheiaMea a fost confirmat: profilul agenției este public și puteți publica anunțuri.`,
    fondator
      ? "Aveți oferta „Agenție Fondatoare”: 6 luni gratuit, fără limită de anunțuri, apoi 50% reducere permanentă la abonament."
      : "Detaliile abonamentelor le găsiți în cont, la „Abonament și prețuri”.",
    site
      ? `Anunțurile vi le aducem noi de pe ${site}, cu poze și prețuri, și le actualizăm automat. Ne răspundeți cu „DA” și ne ocupăm de tot. Sau le adăugați din cont.`
      : "Anunțurile vi le putem aduce noi, din site-ul agenției, dintr-un fișier Excel sau prin API. Ne răspundeți cu „DA” și ne ocupăm de tot. Sau le adăugați din cont.",
  ];
}

export async function trimiteEmailAgentieConfirmata(a: { nume: string; email: string | null; site?: string | null }, fondator: boolean) {
  if (!a.email) return false;
  return trimiteEmail({
    catre: a.email,
    subiect: `Contul ${a.nume} pe CheiaMea este confirmat`,
    paragrafe: textConfirmare(a, fondator),
    buton: { text: "Intră în cont", link: `${adresaSite()}/cont` },
    raspunsLa: "agentii@cheiamea.ro",
    // 12.12.2026, Rudy: „vreau sa primesc acea confirmare de trimitere mail automat de la noi” → copie ascunsă în agentii@.
    copie: "agentii@cheiamea.ro",
  }).catch(() => false);
}
