import { JUDETE } from "@/modules/judete";
import { slugify } from "./etichete";
import { numarFeed, potrivire, TIP, TRANZ, type RandFeed } from "./feed-xml";
import { anuntDinPaginaCrm, CDN_POZE, estePaginaCrm, LINK_IMMOFLUX, LINK_REBS } from "./import-site-crm";
import { anuntDinPaginaHouzez, estePaginaHouzez, LINK_HOUZEZ } from "./import-site-houzez";
import { caracteristiciDinDescriere, caracteristiciDinRand, stareDedusa, valoriCaracteristici } from "./caracteristici";
import { areCamp } from "./caracteristici-liste";

// PROBĂ: importul anunțurilor direct de pe site-ul public al unei agenții făcut de Soft Imobiliar
// (același șablon la multe agenții: /apartamente-de-vanzare/iasi-8449/1, anunțuri …-35590.html).
// Folosit doar cu acordul agenției, când nu poate obține linkul de export XML din program.
// Funcțiile de aici nu fac cereri: primesc HTML-ul (descărcarea, ritmul și robots.txt sunt la apelant).
// Rezultatul e același rând ca la feed-ul XML (RandFeed), deci restul fluxului (citesteRand, importaRanduri,
// actualizare, retragere) rămâne cel din src/lib/feeduri.ts.

export const USER_AGENT_SITE = "CheiaMeaBot/1.0 (+https://cheiamea.ro)";

type Eroare = { eroare: string; externId: string };

const ENTITATI: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  icirc: "î", Icirc: "Î", acirc: "â", Acirc: "Â", abreve: "ă", Abreve: "Ă", atilde: "ă", Atilde: "Ă",
  scedil: "ș", Scedil: "Ș", tcedil: "ț", Tcedil: "Ț", scaron: "ș", Scaron: "Ș",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“", rdquo: "”", bdquo: "„",
  laquo: "«", raquo: "»", hellip: "…", euro: "€", deg: "°", sup2: "²", sup3: "³", middot: "·", bull: "•",
  eacute: "é", egrave: "è", agrave: "à", ouml: "ö", uuml: "ü", auml: "ä", ordm: "º", times: "×", frac12: "½",
};

/** Entitățile HTML → text. Descrierea vine uneori codată de două ori („&amp;icirc;”), deci repetăm cât se schimbă ceva. */
export function decodeaza(s: string): string {
  let t = s;
  for (let i = 0; i < 3; i++) {
    const nou = t.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const cod = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(cod) && cod > 0 && cod < 0x110000 ? String.fromCodePoint(cod) : m;
      }
      return ENTITATI[e] ?? m;
    });
    if (nou === t) break;
    t = nou;
  }
  return t;
}

/** HTML → text simplu: paragrafele și <br> devin rânduri noi. */
export function textDinHtml(html: string): string {
  return decodeaza(
    decodeaza(html)
      .replace(/<(br|\/p|\/div|\/li|\/h\d)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\r/g, "")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const absolut = (href: string, baza: string) => {
  try {
    return new URL(decodeaza(href), baza).toString();
  } catch {
    return "";
  }
};

/** Șablonul are <base href="https://site/">: linkurile relative („apartament-…-123.html”) pornesc de la rădăcină. */
function bazaPagina(html: string, url: string) {
  const b = html.match(/<base\b[^>]*href="([^"]+)"/i)?.[1];
  return b ? absolut(b, url) || url : url;
}

/** Linkurile paginilor de listă din sitemap (doar rădăcinile pe categorii: /apartamente-de-vanzare/iasi-8449/1). */
export function paginiDeListaDinSitemap(xml: string): string[] {
  const out = new Set<string>();
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    const u = decodeaza(m[1]);
    try {
      const p = new URL(u).pathname.split("/").filter(Boolean);
      if (p.length === 3 && /-\d+$/.test(p[1]) && p[2] === "1") out.add(u);
    } catch {
      /* link invalid în sitemap */
    }
  }
  return [...out];
}

/** O pagină de listă → linkurile anunțurilor de pe ea și ale celorlalte pagini din aceeași listă (paginare). */
export function listaAnunturi(html: string, urlPagina: string): { anunturi: string[]; pagini: string[] } {
  const anunturi = new Set<string>();
  const pagini = new Set<string>();
  const cale = new URL(urlPagina).pathname.replace(/\/\d+\/?$/, "");
  const baza = bazaPagina(html, urlPagina);
  for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const u = absolut(m[1], baza);
    if (!u) continue;
    const url = new URL(u);
    if (url.host !== new URL(urlPagina).host) continue;
    // Anunțurile: …-de-vanzare-…-35590.html; nu paginile de agent („oferte-agent-…-11-1.html”).
    if (/^\/[a-z0-9-]+-\d+\.html$/.test(url.pathname) && !/^\/(oferte-)?agent/.test(url.pathname)) anunturi.add(url.origin + url.pathname);
    else if (url.pathname.replace(/\/\d+\/?$/, "") === cale && /\/\d+\/?$/.test(url.pathname)) pagini.add(url.origin + url.pathname);
  }
  return { anunturi: [...anunturi], pagini: [...pagini] };
}

/** Valoarea de lângă o etichetă din paginile Soft Imobiliar („<span class="label">Zona:</span><span>Copou</span>”). */
function eticheta(html: string, ...nume: string[]): string {
  for (const n of nume) {
    const re = new RegExp(
      `<span[^>]*class="[^"]*label[^"]*"[^>]*>\\s*${n}\\s*:?\\s*</span>\\s*<(?:span|div)[^>]*>([\\s\\S]*?)</(?:span|div)>`,
      "i",
    );
    const m = html.match(re);
    if (m) {
      const v = textDinHtml(m[1]);
      if (v) return v;
    }
  }
  return "";
}

/** Datele structurate (JSON-LD RealEstateListing): prețul și moneda sunt aici cele mai curate. */
function jsonLd(html: string): { price?: string; priceCurrency?: string; name?: string } {
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]);
      const lista = Array.isArray(j) ? j : [j];
      for (const x of lista) {
        if (x && typeof x === "object" && x.offers) {
          const o = Array.isArray(x.offers) ? x.offers[0] : x.offers;
          return { price: String(o?.price ?? ""), priceCurrency: String(o?.priceCurrency ?? ""), name: String(x.name ?? "") };
        }
      }
    } catch {
      /* JSON-LD stricat: trecem la HTML */
    }
  }
  return {};
}

/** Județul pentru un oraș, când site-ul nu-l scrie (Soft Imobiliar afișează doar „Zona, Oraș”). */
export function judetPentruOras(oras: string, judetPreferat = ""): string {
  const so = slugify(oras).replace(/^(municipiul|orasul|oras)-/, "");
  if (!so) return "";
  const potriveste = (o: { slug: string; nume: string }) => o.slug === so || slugify(o.nume) === so;
  const gasite = JUDETE.filter((j) => j.orase.some(potriveste));
  if (gasite.length <= 1) return gasite[0]?.nume ?? "";
  // Același nume în mai multe județe (de la lista completă din SIRUTA sunt multe: Florești, Victoria…):
  // 1. județul știut (al agenției sau din pagină); 2. județul unde localitatea e aleasă de mână (orașele mari);
  // 3. orașul reședință are același nume cu județul (Iași, Cluj…).
  const sp = slugify(judetPreferat).replace(/^judetul-/, "");
  const j =
    gasite.find((x) => sp && (x.slug === sp || slugify(x.nume) === sp)) ??
    (gasite.filter((x) => x.orase.some((o) => o.principal && potriveste(o))).length === 1 ? gasite.find((x) => x.orase.some((o) => o.principal && potriveste(o))) : undefined) ??
    gasite.find((x) => x.slug === so || slugify(x.nume).startsWith(so));
  return j?.nume ?? "";
}

export type OptiuniPagina = {
  /** Lei pentru 1 € (prețurile în lei se convertesc, ca la feed-ul XML). */
  cursEuro?: number | null;
  /** Județul agenției, folosit când nu se poate deduce din oraș. */
  judet?: string;
  /** Orașul agenției: localitățile care nu sunt în lista site-ului (sate din jur) devin zone ale lui. */
  oras?: string;
};

/** O pagină de anunț Soft Imobiliar → rând de import (aceleași câmpuri ca feed-ul XML) + codul din program. */
// Unele site-uri Soft Imobiliar pierd cratima dintre prefix și titlu în pagina anunțului
// („Exclusiv Stil Imobil-Apartament…” în listă devine „Exclusiv Stil ImobilApartament…” în <h1>).
// Separăm doar un cuvânt mic lipit de unul cu majusculă (ambele de cel puțin 3 litere), ca să nu stricăm sigle sau nume.
const TIP_LA_INCEPUT = /^(Apartament|Garsonier|Studio|Cas[aă]|Vil[aă]|Teren|Spa[tț]iu|Birou|Penthouse|Duplex|Hal[aă]|Depozit|Pensiune|Hotel)/;

export function dezlipesteTitlu(titlu: string): string {
  // Înaintea tipului de proprietate punem „ – ” (cratima pierdută), altfel doar un spațiu („StilImobil” → „Stil Imobil”).
  return titlu.replace(/(\p{Ll}{3,})(\p{Lu}\p{Ll}{2,})/gu, (_, a: string, b: string) => (TIP_LA_INCEPUT.test(b) ? `${a} – ${b}` : `${a} ${b}`));
}

export function anuntDinPagina(html: string, url: string, opt: OptiuniPagina = {}): RandFeed | Eroare {
  // Site-urile făcute cu REBS sau ImmoFlux au alt șablon: le citim din datele structurate (src/lib/import-site-crm.ts).
  try {
    const cale = new URL(url).pathname;
    if ((LINK_REBS.test(cale) || LINK_IMMOFLUX.test(cale)) && estePaginaCrm(html)) return anuntDinPaginaCrm(html, url, opt);
    // 23.12.2026: tema WordPress Houzez (cartier-rhm.ro, bisimobiliare.ro).
    if (LINK_HOUZEZ.test(cale) && estePaginaHouzez(html)) return anuntDinPaginaHouzez(html, url, opt);
  } catch {
    /* url invalid: continuă ca înainte */
  }
  // 14.12.2026: al doilea șablon Soft Imobiliar (ex. barbuestate.ro: „be-keyfacts”, „condition-item”).
  if (/class="be-keyfacts"/i.test(html)) return anuntDinPaginaBe(html, url, opt);
  const idUrl = url.match(/-(\d+)\.html(?:$|[?#])/)?.[1] ?? "";
  // Codul afișat („ID: 35592”) e cel din programul agenției (același ca în exportul XML); cel din link poate diferi.
  const externId = (eticheta(html, "ID") || html.match(/data-pid="(\d+)"/)?.[1] || idUrl).replace(/\D/g, "").slice(0, 100);
  if (!externId) return { eroare: "pagina nu are cod de anunț", externId: "" };
  if (!/<h1\b/i.test(html) || !/summary-description|single-property/i.test(html)) {
    return { eroare: "pagina nu e un anunț (șablon necunoscut sau anunț retras)", externId };
  }

  const ld = jsonLd(html);
  const titlu = dezlipesteTitlu(textDinHtml(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "") || decodeaza(ld.name ?? ""));

  // Prețul: JSON-LD, altfel „245,000 EUR” din antet.
  const pretAntet = textDinHtml(html.match(/class="box-price[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");
  let pret = numarFeed(ld.price || pretAntet.replace(/[^\d.,]/g, ""));
  const moneda = (ld.priceCurrency || pretAntet.match(/EUR|RON|LEI|€/i)?.[0] || "EUR").toUpperCase();
  if (pret && /RON|LEI/.test(moneda)) {
    if (!opt.cursEuro) return { eroare: "prețul e în lei și cursul euro nu e disponibil acum", externId };
    pret = pret / opt.cursEuro;
  } else if (!/EUR|€/.test(moneda)) return { eroare: `moneda „${moneda}” nu e acceptată (doar EUR sau RON)`, externId };

  // Tranzacția: din link („…-de-vanzare-…”, „…-de-inchiriat-…”), altfel din calea de navigare sau titlu.
  const firimituri = textDinHtml(html.match(/<ul[^>]*BreadcrumbList[\s\S]*?<\/ul>/i)?.[0] ?? "");
  const tranzactie = potrivire(new URL(url).pathname + " " + firimituri + " " + titlu, TRANZ);

  const tipText = eticheta(html, "Tip");
  const caleTip = new URL(url).pathname.split("-de-")[0];
  const tip = potrivire(tipText || caleTip || titlu, TIP);

  const camereText = eticheta(html, "Camere", "Nr\\.? camere");
  let camere = numarFeed(camereText);
  if (!camere && /garsonier|studio/i.test(caleTip + " " + titlu)) camere = 1;
  const sup = numarFeed(
    eticheta(html, "Suprafață utilă", "Suprafata utila", "Suprafata", "Suprafață", "Suprafață teren", "Suprafata teren", "Suprafață totală", "Suprafata totala").replace(/m\s*p|m2|m²/gi, ""),
  );

  // Localizarea: „Tudor Vladimirescu, Iasi” → zona, oraș; județul nu e scris pe pagină.
  const locatie = textDinHtml(html.match(/<div class="label">\s*Locatie\s*<\/div>\s*<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");
  const parti = locatie.split(",").map((s) => s.trim()).filter(Boolean);
  let oras = parti.length ? parti[parti.length - 1] : "";
  let zona = eticheta(html, "Zona") || (parti.length > 1 ? parti.slice(0, -1).join(", ") : "");
  let judet = judetPentruOras(oras);
  // Satele din jurul orașului („Horpaz”) nu sunt în lista de localități: le punem ca zonă a orașului agenției.
  if (!judet && oras && opt.oras) {
    zona = zona || oras;
    oras = opt.oras;
    judet = judetPentruOras(oras);
  }
  judet = judet || opt.judet || "";

  // Pozele: galeria mare (data-fancybox="gallery"), în ordinea din pagină; miniaturile .png din liste nu.
  const poze: string[] = [];
  const baza = bazaPagina(html, url);
  for (const m of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-fancybox="gallery"/gi)) {
    const u = absolut(m[1], baza);
    if (/^https:\/\//i.test(u) && /\.(jpe?g|webp)(\?|$)/i.test(u) && !poze.includes(u)) poze.push(u);
    if (poze.length >= 30) break;
  }
  if (!poze.length) {
    const og = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i)?.[1];
    if (og && /^https:\/\//i.test(og)) poze.push(decodeaza(og));
  }

  const descriereHtml = html.match(/id="summary-description"[^>]*>([\s\S]*?)<\/div>\s*(?:<a[^>]*see-more|<\/div>)/i)?.[1] ?? "";

  return {
    externId,
    rand: {
      titlu,
      descriere: textDinHtml(descriereHtml),
      tip,
      tranzactie,
      pret: pret ? String(Math.round(pret)) : "",
      suprafata: sup ? String(Math.round(sup)) : "",
      camere: camere ? String(Math.round(camere)) : "",
      judet,
      oras,
      zona,
      poze: poze.join(" "),
      moneda: pret && /RON|LEI/.test(moneda) ? "RON" : "EUR",
      // Caracteristicile din lista de detalii (când pagina le are); se citesc liber în caracteristiciDinRand.
      ...Object.fromEntries(
        Object.entries({
          etaj: eticheta(html, "Etaj"),
          etajeTotal: eticheta(html, "Regim (?:de )?(?:î|i)n(?:ă|a)l(?:ț|t)ime", "Nr\\.? etaje", "Nr\\.? niveluri"),
          anConstructie: eticheta(html, "An(?:ul)? construc(?:ț|t)i(?:e|ei)", "An construc(?:ț|t)ie"),
          clasaEnergetica: eticheta(html, "Clas(?:a|ă) energetic(?:a|ă)", "Certificat energetic"),
          bai: eticheta(html, "B(?:ă|a)i", "Nr\\.? b(?:ă|a)i", "Grupuri sanitare"),
          balcon: eticheta(html, "Balcon", "Balcoane", "Nr\\.? balcoane"),
          incalzire: eticheta(html, "(?:Î|I)nc(?:ă|a)lzire", "Sistem (?:de )?(?:î|i)nc(?:ă|a)lzire"),
          mobilare: eticheta(html, "Mobilare", "Mobilat"),
          aerConditionat: eticheta(html, "Aer condi(?:ț|t)ionat"),
          suprafataTotala: eticheta(html, "Suprafa(?:ț|t)(?:ă|a) total(?:ă|a)", "Suprafa(?:ț|t)(?:ă|a) construit(?:ă|a)").replace(/m\s*p|m2|m²/gi, ""),
          compartimentare: eticheta(html, "Compartimentare"),
        }).filter(([, v]) => v),
      ),
    },
  };
}

/** robots.txt: e permisă calea pentru roboții noștri? (grupul „CheiaMeaBot” sau „*”; cea mai lungă regulă câștigă). */
export function robotsPermite(robots: string, cale: string, agent = "CheiaMeaBot"): boolean {
  type Regula = { permis: boolean; cale: string };
  const grupuri: { agenti: string[]; reguli: Regula[] }[] = [];
  let curent: { agenti: string[]; reguli: Regula[] } | null = null;
  for (const linie of robots.split(/\r?\n/)) {
    const [k, ...rest] = linie.replace(/#.*/, "").split(":");
    const v = rest.join(":").trim();
    const cheie = k.trim().toLowerCase();
    if (cheie === "user-agent") {
      if (!curent || curent.reguli.length) grupuri.push((curent = { agenti: [], reguli: [] }));
      curent.agenti.push(v.toLowerCase());
    } else if ((cheie === "allow" || cheie === "disallow") && curent) {
      if (v) curent.reguli.push({ permis: cheie === "allow", cale: v });
    }
  }
  const grup = grupuri.find((g) => g.agenti.some((a) => a !== "*" && agent.toLowerCase().includes(a))) ?? grupuri.find((g) => g.agenti.includes("*"));
  if (!grup) return true;
  const potrivite = grup.reguli.filter((r) => {
    const re = new RegExp("^" + r.cale.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    return re.test(cale);
  });
  if (!potrivite.length) return true;
  potrivite.sort((a, b) => b.cale.length - a.cale.length || Number(b.permis) - Number(a.permis));
  return potrivite[0].permis;
}

/** Linkul unei pagini de anunț de pe site-ul agenției („…-de-vanzare-…-35590.html”), nu o listă sau o pagină de agent. */
export function esteLinkAnuntAgentie(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    if (LINK_REBS.test(u.pathname) || LINK_IMMOFLUX.test(u.pathname) || LINK_HOUZEZ.test(u.pathname)) return true;
    return /^\/[a-z0-9-]+-\d+\.html$/i.test(u.pathname) && !/^\/(oferte-)?agent/i.test(u.pathname);
  } catch {
    return false;
  }
}

/**
 * Pagina a dispărut: 404/410 sau redirecționare spre altceva decât un anunț (de obicei lista de anunțuri).
 * Folosit la importul din link (mesaj de anunț inactiv) și, mai târziu, la retragerea automată.
 */
export function paginaDisparuta(cerut: URL, final: URL, status: number): boolean {
  if (status === 404 || status === 410) return true;
  return final.pathname !== cerut.pathname && !esteLinkAnuntAgentie(final.toString());
}

/** Rândul citit din pagină → valorile formularului „Adaugă anunț” (județul și orașul ca în lista site-ului, adică slug). */
export function valoriFormular(rand: Record<string, string>, acum = new Date()): Record<string, string> {
  const tipRand = rand.tip ?? "";
  const car = { ...caracteristiciDinDescriere(rand.descriere ?? "", tipRand, acum), ...caracteristiciDinRand(rand, tipRand, acum) };
  // Starea lipsă: o precompletăm doar când reiese sigur din date (clădire nouă după an); altfel rămâne goală.
  const stare = stareDedusa(car, acum);
  if (!car.stare && stare && areCamp(tipRand, "stare")) car.stare = stare;
  const sj = slugify(rand.judet ?? "").replace(/^judetul-/, "");
  const j = JUDETE.find((x) => x.slug === sj || slugify(x.nume) === sj);
  const so = slugify(rand.oras ?? "").replace(/^(municipiul|orasul|oras)-/, "");
  const o = j?.orase.find((x) => x.slug === so || slugify(x.nume) === so);
  const v: Record<string, string> = {
    titlu: (rand.titlu ?? "").slice(0, 120),
    descriere: (rand.descriere ?? "").slice(0, 5000),
    pret: rand.pret ?? "",
    suprafata: rand.suprafata ?? "",
    camere: rand.camere ?? "",
    tip: rand.tip ?? "",
    tranzactie: rand.tranzactie ?? "",
    judet: j?.slug ?? "",
    oras: o ? o.slug : "",
    zona: (rand.zona ?? "").slice(0, 80),
    // Caracteristicile: din detaliile paginii, iar ce lipsește din descriere; agenția le verifică înainte de publicare.
    ...valoriCaracteristici(car),
  };
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x));
}

const faraWww = (h: string) => h.toLowerCase().replace(/^www\./, "");

/**
 * Pozele unui anunț importat din link: doar https, de pe același site ca anunțul (sau CDN-ul REBS/ImmoFlux), JPG/JPEG/WebP, fără dubluri, cel mult `max`.
 * Se aplică și la publicare, pe lista trimisă din formular (agenția a putut scoate sau reordona poze, nu adăuga altele).
 */
export function pozeDinSite(urls: string[], sursa: string, max: number): string[] {
  let host: string;
  try {
    host = faraWww(new URL(sursa).hostname);
  } catch {
    return [];
  }
  const out: string[] = [];
  for (const raw of urls) {
    try {
      const u = new URL(raw.trim());
      // Același site ca anunțul sau CDN-ul de poze al programului agenției (REBS, ImmoFlux).
      const cdn = CDN_POZE.includes(u.hostname.toLowerCase());
      if (u.protocol !== "https:" || u.username || u.password || (faraWww(u.hostname) !== host && !cdn)) continue;
      if (!/\.(jpe?g|webp)$/i.test(u.pathname)) continue;
      const s = u.toString();
      if (!out.includes(s)) out.push(s);
    } catch {
      /* link invalid */
    }
    if (out.length >= max) break;
  }
  return out;
}

// ── Actualizarea periodică a anunțurilor importate din link (src/lib/actualizare-site.ts) ──

export type Verificare = { tip: "ok"; externId: string; rand: Record<string, string> } | { tip: "disparut" } | { tip: "eroare"; motiv: string };
export type Decizie = "actualizeaza" | "retrage" | "noteaza-disparut" | "nimic";

/** La a câta lipsă la rând a paginii retragem anunțul. */
export const LIPSURI_PANA_LA_RETRAGERE = 2;
/** Peste acest procent de eșecuri la o agenție într-o rulare nu retragem nimic (site căzut, șablon schimbat). */
export const PRAG_ESECURI = 0.3;
/** Pragul se aplică de la atâtea anunțuri verificate la agenție; sub el ajunge regula „de 2 ori la rând”. */
export const MIN_PENTRU_PRAG = 5;

/**
 * Ce facem cu fiecare anunț după verificarea paginilor. Site-ul care nu răspunde nu schimbă nimic;
 * pagina dispărută se retrage abia a doua oară la rând și doar dacă agenția nu are prea multe eșecuri în rularea asta.
 */
export function decizii(lista: { anuntId: number; proprietarId: string; lipsuriInainte: number; v: Verificare }[]): Map<number, Decizie> {
  const peAgentie = new Map<string, { total: number; esecuri: number }>();
  for (const x of lista) {
    const a = peAgentie.get(x.proprietarId) ?? { total: 0, esecuri: 0 };
    a.total++;
    if (x.v.tip !== "ok") a.esecuri++;
    peAgentie.set(x.proprietarId, a);
  }
  const rez = new Map<number, Decizie>();
  for (const x of lista) {
    const a = peAgentie.get(x.proprietarId)!;
    const protejat = a.total >= MIN_PENTRU_PRAG && a.esecuri / a.total > PRAG_ESECURI;
    if (x.v.tip === "ok") rez.set(x.anuntId, "actualizeaza");
    else if (x.v.tip === "eroare" || protejat) rez.set(x.anuntId, "nimic");
    else rez.set(x.anuntId, x.lipsuriInainte + 1 >= LIPSURI_PANA_LA_RETRAGERE ? "retrage" : "noteaza-disparut");
  }
  return rez;
}

/**
 * Pozele de schimbat, față de galeria văzută la verificarea anterioară (`anterioare`):
 * - prima verificare (anterioare = null) sau galerie neschimbată → nimic;
 * - pozele preluate de pe site care nu mai sunt în galerie ies;
 * - intră doar pozele apărute nou pe site (nu și cele scoase de agenție la import), fără să trecem de max.
 * Pozele puse de mână rămân.
 */
export function diferentaPoze(
  existente: { id: number; sursaUrl: string | null }[],
  anterioare: string[] | null,
  noi: string[],
  max: number,
): { deSters: number[]; deAdaugat: string[] } {
  const nimic = { deSters: [], deAdaugat: [] };
  if (!anterioare) return nimic;
  const set = new Set(noi);
  const inainte = new Set(anterioare);
  if (set.size === inainte.size && [...set].every((u) => inainte.has(u))) return nimic;
  const deSters = existente.filter((p) => p.sursaUrl && !set.has(p.sursaUrl)).map((p) => p.id);
  const avem = new Set(existente.map((p) => p.sursaUrl).filter(Boolean));
  const locuri = Math.max(0, max - (existente.length - deSters.length));
  const deAdaugat = noi.filter((u) => !inainte.has(u) && !avem.has(u)).slice(0, locuri);
  return { deSters, deAdaugat };
}

/** Valoarea unui rând „<span>Etichetă: </span> <span class="value">…</span>” (șablonul „be”). */
function conditie(html: string, ...nume: string[]): string {
  for (const n of nume) {
    const m = html.match(new RegExp(`<span>\\s*${n}\\s*:\\s*</span>\\s*<span class="value">([\\s\\S]*?)</span>`, "i"));
    if (m) {
      const v = textDinHtml(m[1]);
      if (v) return v;
    }
  }
  return "";
}
const faptCheie = (html: string, n: string) => textDinHtml(html.match(new RegExp(`${n}\\s*:\\s*<b>([^<]+)</b>`, "i"))?.[1] ?? "");

/** Șablonul Soft Imobiliar „be” (barbuestate.ro): preț în „price-num”, caracteristici în „condition-item”, poze în images/propertiessite. */
export function anuntDinPaginaBe(html: string, url: string, opt: OptiuniPagina = {}): RandFeed | Eroare {
  const externId = url.match(/-(\d+)\.html(?:$|[?#])/)?.[1] ?? "";
  if (!externId) return { eroare: "pagina nu are cod de anunț", externId: "" };
  if (!/<h1\b/i.test(html)) return { eroare: "pagina nu e un anunț (șablon necunoscut sau anunț retras)", externId };
  const status = faptCheie(html, "Status");
  // Vândut / închiriat / rezervat: pentru noi anunțul nu mai e activ (actualizarea îl retrage ca dispărut).
  if (status && !/disponibil/i.test(status)) return { eroare: `pagina nu e un anunț activ (${status.toLowerCase()})`, externId };

  const titlu = dezlipesteTitlu(textDinHtml(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ""));
  const pretText = textDinHtml(html.match(/class="price-num"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "");
  const moneda = (pretText.match(/EUR|RON|LEI|€/i)?.[0] || "EUR").toUpperCase();
  let pret = numarFeed(pretText.replace(/[^\d.,]/g, ""));
  if (pret && /RON|LEI/.test(moneda)) {
    if (!opt.cursEuro) return { eroare: "prețul e în lei și cursul euro nu e disponibil acum", externId };
    pret = pret / opt.cursEuro;
  } else if (!/EUR|€/.test(moneda)) return { eroare: `moneda „${moneda}” nu e acceptată (doar EUR sau RON)`, externId };

  const cale = new URL(url).pathname;
  const tranzactie = potrivire(cale + " " + titlu, TRANZ);
  const caleTip = cale.split("-de-")[0].replace(/^\//, "");
  const tip = /^hala/i.test(caleTip) ? "hala" : /^spatiu-industrial|^depozit/i.test(caleTip) ? "depozit" : potrivire(caleTip.replace(/-/g, " ") || titlu, TIP);

  let camere = numarFeed(conditie(html, "Camere"));
  if (!camere && /garsonier|studio/i.test(caleTip + " " + titlu)) camere = 1;
  const sup = numarFeed(conditie(html, "Suprafata utila", "Suprafață utilă", "Suprafata Teren", "Suprafață teren", "Suprafata").replace(/m\s*p|m2|m²/gi, ""));

  // „Zonă: Central, Timisoara” → zona, oraș.
  const parti = faptCheie(html, "Zon(?:ă|a)").split(",").map((x) => x.trim()).filter(Boolean);
  let oras = parti.length > 1 ? parti[parti.length - 1] : parti[0] ?? "";
  let zona = conditie(html, "Zona") || (parti.length > 1 ? parti.slice(0, -1).join(", ") : "");
  if (zona === oras) zona = "";
  let judet = judetPentruOras(oras, opt.judet);
  if (!judet && oras && opt.oras) {
    zona = zona || oras;
    oras = opt.oras;
    judet = judetPentruOras(oras, opt.judet);
  }
  judet = judet || opt.judet || "";

  const baza = bazaPagina(html, url);
  const poze: string[] = [];
  for (const m of html.matchAll(/(?:src|href)="([^"]*images\/propertiessite\/[^"]+\.(?:jpe?g|png|webp))"/gi)) {
    const u = absolut(m[1], baza);
    if (/^https:\/\//i.test(u) && !poze.includes(u)) poze.push(u);
    if (poze.length >= 30) break;
  }
  const descriere = textDinHtml(html.match(/class="row description"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i)?.[1] ?? "").replace(/^Descriere\s*/i, "");
  const supTot = faptCheie(html, "Suprafa(?:ț|t)(?:ă|a) construit(?:ă|a)").replace(/m\s*p|m2|m²/gi, "").trim();

  return {
    externId,
    rand: {
      titlu,
      descriere,
      tip,
      tranzactie,
      pret: pret ? String(Math.round(pret)) : "",
      suprafata: sup ? String(Math.round(sup)) : "",
      camere: camere ? String(Math.round(camere)) : "",
      judet,
      oras,
      zona,
      poze: poze.join(" "),
      moneda: pret && /RON|LEI/.test(moneda) ? "RON" : "EUR",
      ...Object.fromEntries(
        Object.entries({
          etaj: conditie(html, "Etaj"),
          bai: conditie(html, "B(?:ă|a)i"),
          compartimentare: conditie(html, "Compartimentare"),
          anConstructie: conditie(html, "An(?:ul)? construc(?:ț|t)ie"),
          suprafataTotala: supTot,
        }).filter(([, v]) => v),
      ),
    },
  };
}
