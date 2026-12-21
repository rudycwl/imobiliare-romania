import Link from "next/link";
import type { statisticiZona } from "@/lib/anunturi";
import { textAnunturi } from "@/lib/etichete";

type Stat = Awaited<ReturnType<typeof statisticiZona>>;
const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);

export function intrebariZona(loc: string, s: Stat) {
  return [
    {
      q: `Cât costă un apartament în ${loc}?`,
      a: s.pretMp
        ? `Pe CheiaMea, prețul mediu cerut pentru apartamentele de vânzare în ${loc} este de aproximativ ${nr(s.pretMp)} €/m². Prețul final depinde de zonă, an, etaj și starea locuinței.`
        : `Încă nu avem destule apartamente de vânzare în ${loc} pentru o medie. Revino curând sau setează o căutare.`,
    },
    {
      q: `Cât costă chiria unui apartament în ${loc}?`,
      a: s.chirieMedie
        ? `Chiria medie cerută pentru un apartament în ${loc} este de aproximativ ${nr(s.chirieMedie)} € pe lună, după anunțurile de pe CheiaMea.`
        : `Încă nu avem destule apartamente de închiriat în ${loc} pentru o medie.`,
    },
    {
      q: `Cum public gratuit un anunț imobiliar în ${loc}?`,
      a: `Creezi un cont gratuit pe CheiaMea și apeși „Adaugă anunț”. Dacă ai deja anunțul activ pe OLX, Storia, imobiliare.ro, Publi24 sau LaJumate, lipești linkul și formularul se completează singur.`,
    },
    {
      q: `Pot căuta doar anunțuri de la proprietari în ${loc}?`,
      a: `Da. La filtrul „Oferit de” alegi „Persoană fizică” și vezi doar anunțurile publicate direct de proprietari, fără agenții.`,
    },
  ];
}

/** Bloc de conținut unic pentru fiecare oraș/județ: cifre reale + întrebări frecvente (cu schema.org FAQPage). */
export function SeoZona({
  loc,
  s,
  breadcrumb,
  indice,
  cale,
}: {
  loc: string;
  /** Pagina zonei („/cluj/cluj-napoca”), pentru linkurile din tabel spre anunțuri. */
  cale?: string;
  s: Stat;
  breadcrumb: { name: string; url: string }[];
  /** Linkul spre prețurile pe cartiere (doar la orașe). */
  indice?: string;
}) {
  const faq = intrebariZona(loc, s);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumb.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, item: b.url })),
    },
  ];
  return (
    <section className="seo-zona">
      <div className="statistici">
        <div><strong>{nr(s.vanzare)}</strong><span>{textAnunturi(s.vanzare).replace(/^\S+ /, "")} de vânzare</span></div>
        <div><strong>{nr(s.inchiriere)}</strong><span>{textAnunturi(s.inchiriere).replace(/^\S+ /, "")} de închiriat</span></div>
        {s.pretMp && <div><strong>{nr(s.pretMp)} €/m²</strong><span>preț mediu apartamente</span></div>}
        {s.chirieMedie && <div><strong>{nr(s.chirieMedie)} €</strong><span>chirie medie apartament</span></div>}
      </div>
      {s.peTip.length > 0 && (
        <div className="tabel-tipuri">
          <h2>Prețuri pe tipuri de proprietate în {loc}</h2>
          <div className="tabel-derulare">
            <table>
              <thead>
                <tr><th rowSpan={2}>Tip proprietate</th><th colSpan={2}>De vânzare</th><th colSpan={3}>De închiriat</th></tr>
                <tr><th>Anunțuri</th><th>Preț €/m²</th><th>Anunțuri</th><th>Chirie pe lună</th><th>€/m² pe lună</th></tr>
              </thead>
              <tbody>
                {s.peTip.map((l) => (
                  <tr key={l.tip}>
                    <th scope="row">{l.eticheta}</th>
                    <td>{l.vanzare && cale ? <Link href={`${cale}?tranzactie=vanzare&tip=${l.tip}`}>{nr(l.vanzare)}</Link> : nr(l.vanzare)}</td>
                    <td>{l.pretMp ? `${nr(l.pretMp)} €` : "–"}</td>
                    <td>{l.inchiriere && cale ? <Link href={`${cale}?tranzactie=inchiriere&tip=${l.tip}`}>{nr(l.inchiriere)}</Link> : nr(l.inchiriere)}</td>
                    <td>{l.chirie ? `${nr(l.chirie)} €` : "–"}</td>
                    <td>{l.chirieMp ? `${nr(l.chirieMp)} €` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            Prețurile cerute în anunțurile active de pe CheiaMea. Arătăm valoarea din mijloc, ca un anunț foarte scump sau foarte ieftin să nu strice
            rezultatul; „–” înseamnă mai puțin de 3 anunțuri.
          </p>
        </div>
      )}
      {indice && (
        <p>
          <Link href={indice}>Vezi prețurile pe fiecare cartier din {loc} →</Link>
        </p>
      )}
      <h2>Întrebări frecvente despre imobiliare în {loc}</h2>
      {faq.map((f) => (
        <details key={f.q} className="faq">
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </section>
  );
}
