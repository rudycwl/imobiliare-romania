// Mesajele către agenții și dezvoltatori (outreach național, Rudy 08.12.2026), trimise din /admin/campanie.
// Fără prețuri sau oferte în e-mail: oferta se vede doar în contul fiecăruia (DECIZII-RUDY, 07.12.2026).
// Funcții pure, fără bază de date, ca să poată fi testate.

export type TipDestinatar = "agentie" | "dezvoltator";
export type Destinatar = { email: string; nume: string; oras: string };

export const EXPEDITOR_CAMPANIE = "agentii@cheiamea.ro";
/** Câte mesaje pleacă la o apăsare (Brevo gratuit: 300 pe zi, împreună cu emailurile site-ului). */
export const MAXIM_PE_TRIMITERE = 200;

const EMAIL = /^[^@\s;,<>"]+@[^@\s;,<>"]+\.[a-z]{2,}$/i;

/** Rânduri „EMAIL;NUME;ORAS[;JUDET]” (antetul e ignorat); fără dubluri și fără adrese greșite. */
export function citesteDestinatari(text: string): { destinatari: Destinatar[]; respinse: string[] } {
  const vazute = new Set<string>();
  const destinatari: Destinatar[] = [];
  const respinse: string[] = [];
  for (const linie of text.split(/\r?\n/)) {
    if (!linie.trim()) continue;
    const [e = "", nume = "", oras = ""] = linie.split(/[;\t]/).map((x) => x.trim().replace(/^"|"$/g, ""));
    const email = e.toLowerCase();
    if (email === "email") continue;
    if (!EMAIL.test(email)) {
      respinse.push(linie.trim().slice(0, 80));
      continue;
    }
    if (vazute.has(email)) continue;
    vazute.add(email);
    destinatari.push({ email, nume, oras });
  }
  return { destinatari, respinse };
}

/** Numele agenției fără sufixe juridice puse greșit în subiect („SRL”, „S.R.L.”) rămâne cum e scris în bază. */
const numeAfisat = (d: Destinatar) => d.nume.trim() || "Agenția";
const orasAfisat = (d: Destinatar) => d.oras.trim() || "orașul dumneavoastră";

export const SUBSOL_CAMPANIE = "Dacă nu doriți alte mesaje de la noi, răspundeți cu „Dezabonare”.";

export function mesajCampanie(tip: TipDestinatar, d: Destinatar): { subiect: string; paragrafe: string[] } {
  const semnatura = "Cu stimă,\nRudy – CheiaMea\nHugetech S.R.L. · agentii@cheiamea.ro · cheiamea.ro";
  if (tip === "agentie")
    return {
      subiect: `${numeAfisat(d)} pe CheiaMea – anunțurile agenției, preluate automat de pe site-ul agenției`,
      paragrafe: [
        "Bună ziua,",
        "Sunt Rudy, de la CheiaMea (cheiamea.ro), portal imobiliar național pornit din Iași.",
        "Agențiile își pun anunțurile pe CheiaMea fără să le scrie din nou: lipiți linkul anunțului de pe site-ul agenției, iar formularul se completează singur cu titlul, prețul, pozele și detaliile. Pentru site-urile făcute cu Soft Imobiliar, anunțul se actualizează apoi automat, la 3 ore. Merge și cu fișier CSV, feed XML sau API.",
        `Ce primește agenția:\n- profil public de agenție, cu CUI, telefon și toate anunțurile active;\n- anunțuri sub numele agenției, pe hartă, în căutarea pe județe și orașe și în alertele zilnice ale cumpărătorilor din ${orasAfisat(d)};\n- în cont: câte vizualizări a avut fiecare anunț și de câte ori s-a apăsat „Sună”.`,
        "Contul de agenție se face în câteva minute: https://cheiamea.ro/pentru-agentii/inregistrare. Condițiile pentru agenții le vedeți în cont, la „Abonament și prețuri”.",
        "Detalii: https://cheiamea.ro/pentru-agentii · întrebări: răspundeți direct la acest e-mail.",
        semnatura,
      ],
    };
  return {
    subiect: `Proiectele ${numeAfisat(d)} pe CheiaMea – pagină de proiect pentru cumpărătorii din ${orasAfisat(d)}`,
    paragrafe: [
      "Bună ziua,",
      "Sunt Rudy, de la CheiaMea (cheiamea.ro), portal imobiliar național pornit din Iași.",
      "Pentru dezvoltatori avem pagini de proiect: prezentarea ansamblului, unitățile disponibile, poze, locația pe hartă și datele de contact, vizibile în căutare, pe hartă și în secțiunea „Proiecte noi” (cheiamea.ro/proiecte).",
      "Contul de dezvoltator se face în câteva minute: https://cheiamea.ro/cont/inregistrare (alegeți „Dezvoltator imobiliar”). Tariful și serviciile le vedeți în cont, la „Tarif și servicii”.",
      "Detalii: https://cheiamea.ro/pentru-dezvoltatori · întrebări: răspundeți direct la acest e-mail.",
      semnatura,
    ],
  };
}
