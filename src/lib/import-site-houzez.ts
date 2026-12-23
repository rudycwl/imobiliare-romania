// 23.12.2026 (Rudy: „OCUPA-TE”): site-urile de agenție făcute cu tema WordPress Houzez (ex. cartier-rhm.ro, bisimobiliare.ro).
// Pagina anunțului e /proprietate/<slug>/ (sau /property/<slug>/). Citim aceleași câmpuri ca importul din 23.12
// (backup-nas/CheiaMea/import-2026-12-23/houzez2.py), ca recitirea la 3 ore să păstreze ce s-a importat.
import type { RandFeed } from "./feed-xml";
import { decodeaza, textDinHtml } from "./import-site-softimobiliar";

type Eroare = { eroare: string; externId: string };

export const LINK_HOUZEZ = /^\/(?:proprietate|property)\/[a-z0-9%-]+\/?$/i;

/** Pagina e făcută cu Houzez (după numele temei sau după blocurile ei). */
export const estePaginaHouzez = (html: string) => /houzez/i.test(html) && /property-description-wrap|listing-slider|property-detail-wrap/i.test(html);

const ID_LIPSA = "pagina nu are cod de anunț";

/** „€156,000” → 156000; „45 mp” → 45; „1.250,50” → 1250.5. */
export function numarHouzez(v: string): number | null {
  let s = (v || "").replace(/[^\d.,]/g, "");
  if (!s) return null;
  if (/[.,]\d{3}(?:\D|$)/.test(s) && !/[.,]\d{1,2}$/.test(s)) s = s.replace(/[.,]/g, "");
  else s = s.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Perechile „<strong>Eticheta</strong><span>valoare</span>” din blocurile Detalii și Adresă. */
function campuri(html: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const [, a, b] of html.matchAll(/<strong>([^<]{1,40})<\/strong>\s*<span>([^<]{1,160})<\/span>/g)) {
    const k = decodeaza(a).replace(/[:\s]+$/, "").trim();
    if (!m.has(k)) m.set(k, decodeaza(b).trim());
  }
  return m;
}

/** Doar pozele anunțului: blocul galeriei (listing-slider), mărimea originală, fără logo și fără „anunțuri similare”. */
export function pozeHouzez(html: string): string[] {
  const i0 = html.indexOf("listing-slider");
  if (i0 < 0) return [];
  const capete = [html.indexOf('class="rounded"', i0), html.indexOf("property-description-wrap", i0), html.indexOf("similar-property", i0)].filter((x) => x > i0);
  const bloc = html.slice(i0, capete.length ? Math.min(...capete) : html.length);
  const poze: string[] = [];
  const vazute = new Set<string>();
  for (const [u] of bloc.matchAll(/https:\/\/[^"\s'()]+\/wp-content\/uploads\/[^"\s'()]+?\.(?:jpe?g|png|webp)/gi)) {
    const p = u.replace(/-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp))$/i, "$1");
    const cheie = p.replace(/^https:\/\/(?:www\.)?/i, "");
    if (/logo/i.test(p) || vazute.has(cheie)) continue;
    vazute.add(cheie);
    poze.push(p);
  }
  return poze;
}

/** „Dumbrăvița, Timișoara” → „Dumbrăvița”; județul scris greșit (ex. „lugoj”) → județul agenției. */
function localizare(oras: string, judet: string, opt: { judet?: string; oras?: string }) {
  const o = (oras.split(",")[0] || "").trim();
  const jCurat = judet.split(",")[0].trim();
  const j = !jCurat || jCurat.toLowerCase() === o.toLowerCase() ? opt.judet ?? "" : jCurat;
  return { oras: o || opt.oras || "", judet: j };
}

/** A doua versiune Houzez (ex. bisimobiliare.ro): fără perechi strong/span; citim textul paginii, eticheta lângă valoare. */
function campuriDinText(html: string): Map<string, string> {
  const tx = decodeaza(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, "\n"));
  let L = tx.split("\n").map((l) => l.trim()).filter(Boolean);
  const ePret = (l: string) => /^(?:[\d.,]+\s*€|€\s*[\d.,]+)$/.test(l);
  const st0 = Math.max(0, L.findIndex(ePret));
  const fin = L.findIndex((l, i) => i >= st0 && l === "Anunțuri similare");
  L = L.slice(Math.max(0, st0 - 3), fin > 0 ? fin : L.length);
  const dupa = (e: string) => (L.indexOf(e) >= 0 && L.indexOf(e) + 1 < L.length ? L[L.indexOf(e) + 1] : "");
  const inainte = (e: string) => (L.indexOf(e) > 0 ? L[L.indexOf(e) - 1] : "");
  const m = new Map<string, string>();
  const pune = (k: string, v: string) => v && m.set(k, v);
  pune("Preț", L.find(ePret) ?? "");
  pune("Status Proprietate", L.find((l) => ["De vânzare", "De închiriat", "Vândut", "Închiriat", "Rezervat"].includes(l)) ?? "");
  pune("Tip Proprietate", inainte("Tip de proprietate"));
  pune("Suprafață Proprietate", inainte("Area Size") || inainte("Suprafață"));
  pune("Camere", inainte("Camere") || inainte("Dormitoare"));
  pune("Oraș", dupa("Oraș:"));
  pune("Județ", dupa("Judeţ:") || dupa("Județ:"));
  pune("Zonă", dupa("Zonă:"));
  pune("ID Proprietate", dupa("ID-ul proprietății:"));
  if (L.includes("Descriere") && L.includes("Adresă")) pune("_descriere", L.slice(L.indexOf("Descriere") + 1, L.indexOf("Adresă")).join(" "));
  return m;
}

export function anuntDinPaginaHouzez(html: string, url: string, opt: { cursEuro?: number | null; judet?: string; oras?: string } = {}): RandFeed | Eroare {
  let f = campuri(html);
  if (!f.get("Preț")) f = campuriDinText(html);
  const slug = new URL(url).pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  const externId = (f.get("ID Proprietate") || f.get("ID-ul proprietății") || f.get("Property ID") || slug).replace(/[^\w-]/g, "").slice(0, 100);
  if (!externId) return { eroare: ID_LIPSA, externId: "" };

  const titluBrut = decodeaza(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  const titlu = titluBrut.replace(/\s+[-–|]\s+[^-–|]+$/, "").trim();
  if (!titlu || /nu am găsit|page not found|pagina nu a fost găsită/i.test(titluBrut)) return { eroare: "pagina nu e un anunț (anunț retras)", externId };
  if (!f.get("Preț") && !/property-description-wrap/i.test(html)) return { eroare: "pagina nu e un anunț (șablon necunoscut)", externId };

  const status = (f.get("Status Proprietate") || f.get("Property Status") || "").toLowerCase();
  if (/^(v[aâ]ndut|[iî]nchiriat|rezervat|sold|rented)/.test(status) || /\b(v[aâ]ndut|rezervat)\b/i.test(titlu)) {
    return { eroare: `pagina nu e un anunț activ (${status || "vândut"})`, externId };
  }
  const tranzactie = /chiri|închiri|inchiri|rent/.test(status + " " + titlu.toLowerCase()) ? "inchiriere" : "vanzare";

  const pretText = f.get("Preț") || f.get("Price") || "";
  let pret = numarHouzez(pretText);
  if (pret && /lei|ron/i.test(pretText)) {
    if (!opt.cursEuro) return { eroare: "prețul e în lei și cursul euro nu e disponibil acum", externId };
    pret = pret / opt.cursEuro;
  }
  const suprafata = numarHouzez(f.get("Suprafață Proprietate") || f.get("Suprafață") || f.get("Suprafață Teren") || f.get("Property Size") || "");
  const tipText = `${f.get("Tip Proprietate") || f.get("Property Type") || ""} ${titlu}`;
  const camere = numarHouzez(f.get("Camere") || f.get("Rooms") || "") || numarHouzez(tipText.match(/(\d+)\s*camer/i)?.[1] ?? "");
  const loc = localizare(f.get("Oraș") || f.get("City") || "", f.get("Județ") || f.get("State") || "", opt);

  const d = html.match(/id="property-description-wrap"[\s\S]*?<div class="block-content-wrap">([\s\S]*?)<\/div>\s*<\/div>/i)?.[1] ?? "";
  const descriere = (f.get("_descriere") || textDinHtml(d)).replace(/\u200b/g, "").replace(/^[>\s]+/, "").slice(0, 5000);

  return {
    externId,
    rand: {
      titlu: titlu.slice(0, 150),
      descriere,
      tip: tipText,
      tranzactie,
      pret: pret ? String(Math.round(pret)) : "",
      suprafata: suprafata ? String(Math.round(suprafata)) : "",
      camere: camere ? String(Math.round(camere)) : "",
      judet: loc.judet,
      oras: loc.oras,
      zona: f.get("Zonă") || f.get("Cartier") || "",
      poze: pozeHouzez(html).slice(0, 30).join(" "),
      moneda: "EUR",
    },
  };
}
