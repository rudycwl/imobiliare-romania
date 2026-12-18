/**
 * Import din linkul anunțului de pe site-urile agențiilor făcute cu REBS (crmrebs) și ImmoFlux.
 * Rudy, 08.12.2026: „Îmi dai OK să extind importul prin link și la site-urile făcute cu REBS și ImmoFlux? ok!”
 * Din 191 de site-uri de agenții din lista de outreach: ~37 REBS, ~31 ImmoFlux, ~36 Soft Imobiliar.
 * Citim datele structurate (schema.org JSON-LD) pe care le pun chiar site-urile, plus lista „Caracteristici” (ImmoFlux).
 */
import type { RandFeed } from "./feed-xml";
import { numarFeed, potrivire, TIP, TRANZ } from "./feed-xml";
import { decodeaza, judetPentruOras, textDinHtml } from "./import-site-softimobiliar";
import { satDinCoada, uatPentruSat } from "./sate";
import { slugify } from "./etichete";
import { JUDETE } from "./geo";

type Eroare = { eroare: string; externId: string };

/** Site-uri de agenții recunoscute după forma linkului de anunț. */
export const LINK_REBS = /^\/[a-z0-9-]+-cp(\d+)\/?$/i;
export const LINK_IMMOFLUX = /^\/[a-z0-9-]+-de-(?:vanzare|inchiriat)-[a-z0-9-]+-(\d+)\/?$/i;

/** CDN-urile de poze ale celor două programe (pozele nu stau pe domeniul agenției). */
export const CDN_POZE = ["media.crmrebs.com", "thumb.rebs-site-builder.com", "fluxcdn.immoflux.ro"];

export const estePaginaCrm = (html: string) => /crmrebs|rebs-site-builder|immoflux/i.test(html);

type Obiect = Record<string, unknown>;
const tipuri = (o: Obiect) => ([] as unknown[]).concat(o["@type"] ?? []).map(String);

/** Toate obiectele JSON-LD din pagină (inclusiv cele din @graph). */
function obiecteJsonLd(html: string): Obiect[] {
  const out: Obiect[] = [];
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const d = JSON.parse(m[1]);
      for (const x of ([] as unknown[]).concat(d)) {
        if (x && typeof x === "object") {
          out.push(x as Obiect);
          const g = (x as Obiect)["@graph"];
          if (Array.isArray(g)) out.push(...(g.filter((y) => y && typeof y === "object") as Obiect[]));
        }
      }
    } catch {
      /* JSON-LD stricat: îl ignorăm */
    }
  }
  return out;
}

const s = (v: unknown) => (v === null || v === undefined ? "" : decodeaza(String(v)).trim());
const valoare = (v: unknown): string => (v && typeof v === "object" ? s((v as Obiect).value) : s(v));

/** „S. utila: | 51.80 mp” din lista de caracteristici ImmoFlux (și orice listă „Eticheta: valoare”). */
function caracteristica(text: string, ...etichete: string[]): string {
  for (const e of etichete) {
    // „Etichetă: valoare” (ImmoFlux) sau eticheta și valoarea pe rânduri separate (REBS).
    const m = text.match(new RegExp(`(?:^|\\n)\\s*${e}\\s*(?::[ \\t]*\\n?|\\n)\\s*([^\\n]+)`, "i"));
    if (m?.[1]?.trim()) return m[1].trim();
  }
  return "";
}

/** Orașul din coada linkului: „…-de-vanzare-tomis-nord-constanta-3586” → zona „tomis nord”, orașul „constanta”. */
function locDinLink(cale: string): { oras: string; zona: string } {
  const dupa = cale.replace(/\/$/, "").split(/-de-(?:vanzare|inchiriat)-/i)[1]?.replace(/-(?:cp)?\d+$/i, "") ?? "";
  const cuv = dupa.split("-").filter(Boolean);
  if (cuv.at(-1) === "bucuresti") return { oras: "bucuresti", zona: cuv.slice(0, -1).join(" ") };
  for (let n = Math.min(3, cuv.length); n >= 1; n--) {
    const oras = cuv.slice(-n).join(" ");
    if (judetPentruOras(oras)) return { oras, zona: cuv.slice(0, -n).join(" ") };
  }
  return { oras: "", zona: cuv.join(" ") };
}

/** Pozele cu sigla agenției din galeria ImmoFlux (fișierele „wp_…”), în ordinea galeriei, câte o mărime pe poză. */
export function pozeCuSiglaImmoflux(html: string, idCrm: string): string[] {
  const re = new RegExp(`https://fluxcdn\\.immoflux\\.ro/a/[0-9a-f]+/resize/(\\d+)x\\d+/sites/\\d+/proprietati/${idCrm}/(wp_[^"' )/]+?\\.(?:jpe?g|webp))`, "gi");
  const alese = new Map<string, { url: string; latime: number }>();
  for (const m of html.matchAll(re)) {
    const latime = Number(m[1]);
    const cur = alese.get(m[2]);
    if (!cur || Math.abs(latime - 1024) < Math.abs(cur.latime - 1024)) alese.set(m[2], { url: m[0], latime });
  }
  return [...alese.values()].map((p) => p.url);
}

/** Descrierea din pagină, când JSON-LD-ul ImmoFlux e stricat (anunțurile fără poze: lipsește o acoladă). */
function descriereImmoflux(html: string): string {
  const b = html.match(/class="property-show-description"[\s\S]*?class="text-content[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1];
  return b ? textDinHtml(b).trim() : "";
}

/** Agentul din caseta de contact a anunțului ImmoFlux („agent-show-short-side-…”). Fără casetă: gol (telefonul din antet e al agenției). */
export function agentImmoflux(html: string): { agent: string; telefonAgent: string } {
  const i = html.search(/class="agent-show-short-side-title"/i);
  if (i < 0) return { agent: "", telefonAgent: "" };
  const caseta = html.slice(i, i + 4000);
  return {
    agent: textDinHtml(caseta.match(/^class="[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "").trim(),
    telefonAgent: caseta.match(/<a\b[^>]*href="tel:([^"]+)"[^>]*class="agent-show-short-side-phone"/i)?.[1] ?? "",
  };
}

/** O pagină de anunț REBS sau ImmoFlux → rând de import (aceleași câmpuri ca la Soft Imobiliar). */
export function anuntDinPaginaCrm(html: string, url: string, opt: { cursEuro?: number | null; judet?: string; oras?: string } = {}): RandFeed | Eroare {
  const cale = new URL(url).pathname;
  const ob = obiecteJsonLd(html);
  const listare = ob.find((o) => tipuri(o).some((t) => /RealEstateListing|Apartment|House|SingleFamilyResidence|Accommodation|Residence/.test(t)) && (o.offers || o.name));
  const oferta =
    (listare?.offers && typeof listare.offers === "object" ? (listare.offers as Obiect) : undefined) ??
    ob.find((o) => tipuri(o).includes("Offer") && o.itemOffered);
  const bun = (oferta?.itemOffered as Obiect | undefined) ?? listare ?? {};
  const text = textDinHtml(html.match(/<body\b[\s\S]*$/i)?.[0] ?? html);

  const idCrm = cale.match(LINK_REBS)?.[1] ?? cale.match(LINK_IMMOFLUX)?.[1] ?? "";
  const externId = (caracteristica(text, "ID") || idCrm).replace(/[^\w-]/g, "").slice(0, 100);
  if (!externId) return { eroare: "pagina nu are cod de anunț", externId: "" };

  const titlu = s(bun.name) || textDinHtml(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "");
  if (!titlu) return { eroare: "pagina nu e un anunț (șablon necunoscut sau anunț retras)", externId };

  // Prețul: din JSON-LD, altfel din antetul anunțului ImmoFlux („<span class="property-show-price"> 187.500€</span>”).
  // Nu luăm itemprop="price" de pe pagină: e și la anunțurile „similare” de dedesubt.
  const antet = html.match(/class="property-show-price[^"]*"[^>]*>\s*([\d.,\s]+)\s*(€|EUR|euro|lei|RON)/i);
  let pret = numarFeed(s(oferta?.price) || antet?.[1] || "");
  const moneda = (s(oferta?.priceCurrency) || (antet ? (/lei|ron/i.test(antet[2]) ? "RON" : "EUR") : "EUR")).toUpperCase();
  if (pret && /RON|LEI/.test(moneda)) {
    if (!opt.cursEuro) return { eroare: "prețul e în lei și cursul euro nu e disponibil acum", externId };
    pret = pret / opt.cursEuro;
  } else if (!/EUR/.test(moneda)) return { eroare: `moneda „${moneda}” nu e acceptată (doar EUR sau RON)`, externId };

  // Linkul spune sigur ce e: titlul „Casă ideală pentru locuit sau închiriat” făcea din vânzare o închiriere (vanzarialba.ro, 18.12.2026).
  const dinCaleTranz = cale.match(/-de-(vanzare|inchiriat)(?=-|\/|$)/i)?.[1];
  const functie = s(oferta?.businessFunction);
  const tranzactie = /LeaseOut/i.test(functie) ? "inchiriere" : /Sell/i.test(functie) ? "vanzare" : potrivire(dinCaleTranz ?? cale + " " + titlu, TRANZ);
  // Tipul: întâi din link („/casa-vila-…”, „/spatiu-comercial-…”), apoi din titlu.
  const caleTip = cale.split("-de-")[0];
  const dinCale = potrivire(caleTip, TIP);
  const tip = TIP.some(([, t]) => t === dinCale) ? dinCale : potrivire(titlu, TIP);

  let camere = numarFeed(s(bun.numberOfRooms) || caracteristica(text, "Nr\\. camere", "Camere"));
  if (!camere && /garsonier|studio/i.test(caleTip + " " + titlu)) camere = 1;
  const sup = numarFeed(
    (valoare(bun.floorSize) || caracteristica(text, "S\\. utila", "Suprafata utila", "Suprafață utilă", "S\\. construita", "Suprafață construită", "Suprafata teren", "Suprafață teren", "S\\. teren", "Suprafata", "Suprafață")).replace(/m\s*p|m2|m²|mp/gi, ""),
  );

  // Localizarea: address din JSON-LD (REBS), altfel coada linkului (ImmoFlux); județul din oraș, altfel al agenției.
  const adresa = (bun.address ?? listare?.address) as Obiect | undefined;
  const dinLink = locDinLink(cale);
  const regiune = s(adresa?.addressRegion);
  let oras = s(adresa?.addressLocality) || dinLink.oras;
  // „Zona:” doar cu două puncte (fără ele, „Zona” e des titlul unei secțiuni, nu valoarea).
  let zona = text.match(/(?:^|\n)\s*(?:Zona|Cartier)\s*:\s*([^\n]{2,60})/i)?.[1]?.trim() || dinLink.zona;
  // Un sat (ImmoFlux scrie des doar satul: „…-de-vanzare-sannicoara-7826”): anunțul merge la comuna lui, satul e zona.
  const judetStiut = regiune || opt.judet || "";
  // Și când numele e al unei comune din alt județ (Rășca e sat în Cluj și comună în Suceava): satul din județul știut are întâietate.
  const judetGasit = judetPentruOras(oras, judetStiut);
  if (judetStiut && (!judetGasit || slugify(judetGasit) !== slugify(judetStiut))) {
    const sat = (oras ? uatPentruSat(judetStiut, oras) : null) ?? satDinCoada(judetStiut, [dinLink.zona, oras].filter(Boolean).join(" "));
    if (sat) {
      if (!zona || zona === dinLink.zona || slugify(zona) === slugify(sat.sat)) zona = sat.sat;
      oras = sat.numeOras;
    }
  }
  // Fără județ în pagină, orașul vine doar din link: o comună mică din alt județ decât al agenției e mai des
  // un sat/loc cu același nume de lângă agenție (Rășca, Cluj ≠ comuna Rașca, Suceava). Nu ghicim: rămâne de completat.
  if (!regiune && opt.judet && oras) {
    const jg = judetPentruOras(oras, judetStiut);
    const jo = JUDETE.find((x) => x.nume === jg);
    const o = jo?.orase.find((x) => slugify(x.nume) === slugify(oras) || x.slug === slugify(oras));
    if (jo && slugify(jg) !== slugify(opt.judet) && o && !o.principal && o.tip === "comuna") {
      zona = [zona, oras].filter(Boolean).join(", ");
      oras = "";
    }
  }
  let judet = judetPentruOras(oras, judetStiut);
  // București: site-urile scriu „Bucuresti”, la noi orașele sunt sectoarele; sectorul îl alege agenția în formular.
  if (!judet && /^bucure[sș]ti$/i.test(oras) || /^bucure[sș]ti$/i.test(regiune)) {
    judet = "București";
    if (!/^sector/i.test(oras)) { zona = zona || ""; oras = ""; }
  } else if (!judet && oras) {
    // Satele și comunele din jur (Paulești, Tuzla) nu sunt în lista de localități: devin zona.
    zona = [zona, oras].filter(Boolean).join(", ");
    const judetAgentie = judetPentruOras(opt.oras ?? "");
    if (!regiune || (judetAgentie && regiune.toLowerCase() === judetAgentie.toLowerCase())) {
      oras = opt.oras ?? "";
      judet = judetAgentie || opt.judet || "";
    } else {
      oras = "";
      judet = regiune;
    }
  }
  judet = judet || regiune || opt.judet || "";

  // Pozele: REBS – galeria mare (miniaturi WebP 1880×1000 de pe thumb.rebs-site-builder.com; originalele sunt des PNG de 2–3 MB);
  // altfel lista din JSON-LD, apoi pozele anunțului de pe CDN-ul ImmoFlux, apoi og:image.
  const galerieRebs = [...new Set(html.match(/https:\/\/thumb\.rebs-site-builder\.com\/[^"' )]+\/fill\/1880\/1000\/[^"' )]+\.webp/gi) ?? [])];
  let poze = galerieRebs.length ? galerieRebs : ([] as unknown[]).concat(bun.image ?? []).map((x) => (x && typeof x === "object" ? s((x as Obiect).url) : s(x))).filter((u) => /^https:\/\//i.test(u) && !/\.png$/i.test(u));
  if (!poze.length && idCrm) poze = [...new Set(html.match(new RegExp(`https://fluxcdn\\.immoflux\\.ro/[^"' )]+/proprietati/${idCrm}/[^"' )]+\\.(?:jpe?g|webp)`, "gi")) ?? [])];
  // ImmoFlux: galeria are și varianta cu sigla agenției (fișier „wp_…”). Rudy 09.12.2026 (Grand Imob Expert): pozele
  // se preiau „ca pe site-ul lor”, cu sigla, neschimbate; o luăm pe aceea, mărimea cea mai apropiată de 1024 px.
  const cuSigla = idCrm ? pozeCuSiglaImmoflux(html, idCrm) : [];
  if (cuSigla.length) poze = cuSigla;
  // Șablonul ImmoFlux mai vechi: pozele stau pe site, în /oferte/<id>/big__….jpg.
  if (poze.length <= 1 && idCrm) {
    const vechi = [...new Set(html.match(new RegExp(`https://[^"' )]+/oferte/${idCrm}/big__[^"' )]+\\.(?:jpe?g|webp)`, "gi")) ?? [])];
    if (vechi.length > poze.length) poze = vechi;
  }
  if (!poze.length) {
    const og = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i)?.[1];
    if (og && /^https:\/\//i.test(og)) poze = [decodeaza(og)];
  }

  const descriere = s(bun.description) || s(listare?.description) || descriereImmoflux(html);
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
      poze: poze.slice(0, 30).join(" "),
      moneda: "EUR",
      ...agentImmoflux(html),
      ...Object.fromEntries(
        Object.entries({
          etaj: caracteristica(text, "Etaj").replace(/^Etaj\s+/i, ""),
          etajeTotal: caracteristica(text, "Regim inaltime", "Regim înălțime"),
          anConstructie: s(bun.yearBuilt) || caracteristica(text, "An constructie", "An construcție"),
          clasaEnergetica: caracteristica(text, "Clasa energetica", "Clasa energetică"),
          bai: s(bun.numberOfBathroomsTotal) || caracteristica(text, "Nr\\. bai", "Băi"),
          compartimentare: caracteristica(text, "Comp\\.", "Compartimentare"),
          suprafataTotala: caracteristica(text, "S\\. construita").replace(/m\s*p|mp/gi, "").trim(),
        }).filter(([, v]) => v),
      ),
    },
  };
}
