import "server-only";
import { agentDinRand } from "./agent";
import { db } from "./db";
import { anunturiActive, creeazaAnunt, limitaAnunturi, type AnuntNou } from "./anunturi";
import { cursEuro } from "./curs";
import { citesteRand } from "./import-masa";
import { aplicaFiltru } from "./moderare";
import { anuntDinPagina, pozeDinSite } from "./import-site-softimobiliar";
import { linkuriDinSitemap, linkuriNoi } from "./sitemap-agentie";
import { descarcaPaginaAgentie } from "./pagina-agentie";
import { atasazaPozeDinSite } from "./poze-agentie";

// Anunțurile NOI de pe site-ul agenției, la 3 ore (odată cu feed-urile, /api/feeduri).
// Rudy 09.12.2026: „OK, fa-o” – pentru agențiile care au cerut preluarea întregului site (Utilizator.siteSincronizat).
// Citim sitemap-ul site-ului, păstrăm linkurile de anunț pe care nu le avem încă și le publicăm ca la importul din link:
// legate de pagina sursă, deci apoi se actualizează și se retrag singure (src/lib/actualizare-site.ts).
// Un link pe care l-am avut vreodată (inclusiv retras) nu se mai preia: retragerea rămâne decizia agenției.

/** Cel mult atâtea anunțuri noi pe agenție la o rulare (1,5 s pe pagină + pozele). */
export const MAX_NOI_PE_RULARE = 40;
const MAX_SITEMAPURI = 10;

export type RaportNoi = { agentii: number; gasite: number; publicate: number; sarite: number; erori: string[] };

async function citesteSitemap(site: string): Promise<string[]> {
  const pagini: string[] = [];
  const coada = [new URL("/sitemap.xml", site).toString()];
  for (let i = 0; i < coada.length && i < MAX_SITEMAPURI; i++) {
    const p = await descarcaPaginaAgentie(coada[i]);
    if (p.stare !== "ok") continue;
    const r = linkuriDinSitemap(p.html);
    pagini.push(...r.pagini);
    coada.push(...r.copii);
  }
  return pagini;
}

export async function preiaAnunturiNoiDinSite(): Promise<RaportNoi> {
  const rap: RaportNoi = { agentii: 0, gasite: 0, publicate: 0, sarite: 0, erori: [] };
  const agentii = await db.utilizator.findMany({
    where: { tip: "agentie", stersLa: null, agentieConfirmataLa: { not: null }, siteSincronizat: { not: null } },
    select: { id: true, siteSincronizat: true, agentPeAnunt: true, judet: true, oras: true },
  });
  let curs: number | null | undefined;
  for (const ag of agentii) {
    rap.agentii++;
    try {
      const site = ag.siteSincronizat!;
      const pagini = await citesteSitemap(site);
      const avem = await db.anunt.findMany({ where: { proprietarId: ag.id, sursaLink: { not: null } }, select: { sursaLink: true } });
      // Și linkurile anunțurilor pe care agenția le-a șters definitiv de pe CheiaMea: nu le readucem.
      const ignorate = await db.linkIgnorat.findMany({ where: { proprietarId: ag.id }, select: { link: true } });
      const noi = linkuriNoi(pagini, site, new Set([...avem.map((a) => a.sursaLink!), ...ignorate.map((l) => l.link)]));
      rap.gasite += noi.length;
      const limita = await limitaAnunturi(ag.id);
      let locuri = limita === null ? Infinity : limita - (await anunturiActive(ag.id));
      for (const link of noi.slice(0, MAX_NOI_PE_RULARE)) {
        if (locuri <= 0) break;
        // Același anunț adus deja altfel (API, fișier) cu codul din link ca „cod” (ImmoFlux: …-8487): îl legăm de pagină,
        // nu-l dublăm. 09.12.2026: 37 de dubluri la Grand Imob Expert, anunțurile din API nu aveau încă linkul salvat.
        const idLink = link.match(/-(?:cp)?(\d+)\/?$/i)?.[1];
        const dejaCuCod = idLink ? await db.anunt.findUnique({ where: { proprietarId_externId: { proprietarId: ag.id, externId: idLink } }, select: { id: true, sursaLink: true } }) : null;
        if (dejaCuCod) {
          if (!dejaCuCod.sursaLink) await db.anunt.update({ where: { id: dejaCuCod.id }, data: { sursaLink: link.slice(0, 1000), sursaActiva: true, sursaVerificatLa: new Date(), sursaStare: "ok" } });
          rap.sarite++;
          continue;
        }
        const p = await descarcaPaginaAgentie(link).catch(() => null);
        if (!p || p.stare !== "ok") { rap.sarite++; continue; }
        if (curs === undefined && /RON|LEI/i.test(p.html)) curs = await cursEuro().catch(() => null);
        const sursa = p.final.toString();
        const r = anuntDinPagina(p.html, sursa, { cursEuro: curs ?? null, judet: ag.judet, oras: ag.oras });
        if (!("rand" in r)) { rap.sarite++; continue; }
        const citit = citesteRand(r.rand);
        // Fără oraș recunoscut (ex. un sat care nu e în lista noastră) nu publicăm: rămâne pentru agenție.
        if ("eroare" in citit) { rap.sarite++; continue; }
        const externId = r.externId || null;
        if (externId && (await db.anunt.findUnique({ where: { proprietarId_externId: { proprietarId: ag.id, externId } }, select: { id: true } }))) {
          rap.sarite++;
          continue;
        }
        const a = await creeazaAnunt(ag.id, { ...citit.date, ...citit.extrase, ...citit.caracteristici, ...(ag.agentPeAnunt ? agentDinRand(r.rand) : {}), externId } as AnuntNou, { lat: null, lng: null, punctProprietar: false });
        const poze = pozeDinSite(r.rand.poze.split(/\s+/), sursa, 100);
        await db.anunt.update({ where: { id: a.id }, data: { sursaLink: sursa.slice(0, 1000), sursaActiva: true, sursaVerificatLa: new Date(), sursaStare: "ok", sursaPoze: poze.join(" ") } });
        await atasazaPozeDinSite(a.id, sursa, poze).catch((e) => console.error("poze agenție", e));
        await aplicaFiltru(a.id, citit.date.titlu, citit.date.descriere);
        locuri--;
        rap.publicate++;
      }
    } catch (e) {
      rap.erori.push(`${ag.id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return rap;
}
