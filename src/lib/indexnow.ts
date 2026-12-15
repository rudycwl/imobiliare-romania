import "server-only";
import { db } from "./db";
import { activ } from "./anunturi";

// IndexNow: anunță Bing (și prin el ChatGPT Search și Copilot), Yandex, Seznam și Naver că s-au publicat pagini noi,
// ca să nu aștepte următoarea trecere a robotului. Cheia e publică, în /<cheie>.txt.
export const CHEIE_INDEXNOW = "bba16fa70006bf4c5ad253101e9ad336";
const SITE = "https://cheiamea.ro";

export async function trimiteIndexNow(urls: string[]): Promise<number> {
  const lista = [...new Set(urls)].filter((u) => u.startsWith(SITE)).slice(0, 10_000);
  if (lista.length === 0 || process.env.NODE_ENV !== "production") return 0;
  try {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: "cheiamea.ro", key: CHEIE_INDEXNOW, keyLocation: `${SITE}/${CHEIE_INDEXNOW}.txt`, urlList: lista }),
      signal: AbortSignal.timeout(15_000),
    });
    return r.ok ? lista.length : 0;
  } catch {
    return 0;
  }
}

/** Anunțurile publicate în ultimele `ore`, plus paginile localităților lor. */
export async function anuntaPaginiNoi(ore = 3.5): Promise<number> {
  const noi = await db.anunt.findMany({
    where: { ...activ(), publicatLa: { gt: new Date(Date.now() - ore * 3_600_000) } },
    select: { id: true, judet: true, oras: true },
    take: 2000,
  });
  if (noi.length === 0) return 0;
  return trimiteIndexNow([
    ...noi.map((a) => `${SITE}/anunt/${a.id}`),
    ...noi.map((a) => `${SITE}/${a.judet}/${a.oras}`),
    ...noi.map((a) => `${SITE}/${a.judet}`),
  ]);
}
