import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Filtre } from "@/components/Filtre";
import { LinkHarta } from "@/components/harta/LinkHarta";
import { SalveazaCautarea } from "@/components/SalveazaCautarea";
import { curataFiltre } from "@/lib/cautari";
import { ListaAnunturi } from "@/components/AnuntCard";
import { SeoZona } from "@/components/SeoZona";
import { ListaProiecte } from "@/components/ProiectCard";
import { cautaAnunturi, numarAnunturi, statisticiZona, type Filtre as F } from "@/lib/anunturi";
import { getJudet } from "@/lib/geo";
import { proiecteActive } from "@/lib/proiecte";
import { textAnunturi } from "@/lib/etichete";

type Props = { params: Promise<{ judet: string }>; searchParams: Promise<F> };

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cheiamea.ro";
const numeZona = (j: { slug: string; nume: string }) => (j.slug === "bucuresti" ? "București" : `județul ${j.nume}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const j = getJudet((await params).judet);
  // Orice adresă necunoscută de un singur nivel ajunge aici: titlul paginii 404, nu „Județ inexistent”.
  if (!j) return { title: "Pagina nu a fost găsită", robots: { index: false } };
  const [s, numar] = await Promise.all([statisticiZona(j.slug), numarAnunturi(j.slug)]);
  // Doar localitățile cu anunțuri, nu toate comunele din județ.
  const localitati = j.orase.filter((o) => numar[o.slug]).length;
  const unde = localitati > 1 && j.slug !== "bucuresti" ? `, în ${localitati} ${localitati >= 20 ? "de " : ""}localități` : "";
  const pret = s.pretMp ? ` Preț mediu apartamente: ${new Intl.NumberFormat("ro-RO").format(s.pretMp)} €/m².` : "";
  const title = `Imobiliare ${numeZona(j)}: anunțuri de vânzare și închiriere`;
  const description = `${textAnunturi(s.vanzare + s.inchiriere, "imobiliare")} în ${numeZona(j)}${unde}: ${s.vanzare} la vânzare și ${s.inchiriere} la închiriere.${pret}`;
  const url = `${SITE}/${j.slug}`;
  // Fără anunțuri pagina e goală: Google n-o indexează până apare primul anunț (vezi și sitemap.ts).
  const gol = s.vanzare + s.inchiriere === 0;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url }, robots: gol ? { index: false } : undefined };
}

// Grupează localitățile după prima literă, în ordinea alfabetului românesc (A, Ă, Â, B … S, Ș, T, Ț …).
function grupePeLitere<T extends { nume: string }>(lista: T[]): [string, T[]][] {
  const ord = [...lista].sort((a, b) => a.nume.localeCompare(b.nume, "ro"));
  const m = new Map<string, T[]>();
  for (const o of ord) {
    const l = o.nume.charAt(0).toLocaleUpperCase("ro");
    if (!m.has(l)) m.set(l, []);
    m.get(l)!.push(o);
  }
  return [...m.entries()];
}

export default async function JudetPage({ params, searchParams }: Props) {
  const j = getJudet((await params).judet);
  if (!j) notFound();
  const sp = await searchParams;
  const [{ anunturi, total }, numar, s, proiecte] = await Promise.all([
    cautaAnunturi({ ...sp, judet: j.slug, oras: undefined }),
    numarAnunturi(j.slug),
    statisticiZona(j.slug),
    proiecteActive(j.slug, 3),
  ]);
  return (
    <>
      <Breadcrumbs items={[{ label: j.nume }]} />
      <div className="titlu-cu-actiune">
        <h1>Imobiliare {j.slug === "bucuresti" ? "București" : `județul ${j.nume}`}</h1>
        <LinkHarta filtre={{ ...sp, judet: j.slug, oras: undefined }} />
      </div>
      {/* Rudy 09.12.2026: toate localitățile din județ. Sus, cele principale și cele cu anunțuri; restul, la cerere. */}
      <ul className="judete">
        {j.orase.filter((o) => o.principal || numar[o.slug]).map((o) => (
          <li key={o.slug}>
            <Link href={`/${j.slug}/${o.slug}`}>
              <strong>{o.nume}</strong> <span className="muted">({numar[o.slug] ?? 0})</span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Rudy 12.12.2026: lista pe coloane, de sus în jos, cu litera deasupra fiecărui grup (alfabet românesc). */}
      {(() => {
        const rest = j.orase.filter((o) => !o.principal && !numar[o.slug]);
        if (!rest.length) return null;
        const grupe = grupePeLitere(rest);
        const unde = j.slug === "bucuresti" ? "București" : `județul ${j.nume}`;
        return (
          <details className="toate-localitatile">
            <summary>Celelalte localități din {unde} ({rest.length})</summary>
            <div className="index-localitati">
              {grupe.map(([litera, lista]) => (
                <div key={litera} className="index-grupa">
                  <h3>{litera}</h3>
                  <ul>
                    {lista.map((o) => (
                      <li key={o.slug}>
                        <Link href={`/${j.slug}/${o.slug}`}>{o.nume}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="small muted">
              Satele apar în pagina comunei din care fac parte. Lista localităților: registrul SIRUTA al INS, prin <a href="https://github.com/NSpot-Games/geo-engine">NSpot geo-engine</a> (CC BY 4.0, ODbL).
            </p>
          </details>
        );
      })()}
      {proiecte.length > 0 && (
        <section className="proiecte-judet">
          <div className="titlu-cu-actiune">
            <h2>Proiecte noi</h2>
            <Link href={`/proiecte?judet=${j.slug}`} className="small">Toate proiectele din {j.nume} →</Link>
          </div>
          <ListaProiecte proiecte={proiecte} />
        </section>
      )}
      <Filtre valori={sp} action={`/${j.slug}`} />
      <SalveazaCautarea filtre={curataFiltre({ ...sp, judet: j.slug, oras: undefined })} />
      <ListaAnunturi anunturi={anunturi} total={total} />
      <SeoZona loc={numeZona(j)} s={s} cale={`/${j.slug}`} breadcrumb={[{ name: "Acasă", url: SITE }, { name: j.nume, url: `${SITE}/${j.slug}` }]} />
    </>
  );
}
