import { FIRMA } from "@/lib/firma";
import Link from "next/link";
import { ListaAnunturi } from "@/components/AnuntCard";
import { cautaAnunturi, numarAnunturi, numarPeTranzactieTip } from "@/lib/anunturi";
import { CategoriiAcasa } from "@/components/CategoriiAcasa";
import { TIPURI } from "@/lib/etichete";
import { JUDETE } from "@/lib/geo";
import { ANUNTURI_GRATUITE } from "@/lib/tarife";

// Pagina de start (08.12.2026, Rudy: „nu este un site de IT si nici de avocatura”; poza aleasă: „ok, 5”).
// Întâi căutarea peste o poză de locuință, apoi anunțurile, apoi orașele și publicarea. Legislația, impozitele
// și calculatoarele rămân pe paginile lor (meniul de jos al site-ului), nu pe prima pagină.
export const revalidate = 60;

const ADAUGA = "/cont/anunt-nou";

/** Orașele afișate ca plăci: județul lor are pagină proprie. Poze gratuite de pe Unsplash (licență Unsplash), lista cu autorii în public/orase/SURSE.md. */
const ORASE = [
  { slug: "iasi", nume: "Iași", c: "#9a3412" },
  { slug: "bucuresti", nume: "București", c: "#1e3a8a" },
  { slug: "cluj", nume: "Cluj-Napoca", c: "#166534" },
  { slug: "timis", nume: "Timișoara", c: "#6b21a8" },
  { slug: "constanta", nume: "Constanța", c: "#0e7490" },
  { slug: "brasov", nume: "Brașov", c: "#a16207" },
];

/** Celelalte reședințe de județ (primul oraș din lista fiecărui județ), în ordine alfabetică; Bucureștiul duce la pagina lui. */
// Fără orașele care au deja placă cu poză mai sus (Rudy, 08.12.2026: „nu are rost sa se repete”).
const RESEDINTE = JUDETE.filter((j) => !["iasi", "bucuresti", "cluj", "timis", "constanta", "brasov"].includes(j.slug)).map((j) =>
  j.slug === "bucuresti" ? { href: "/bucuresti", nume: "București" } : { href: `/${j.slug}/${j.orase[0].slug}`, nume: j.orase[0].nume },
).sort((a, b) => a.nume.localeCompare(b.nume, "ro"));

export default async function Home() {
  const [{ anunturi }, numar, peTip] = await Promise.all([cautaAnunturi({}, 8), numarAnunturi(), numarPeTranzactieTip()]);
  const MARI = ["bucuresti", "cluj", "timis", "iasi", "constanta", "brasov", "prahova", "bihor"];
  const cuAnunturi = JUDETE.filter((j) => numar[j.slug]).sort((a, b) => numar[b.slug] - numar[a.slug]);
  const populare = [...cuAnunturi, ...JUDETE.filter((j) => !numar[j.slug] && MARI.includes(j.slug)).sort((a, b) => MARI.indexOf(a.slug) - MARI.indexOf(b.slug))].slice(0, 6);

  // Date structurate pentru Google și pentru motoarele de căutare cu AI (ChatGPT, Perplexity, Gemini): cine suntem și cum se caută.
  const dateStructurate = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://cheiamea.ro/#organizatie",
        name: "CheiaMea",
        url: "https://cheiamea.ro",
        logo: "https://cheiamea.ro/icon.svg",
        email: FIRMA.email,
        description: "Platformă românească de anunțuri imobiliare: apartamente, case și terenuri de vânzare și de închiriat, în toată țara, cu publicare gratuită pentru proprietari.",
        legalName: FIRMA.nume,
        taxID: FIRMA.cui,
        areaServed: { "@type": "Country", name: "România" },
        sameAs: ["https://www.facebook.com/1412711321906055", "https://www.instagram.com/cheiamea.ro/"],
      },
      {
        "@type": "WebSite",
        "@id": "https://cheiamea.ro/#site",
        name: "CheiaMea",
        url: "https://cheiamea.ro",
        inLanguage: "ro-RO",
        publisher: { "@id": "https://cheiamea.ro/#organizatie" },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: "https://cheiamea.ro/cautare?q={q}" },
          "query-input": "required name=q",
        },
      },
    ],
  };

  return (
    <div className="acasa acasa2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dateStructurate) }} />
      <section className="a2-erou">
        <picture className="a2-erou-foto" aria-hidden="true">
          <source media="(max-width: 760px)" srcSet="/erou/acasa-telefon.webp" />
          <source media="(max-width: 1200px)" srcSet="/erou/acasa-1080.webp" />
          <img src="/erou/acasa-1920.webp" alt="" fetchPriority="high" />
        </picture>
        <div className="container a2-erou-interior">
          <h1>Găsește-ți casa în orașul tău.</h1>
          <p className="a2-erou-desc">Apartamente, case și terenuri din toată țara, cu poze, preț pe m² și hartă.</p>
          <form method="get" action="/cautare" className="cautare-mare a2-cautare" role="search">
            <fieldset className="comutator">
              <legend className="ascuns">Tranzacție</legend>
              <label><input type="radio" name="tranzactie" value="vanzare" defaultChecked /><span>Cumpără</span></label>
              <label><input type="radio" name="tranzactie" value="inchiriere" /><span>Închiriază</span></label>
            </fieldset>
            <div className="cautare-campuri">
              <label>
                Ce cauți
                <select name="tip" defaultValue="">
                  <option value="">Orice tip</option>
                  {Object.entries(TIPURI).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
              <label>
                Unde
                <select name="judet" defaultValue="">
                  <option value="">Toată țara</option>
                  {JUDETE.map((j) => (
                    <option key={j.slug} value={j.slug}>{j.nume}</option>
                  ))}
                </select>
              </label>
              <label>
                Buget maxim (€)
                <input name="pretMax" type="number" min={0} step={1000} placeholder="oricât" />
              </label>
              <button type="submit">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
                Caută
              </button>
            </div>
          </form>
          <nav className="a2-populare" aria-label="Județe populare">
            {populare.map((j) => (
              <Link key={j.slug} href={`/${j.slug}`}>{j.nume}</Link>
            ))}
          </nav>
        </div>
      </section>

      <div className="container sectiuni">
        <section aria-labelledby="noi">
          <div className="cap-sectiune">
            <h2 id="noi" className="titlu-mare">Anunțuri noi</h2>
            {anunturi.length > 0 && <Link href="/cautare" className="link-tot">Vezi toate <span className="sageata">→</span></Link>}
          </div>
          {anunturi.length > 0 ? (
            <ListaAnunturi anunturi={anunturi} />
          ) : (
            <div className="gol-anunturi">
              <div>
                <strong>Fii printre primii: publică gratuit</strong>
                <span className="muted">Anunțurile noi apar aici, primele pe pagina de start.</span>
              </div>
              <Link href={ADAUGA} className="buton">Adaugă anunț gratuit</Link>
            </div>
          )}
        </section>

        <CategoriiAcasa numar={peTip} />

        <section aria-labelledby="orase">
          <h2 id="orase" className="titlu-mare">Caută în orașul tău</h2>
          <div className="a2-orase">
            {ORASE.map((o) => (
              <Link key={o.slug} href={`/${o.slug}`} className="a2-oras" style={{ ["--c" as string]: o.c, backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0) 45%, rgba(15, 23, 42, .78)), url(/orase/${o.slug}.webp)` }}>
                <span>{o.nume}</span>
              </Link>
            ))}
          </div>
          {/* Rudy, 08.12.2026: „doar cateva orase?” – sub plăci, toate reședințele de județ. */}
          <nav className="a2-toate-orasele" aria-label="Toate orașele">
            {RESEDINTE.map((o) => (
              <Link key={o.href} href={o.href}>{o.nume}</Link>
            ))}
          </nav>
          <p className="a2-toate-judetele"><Link href="/harta">Toate județele, pe hartă <span className="sageata">→</span></Link></p>
        </section>

        <section className="a2-vinde" aria-labelledby="vinde">
          <div>
            <h2 id="vinde">Vinzi sau închiriezi?</h2>
            <p>Publici gratuit, în 2 minute, până la {ANUNTURI_GRATUITE} anunțuri. Cumpărătorii te sună direct.</p>
          </div>
          <Link href={ADAUGA} className="buton-plin">Publică gratuit</Link>
        </section>
      </div>
    </div>
  );
}
