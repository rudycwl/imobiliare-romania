import { esteLinkAnuntAgentie } from "./import-site-softimobiliar";

// Funcții pure pentru preluarea anunțurilor noi de pe site-ul agenției (src/lib/anunturi-noi-site.ts).

/** Linkurile <loc> dintr-un sitemap; `copii` = sitemap-uri din indexul de sitemap-uri. */
export function linkuriDinSitemap(xml: string): { pagini: string[]; copii: string[] } {
  const loc = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
  return /<sitemapindex\b/i.test(xml) ? { pagini: [], copii: loc } : { pagini: loc, copii: [] };
}

/** Linkurile de anunț noi: pe site-ul agenției, recunoscute ca anunț, pe care nu le avem deja. */
export function linkuriNoi(pagini: string[], site: string, avem: Set<string>): string[] {
  const host = new URL(site).hostname.replace(/^www\./, "");
  const cheie = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").toLowerCase();
  const vazute = new Set([...avem].map(cheie));
  const out: string[] = [];
  for (const p of pagini) {
    try {
      if (new URL(p).hostname.replace(/^www\./, "") !== host || !esteLinkAnuntAgentie(p)) continue;
    } catch {
      continue;
    }
    const k = cheie(p);
    if (vazute.has(k)) continue;
    vazute.add(k);
    out.push(p);
  }
  return out;
}
