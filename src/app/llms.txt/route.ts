import { db } from "@/lib/db";
import { activ } from "@/lib/anunturi";
import { JUDETE } from "@/modules/judete";

// /llms.txt: rezumatul site-ului pentru motoarele de căutare cu AI (ChatGPT, Claude, Perplexity, Gemini),
// după propunerea de standard llmstxt.org. Cifrele vin din baza de date, la cel mult o oră vechime.
export const revalidate = 3600;

const SITE = "https://cheiamea.ro";

export async function GET() {
  const [total, peJudet] = await Promise.all([
    db.anunt.count({ where: activ() }),
    db.anunt.groupBy({ by: ["judet", "oras"], where: activ(), _count: true, orderBy: { _count: { oras: "desc" } }, take: 15 }),
  ]);
  const nume = (j: string, o: string) => {
    const jd = JUDETE.find((x) => x.slug === j);
    return { judet: jd?.nume ?? j, oras: jd?.orase.find((x) => x.slug === o)?.nume ?? o };
  };
  const orase = peJudet
    .map((r) => ({ ...nume(r.judet, r.oras), url: `${SITE}/${r.judet}/${r.oras}`, n: r._count, pret: `${SITE}/indice-preturi/${r.judet}/${r.oras}` }))
    .map((r) => `- [Anunțuri imobiliare în ${r.oras}, județul ${r.judet}](${r.url}): ${r.n} anunțuri active. Prețuri pe cartiere: ${r.pret}`)
    .join("\n");

  const text = `# CheiaMea

> CheiaMea (cheiamea.ro) este o platformă românească de anunțuri imobiliare: apartamente, case, terenuri și spații comerciale de vânzare și de închiriat, în toate județele României. Are ${total} anunțuri active. Proprietarii publică gratuit până la 3 anunțuri; agențiile își importă portofoliul automat de pe site-ul propriu, din fișier sau prin API. Cumpărătorii și chiriașii îi sună direct pe proprietari sau pe agenții. Operator: HUGETECH SRL, CUI 39409800.

Anunțurile au prețul, suprafața, prețul pe m², localitatea, zona și poziția pe hartă. Paginile de prețuri pe cartiere arată prețul median cerut în anunțurile active (nu prețuri de tranzacție).

## Căutare

- [Caută anunțuri](${SITE}/cautare): filtre după județ, localitate, tip, tranzacție, preț, camere, suprafață; ex. ${SITE}/cautare?q=apartament%202%20camere
- [Harta anunțurilor](${SITE}/harta)
- [Prețuri imobiliare pe orașe și cartiere](${SITE}/indice-preturi)

## Orașe cu cele mai multe anunțuri

${orase}

## Pentru proprietari și agenții

- [Publică un anunț gratuit](${SITE}/cont/anunt-nou)
- [Pentru agenții imobiliare: import automat și API](${SITE}/pentru-agentii)
- [Pentru dezvoltatori: pagini de proiect](${SITE}/pentru-dezvoltatori)

## Informații utile

- [Impozite locale pe clădiri și terenuri, pe localități](${SITE}/impozite-locale)
- [Calculatoare: credit, costuri notariale, impozit](${SITE}/calculatoare)
- [Legislație imobiliară](${SITE}/legislatie)

## Optional

- [Termeni și condiții](${SITE}/termeni)
- [Confidențialitate](${SITE}/confidentialitate)
- [Contact](${SITE}/contact)
`;
  return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
