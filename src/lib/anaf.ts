/**
 * Verificarea CUI-ului la ANAF (serviciul public „PlatitorTvaRest”, fără cheie), folosită la înscrierea agențiilor.
 * Rudy, 08.12.2026: „trebuie gasit o solutie de siguranta la inregistrare pentru agentii, ca sa nu poata o persoana fizica
 * sa se inregistreze ca agentie”; „trebuie corelat CUI-ul agentiei”.
 */

const URL_ANAF = "https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva";

export type RezultatAnaf =
  | { stare: "ok"; denumire: string; caen: string; regCom: string; adresa: string; forma: string }
  | { stare: "inexistent" | "radiat" | "inactiv" | "indisponibil"; denumire?: string; motiv?: string };

/** Doar cifrele CUI-ului (fără „RO”, spații). */
export const cifreCui = (cui: string) => cui.toUpperCase().replace(/^RO/, "").replace(/\D/g, "");

/** Cifra de control a CUI-ului (algoritmul ANAF, cheia 753217532). Prinde greșelile de tastare fără să întrebăm ANAF. */
export function cuiValid(cui: string) {
  const c = cifreCui(cui);
  if (c.length < 2 || c.length > 10) return false;
  const cheie = "753217532";
  const corp = c.slice(0, -1).padStart(9, "0");
  let s = 0;
  for (let i = 0; i < 9; i++) s += Number(corp[i]) * Number(cheie[i]);
  const control = ((s * 10) % 11) % 10;
  return control === Number(c.at(-1));
}

/** Interpretează răspunsul ANAF pentru un singur CUI (separat, ca să poată fi testat fără rețea). */
export function citesteRaspunsAnaf(json: unknown): RezultatAnaf {
  const r = json as { found?: { date_generale?: Record<string, unknown>; stare_inactiv?: Record<string, unknown> }[]; notFound?: unknown[] };
  const f = r?.found?.[0];
  if (!f?.date_generale) return r?.notFound?.length ? { stare: "inexistent" } : { stare: "indisponibil" };
  const g = f.date_generale;
  const denumire = String(g.denumire ?? "").trim();
  const inreg = String(g.stare_inregistrare ?? "").toUpperCase();
  const radiere = String(f.stare_inactiv?.dataRadiere ?? "").trim();
  if (radiere || inreg.includes("RADIERE") || inreg.includes("RADIAT")) return { stare: "radiat", denumire };
  if (f.stare_inactiv?.statusInactivi === true) return { stare: "inactiv", denumire };
  return {
    stare: "ok",
    denumire,
    caen: String(g.cod_CAEN ?? "").trim(),
    regCom: String(g.nrRegCom ?? "").trim(),
    adresa: String(g.adresa ?? "").trim(),
    forma: String(g.forma_organizare ?? "").trim(),
  };
}

async function intreabaAnaf(c: number): Promise<RezultatAnaf> {
  const azi = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Bucharest" });
  try {
    const r = await fetch(URL_ANAF, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify([{ cui: c, data: azi }]),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    // ANAF răspunde cu 404 și {found: [], notFound: [cui]} când CUI-ul nu există: citim corpul și atunci.
    if (!r.ok && r.status !== 404) return { stare: "indisponibil", motiv: `HTTP ${r.status}` };
    const text = await r.text();
    let json: unknown = null;
    try { json = JSON.parse(text); } catch { return { stare: "indisponibil", motiv: `răspuns ne-JSON (HTTP ${r.status}): ${text.slice(0, 80)}` }; }
    const rez = citesteRaspunsAnaf(json);
    return rez.stare === "indisponibil" ? { ...rez, motiv: `răspuns neașteptat (HTTP ${r.status}): ${text.slice(0, 80)}` } : rez;
  } catch (e) {
    console.error("ANAF", e);
    return { stare: "indisponibil", motiv: String((e as Error)?.name === "TimeoutError" ? "fără răspuns în 20 s" : (e as Error)?.message ?? e).slice(0, 120) };
  }
}

/** Întreabă ANAF; dacă nu răspunde, mai încearcă o dată după o secundă (ANAF limitează cererile dese). */
export async function verificaCuiAnaf(cui: string): Promise<RezultatAnaf> {
  const c = Number(cifreCui(cui));
  if (!c) return { stare: "inexistent" };
  const r = await intreabaAnaf(c);
  if (r.stare !== "indisponibil") return r;
  await new Promise((ok) => setTimeout(ok, 1200));
  return intreabaAnaf(c);
}

/** Cuvintele care nu deosebesc o firmă de alta (forma juridică, „imobiliare” etc.). */
const COMUNE = new Set(["srl", "sa", "srld", "pfa", "ii", "if", "snc", "scs", "sca", "ra", "ong", "imobiliare", "imobiliara", "imobil", "imob", "agentie", "agentia", "agency", "real", "estate", "group", "grup", "consulting", "company", "romania", "the", "si", "de", "and"]);

/** Cuvintele distinctive dintr-o denumire sau dintr-un domeniu (fără diacritice, fără forma juridică). */
export function cuvinte(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !COMUNE.has(w));
}

/** Domeniul de email sau al site-ului, fără www și fără extensie (ex. „stilimobil”). null pentru adresele gratuite (gmail, yahoo…). */
const GRATUITE = new Set(["gmail", "yahoo", "hotmail", "outlook", "live", "icloud", "ymail", "aol", "protonmail", "proton", "mail", "gmx", "zoho", "yandex"]);
export function numeDomeniu(adresa: string | null | undefined) {
  if (!adresa) return null;
  const gazda = adresa.includes("@") ? adresa.split("@")[1] : adresa.replace(/^https?:\/\//i, "").split(/[/?#]/)[0];
  const parti = (gazda ?? "").toLowerCase().replace(/^www\./, "").split(".");
  if (parti.length < 2) return null;
  const nume = parti[parti.length - 2];
  return nume && !GRATUITE.has(nume) ? nume : null;
}

/** Un domeniu („stilimobil”) se potrivește cu o denumire dacă denumirea, lipită, conține domeniul sau domeniul conține un cuvânt distinctiv al ei. */
function domeniuPotrivit(domeniu: string, denumire: string) {
  const lipit = cuvinte(denumire).join("");
  const brut = denumire.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return brut.includes(domeniu) || lipit.includes(domeniu) || cuvinte(denumire).some((w) => w.length >= 4 && domeniu.includes(w));
}

export type Corelare = { denumire: boolean; email: boolean; site: boolean };

/**
 * Corelarea CUI-ului cu agenția: denumirea de la ANAF față de denumirea declarată, domeniul emailului și al site-ului.
 * Confirmăm automat doar când denumirea ANAF se potrivește ȘI emailul e pe domeniul agenției (o persoană fizică nu are emailul firmei).
 */
export function coreleaza(anafDenumire: string, d: { denumire: string; email: string; site?: string | null }): Corelare {
  const a = new Set(cuvinte(anafDenumire));
  const declarat = cuvinte(d.denumire);
  const denumire = declarat.some((w) => a.has(w));
  const dEmail = numeDomeniu(d.email);
  const dSite = numeDomeniu(d.site);
  const email = !!dEmail && (domeniuPotrivit(dEmail, anafDenumire) || domeniuPotrivit(dEmail, d.denumire)) && (!dSite || dSite === dEmail || domeniuPotrivit(dEmail, anafDenumire));
  const site = !!dSite && (domeniuPotrivit(dSite, anafDenumire) || domeniuPotrivit(dSite, d.denumire));
  return { denumire, email, site };
}

export const confirmareAutomata = (c: Corelare) => c.denumire && c.email;
