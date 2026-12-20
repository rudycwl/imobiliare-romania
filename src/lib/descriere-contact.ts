// Descrierea anunțurilor de agenție fără rândurile de contact care se repetă (cerut de Rudy, 20.12.2026):
// telefonul și numele agentului, „COD OFERTA / ID intern”, „Zilnic, oferte noi pe www…”, „Va așteptăm la vizionare”.
// Toate sunt deja pe pagină, lângă butonul de telefon. Doar afișarea se schimbă; textul din baza de date rămâne al agenției.

const TEL = /(?:\+?40|\b0)[\s/.\-]*7(?:[\s/.\-]*\d){8}(?!\d)/;
const COD = /\bcod(?:ul)?\s*(?:de\s*)?ofert[aăe]|\bid\.?\s*(?:intern|propriet|ofert)/i;
const VIZIONARE = /^\W*(?:v[aă]\s*)?(?:a[sș]tept[aă]m)\b.{0,40}\bvizion/i;
const CONTACT = /\b(?:sun[aă](?:[tț]i|-?m[aă])?|contacta\w*|contacteaz\w*|telefon\w*|detalii|vizion[aă]r\w*|informa[tț]ii|programeaz\w*)\b/i;
const OFERTE = /\b(?:oferte?|zilnic|site-?ul|click|vizita[tț]i)\b/i;
/** „Pentru detalii și vizionări sunați:” (telefonul e uneori pe rândul următor); „Oferte actualizate zilnic pe site-ul nostru”. */
const INDEMN = /\bpentru\b.{0,90}(?:detalii|informa[tț]i|vizion).{0,70}(?:suna[tț]i|contact|dispozi[tț]i)|\boferte\b.{0,20}\bactualizate\b.{0,40}$/i;
/** „Contactează echipa … și programează o vizionare!”, „Te invităm la o vizionare!”, „Pentru detalii și vizionări:”. */
const CHEMARE = /\b(?:contact(?:eaz|a[tț]i)|programeaz)\p{L}*.{0,110}\bvizion|\binvit[aă]m\b.{0,80}\bvizion|^\W*pentru\b.{0,110}(?:detalii|informa[tț]i|vizion)[^.!?]{0,60}:\W*$/iu;
const WWW = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+\.ro\b(?:\/\S*)?/i;

const cifre = (t: string) => t.replace(/\D/g, "").slice(-9);
const TEL_TOATE = new RegExp(TEL.source, "g");

/** Un rând (sau o propoziție) care nu spune nimic despre proprietate, doar cum iei legătura cu vânzătorul. */
function doarContact(s: string): boolean {
  const t = s.replace(/\s+/g, " ").trim();
  if (!t || t.length > 190) return false;
  if (VIZIONARE.test(t) || /^\W*(?:date de )?contact\W*$/i.test(t)) return true;
  if ((INDEMN.test(t) || CHEMARE.test(t)) && t.length <= 170) return true;
  if (COD.test(t) && t.length <= 90) return true;
  if (TEL.test(t)) {
    const rest = t.replace(TEL, "").replace(/[^\p{L}\s]/gu, "").trim();
    return rest.length <= 25 || (/imobiliar/i.test(rest) && rest.length <= 45) || (CONTACT.test(t) && rest.length <= 120);
  }
  if (WWW.test(t)) {
    const rest = t.replace(WWW, "").replace(/[^\p{L}\s]/gu, "").trim();
    return rest.length <= 3 || (OFERTE.test(t) && rest.length <= 90) || /imobiliare/i.test(rest) && rest.length <= 60;
  }
  return false;
}

/**
 * `telefoane`: numerele pe care le dă deja butonul „Arată telefonul”. Dacă descrierea are și alt număr (alt broker),
 * rândurile cu telefon și îndemnul dinaintea lor rămân: altfel numărul s-ar pierde. Fără listă, se scot toate.
 */
export function faraRanduriContact(text: string, telefoane?: (string | null | undefined)[]): string {
  const stiute = new Set((telefoane ?? []).map((t) => cifre(t ?? "")));
  const altul = !!telefoane && (text.match(TEL_TOATE) ?? []).some((t) => !stiute.has(cifre(t)));
  const deScos = (s: string) => doarContact(s) && !(altul && (TEL.test(s) || /:\W*$/.test(s) || /^\W*(?:date de )?contact\W*$/i.test(s)));
  const linii = text
    .replace(/\r\n?/g, "\n")
    // Sursa lipește uneori rândurile: „… – George!📌 COD OFERTA …”.
    .replace(/[ \t\u00a0]*(?=(?:📌|📞|🎁|🌐|😊)\s*\S)/gu, "\n")
    // … sau fără nimic între ele: „canalizarePentru detalii sunati …”.
    .replace(/(?<=[\p{Ll}\d]|\s{2})(?=(?:Pentru (?:mai|detalii|informa|vizion)|Suna(?:ti)? |Zilnic |G[aă]si(?:ti|[tț]i) |G[aă]se[sș]ti |Contacteaz))/gu, "\n")
    .replace(/(🎁[^\n]*)\n+(?=🌐)/gu, "$1 ")
    .split("\n");
  const out: string[] = [];
  for (const l of linii) {
    // Se judecă propoziție cu propoziție: într-un rând lung poate fi și prețul, și telefonul.
    const prop = l.split(/(?<=[.!?])\s*(?=\p{Lu}|\p{Extended_Pictographic})/u);
    const raman = prop.filter((x) => !deScos(x));
    if (raman.length === prop.length) out.push(l);
    else if (raman.some((x) => /[\p{L}\d]/u.test(x))) out.push(raman.join(" "));
  }
  const curat = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return curat || text.trim();
}

/** Portalurile de unde se pot prelua anunțuri: nu sunt site-ul agenției. */
const PORTALURI = /(?:^|\.)(?:olx|storia|imobiliare|publi24|lajumate|homezz|cheiamea|facebook)\.(?:ro|com)$/i;

/** „www.vanzarialba.ro” + link, din adresa scrisă în cont sau din cea a anunțului de pe site-ul agenției. */
export function siteAgentie(link: string | null | undefined): { nume: string; url: string } | null {
  try {
    const u = new URL(link ?? "");
    return u.protocol === "https:" && !PORTALURI.test(u.hostname) ? { nume: u.hostname, url: u.origin } : null;
  } catch {
    return null;
  }
}
