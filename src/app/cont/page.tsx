import Link from "next/link";
import { ButonStergeDefinitiv } from "@/components/ButonStergeDefinitiv";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Vanzator } from "@/components/Vanzator";
import { utilizatorCurent } from "@/lib/auth";
import { cautaAnunturi } from "@/lib/anunturi";
import { getJudet, getOras } from "@/lib/geo";
import { formatData } from "@/lib/fondatori";
import { db } from "@/lib/db";
import { opresteActualizareSite, pornesteActualizareSite, prelungeste, retrage, retrimiteConfirmare, stergeDefinitiv, stergeToateExpirate } from "./actiuni";
import { CadruCont } from "./CadruCont";
import { ProiecteleMele } from "./ProiecteleMele";
import { formatPret } from "@/lib/etichete";
import { credite } from "@/lib/abonamente";
import { ANUNTURI_GRATUITE, ZILE_VALABILITATE } from "@/lib/tarife";
import { numeRetea, postariPentru } from "@/lib/postari-sociale";

/** Butonul „Prelungește” apare cu atâtea zile înainte de expirare. */
const ZILE_AVERTIZARE = 10;

const FILE = [
  { cod: "active", nume: "Active" },
  { cod: "verificare", nume: "În verificare" },
  { cod: "expirate", nume: "Expirate sau retrase" },
  { cod: "respinse", nume: "Respinse" },
] as const;
type Fila = (typeof FILE)[number]["cod"];

/** „1 vizualizare”, „5 vizualizări”, „20 de vizualizări”. */
function cate(n: number, unu: string, multe: string) {
  if (n === 1) return `1 ${unu}`;
  const r = n % 100;
  return `${n}${n && (r === 0 || r >= 20) ? " de" : ""} ${multe}`;
}

const MAX_ANUNTURI_CONT = 5000;
const PE_PAGINA = 60;

function filaAnunt(a: { moderare: string; expiraLa: Date }, acum: Date): Fila {
  if (a.moderare === "respins") return "respinse";
  if (a.expiraLa <= acum) return "expirate";
  return a.moderare === "verificare" ? "verificare" : "active";
}


export const metadata: Metadata = { title: "Contul meu" };

function EtichetePromovare({ a, acum }: { a: { evidentiatPanaLa: Date | null; topPanaLa: Date | null; primaPaginaPanaLa: Date | null }; acum: Date }) {
  const e = [
    a.topPanaLa && a.topPanaLa > acum && `Top în oraș până la ${formatData(a.topPanaLa)}`,
    a.evidentiatPanaLa && a.evidentiatPanaLa > acum && `Evidențiat până la ${formatData(a.evidentiatPanaLa)}`,
    a.primaPaginaPanaLa && a.primaPaginaPanaLa > acum && `Prima pagină a județului până la ${formatData(a.primaPaginaPanaLa)}`,
  ].filter(Boolean);
  return e.length ? <span className="promo-activa"> · {e.join(" · ")}</span> : null;
}

const MESAJ_CONFIRMARE: Record<string, [string, string]> = {
  ok: ["succes", "Mulțumim, adresa de email e confirmată."],
  expirat: ["eroare", "Linkul de confirmare a expirat sau a fost deja folosit. Cere unul nou mai jos."],
  trimis: ["succes", "Ți-am trimis din nou emailul de confirmare. Uită-te și în Spam."],
  netrimis: ["eroare", "Nu am putut trimite emailul acum. Încearcă mai târziu sau scrie-ne la contact@cheiamea.ro."],
  limita: ["eroare", "Ți-am trimis deja 3 emailuri în ultima oră. Încearcă din nou mai târziu."],
};

export default async function ContPage({ searchParams }: { searchParams: Promise<{ eroare?: string; fila?: string; confirmare?: string; pagina?: string }> }) {
  const { eroare, fila: filaCeruta, confirmare, pagina: paginaCeruta } = await searchParams;
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare");
  const [{ anunturi }, rec, cr] = await Promise.all([
    // Toate anunțurile contului (09.12.2026: limita de 200 ascundea anunțurile unei agenții cu 472; clientul a văzut 161 active).
    cautaAnunturi({ proprietar: u.id, toate: true }, MAX_ANUNTURI_CONT),
    db.utilizator.findUnique({ where: { id: u.id }, select: { abonamentPanaLa: true } }),
    credite(u.id),
  ]);
  const plan = cr.abonament;
  const limita = plan ? plan.anunturi : ANUNTURI_GRATUITE;
  const acum = new Date();
  const numar = Object.fromEntries(FILE.map((f) => [f.cod, 0])) as Record<Fila, number>;
  for (const a of anunturi) numar[filaAnunt(a, acum)]++;
  // Fără fila cerută în link: prima filă care are anunțuri (de obicei „Active”).
  const fila: Fila = FILE.some((f) => f.cod === filaCeruta) ? (filaCeruta as Fila) : (FILE.find((f) => numar[f.cod])?.cod ?? "active");
  const toateDinFila = anunturi.filter((a) => filaAnunt(a, acum) === fila);
  // Câte 60 pe pagină, ca pagina să rămână rapidă la agențiile mari.
  const pagini = Math.max(1, Math.ceil(toateDinFila.length / PE_PAGINA));
  const pagina = Math.min(pagini, Math.max(1, Number(paginaCeruta) || 1));
  const lista = toateDinFila.slice((pagina - 1) * PE_PAGINA, pagina * PE_PAGINA);
  // Postările CheiaMea pe rețele (Instagram, Facebook …): fiecare client vede unde i-am promovat anunțul.
  const postari = await postariPentru(lista.map((a) => a.id));
  const active = numar.active + numar.verificare;
  const curand = anunturi.filter((a) => a.expiraLa > acum && a.expiraLa.getTime() - acum.getTime() <= ZILE_AVERTIZARE * 864e5).length;
  const deActive = anunturi.filter((a) => a.expiraLa > acum);
  const vizualizari = deActive.reduce((s, a) => s + a.vizualizari, 0);
  const telefon = deActive.reduce((s, a) => s + a.afisariTelefon, 0);
  return (
    <CadruCont u={u}>
      <h1 id="anunturile-mele">Anunțurile mele</h1>
      <Vanzator u={u} />
      {confirmare && MESAJ_CONFIRMARE[confirmare] && <p className={MESAJ_CONFIRMARE[confirmare][0]}>{MESAJ_CONFIRMARE[confirmare][1]}</p>}
      {!u.emailConfirmat && u.email && (
        <form action={retrimiteConfirmare} className="abonament-stare">
          Confirmă adresa {u.email}: apasă linkul din emailul primit la înscriere (uită-te și în Spam).{" "}
          <button type="submit" className="secundar">Trimite din nou</button>
        </form>
      )}
      <p className="muted small">
        {u.email} · {u.telefon} · {getOras(u.judet, u.oras)?.nume}, {getJudet(u.judet)?.nume}
        {u.contact && ` · contact: ${u.contact}`} · <Link href="/cont/setari">Modifică</Link>
        {u.tip === "agentie" && u.agentieConfirmata && <> · <Link href={`/agentii/${u.slug}`}>Profilul public al agenției</Link></>}
      </p>
      {u.tip === "agentie" && !u.agentieConfirmata && (
        <p className="eroare">
          Contul agenției e în verificare: confirmăm că CUI-ul {u.cui} e al agenției, de obicei în aceeași zi lucrătoare. Până atunci profilul agenției
          nu apare public și nu poți publica anunțuri. Ne poți grăbi răspunzând la emailul nostru sau scriind la agentii@cheiamea.ro de pe adresa agenției.
        </p>
      )}
      {u.tip === "agentie" && u.agentieConfirmata && u.gratuitPanaLa && u.gratuitPanaLa > acum && (
        <p className="succes">
          {u.fondator ? "⭐ Ești Agenție Fondatoare. " : ""}Abonamentul tău e gratuit până la {formatData(u.gratuitPanaLa)}
          {u.fondator ? ", apoi ai 50% reducere permanent cât rămâi abonat." : "."}
        </p>
      )}

      {u.tip === "dezvoltator" && <ProiecteleMele id={u.id} />}

      <div className="cifre-cont">
        <div><strong>{active}{limita !== null && <span className="muted small"> din {limita}</span>}</strong><span className="muted small">anunțuri active</span></div>
        <div><strong>{vizualizari}</strong><span className="muted small">vizualizări la anunțurile active</span></div>
        <div><strong>{telefon}</strong><span className="muted small">apăsări pe „Sună”</span></div>
        <div><strong>{curand}</strong><span className="muted small">expiră în {ZILE_AVERTIZARE} zile</span></div>
      </div>

      {u.tip === "agentie" && u.agentieConfirmata && (
        <p className="abonament-stare">
          {plan ? (
            <>
              Abonament <strong>{plan.nume}</strong>
              {rec?.abonamentPanaLa && rec.abonamentPanaLa > acum ? <> până la {formatData(rec.abonamentPanaLa)}</> : <> (perioada gratuită)</>}
              {" · "}Credite luna aceasta: {cr.reactualizari} reactualizări, {cr.top} × Top în oraș 7 zile · <Link href="/cont/abonament">Gestionează</Link>
            </>
          ) : (
            <>Nu ai un abonament activ. <Link href="/cont/abonament">Alege un abonament</Link>.</>
          )}
        </p>
      )}
      <p className="muted small">
        Fiecare anunț e valabil {ZILE_VALABILITATE} de zile{plan ? "" : `, iar gratuit poți avea ${ANUNTURI_GRATUITE} anunțuri active`}. Îl poți prelungi gratuit.
      </p>
      {eroare === "limita" && <p className="eroare">Ai atins limita de {limita} anunțuri active. Retrage unul înainte să reactivezi altul.</p>}

      {anunturi.length ? (
        <>
          <nav className="file-cont" aria-label="Filtrează anunțurile">
            {FILE.filter((f) => f.cod === "active" || numar[f.cod]).map((f) => (
              <Link key={f.cod} href={`/cont?fila=${f.cod}`} aria-current={f.cod === fila ? "page" : undefined}>
                {f.nume}<span className="numar">{numar[f.cod]}</span>
              </Link>
            ))}
          </nav>
          {fila === "expirate" && toateDinFila.length > 1 && (
            <form className="sterge-toate">
              <ButonStergeDefinitiv
                actiune={stergeToateExpirate}
                text={`Șterge toate (${toateDinFila.length})`}
                intrebare={`Ștergi definitiv toate cele ${toateDinFila.length} anunțuri expirate sau retrase, cu pozele lor? Nu se poate anula.`}
              />
            </form>
          )}
          {lista.length ? (
            <ul className="anunturile-mele">
              {lista.map((a) => {
                const expirat = a.expiraLa <= acum;
                const zile = Math.ceil((a.expiraLa.getTime() - acum.getTime()) / 864e5);
                return (
                  <li key={a.id} className={expirat ? "expirat" : undefined}>
                    <div className="info-anunt">
                      <span className="mini" style={{ background: a.imagine }} aria-hidden />
                      <div>
                        <Link href={`/anunt/${a.id}`}><strong>{a.titlu}</strong></Link>
                        <span className="muted small"> · {formatPret(a)}</span>
                        <div className="small">
                          {a.moderare === "respins" ? (
                            <span className="stare-expirat">Respins de moderare: {a.motivModerare}</span>
                          ) : a.moderare === "verificare" && !expirat ? (
                            <span className="stare-verificare">În verificare: nu apare încă pe site. De obicei durează câteva ore.</span>
                          ) : expirat ? (
                            <span className="stare-expirat">Expirat sau retras</span>
                          ) : (
                            <span className="muted">Activ până la {formatData(a.expiraLa)}</span>
                          )}
                          {!expirat && <EtichetePromovare a={a} acum={acum} />}
                        </div>
                        {a.sursaLink && (
                          <div className="small muted">
                            {a.sursaActiva ? "Actualizat automat de pe " : "Actualizarea automată e oprită · sursa: "}
                            <a href={a.sursaLink} target="_blank" rel="noopener noreferrer">site-ul agenției</a>
                            {a.sursaActiva &&
                              ` · ultima verificare ${a.sursaVerificatLa ? a.sursaVerificatLa.toLocaleString("ro-RO", { timeZone: "Europe/Bucharest", dateStyle: "short", timeStyle: "short" }) : "încă nu"}`}
                            {a.sursaActiva && a.sursaStare === "disparut" && " · pagina lipsește (se retrage dacă lipsește și la verificarea următoare)"}
                            {a.sursaStare === "retras" && " · retras: pagina nu mai există pe site-ul agenției"}
                            {a.sursaActiva && a.sursaStare === "eroare" && " · site-ul nu a răspuns la ultima verificare"}
                          </div>
                        )}
                        {!!postari.get(a.id)?.length && (
                          <div className="small postari-sociale">
                            Promovat pe:{" "}
                            {postari.get(a.id)!.map((p, i) => (
                              <span key={p.url}>
                                {i > 0 && ", "}
                                <a href={p.url} target="_blank" rel="noopener noreferrer">{numeRetea(p.retea)}</a>
                                <span className="muted"> ({formatData(p.creatLa)})</span>
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="small statistici-anunt">👁 {cate(a.vizualizari, "vizualizare", "vizualizări")} · 📞 {cate(a.afisariTelefon, "apăsare", "apăsări")} pe „Sună”</div>
                      </div>
                    </div>
                    <form className="butoane-anunt">
                      <input type="hidden" name="id" value={a.id} />
                      {a.moderare !== "respins" && (expirat || zile <= ZILE_AVERTIZARE) && (
                        <button type="submit" formAction={prelungeste}>{expirat ? "Reactivează" : `Prelungește ${ZILE_VALABILITATE} de zile`}</button>
                      )}
                      {a.moderare !== "respins" && <Link href={`/cont/anunt/${a.id}/editeaza`} className="buton secundar">Editează</Link>}
                      <Link href={`/cont/anunt/${a.id}/poze`} className="buton buton-contur-inchis">Poze</Link>
                      {!expirat && <Link href={`/cont/promoveaza/${a.id}`} className="buton">Promovează</Link>}
                      {!expirat && <button type="submit" formAction={retrage} className="secundar">Retrage</button>}
                      {expirat && <ButonStergeDefinitiv actiune={stergeDefinitiv} />}
                      {a.sursaLink &&
                        (a.sursaActiva ? (
                          <button type="submit" formAction={opresteActualizareSite} className="secundar">Oprește actualizarea</button>
                        ) : (
                          <button type="submit" formAction={pornesteActualizareSite} className="secundar">Pornește actualizarea</button>
                        ))}
                    </form>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">Nu ai anunțuri aici.</p>
          )}
          {pagini > 1 && (
            <nav className="paginare" aria-label="Pagini">
              {Array.from({ length: pagini }, (_, k) => k + 1).map((n) => (
                <Link key={n} href={`/cont?fila=${fila}&pagina=${n}`} aria-current={n === pagina ? "page" : undefined}>
                  {n}
                </Link>
              ))}
              <span className="muted small"> {toateDinFila.length} anunțuri</span>
            </nav>
          )}
        </>
      ) : (
        <p className="muted">
          Nu ai publicat încă niciun anunț. <Link href="/cont/anunt-nou">Adaugă primul anunț</Link>, e gratuit.
        </p>
      )}

      <div className="recomandare-mica">
        <span>🎁 Recomandă CheiaMea prietenilor și primești zile de promovare gratuită.</span>
        <Link href="/cont/recomanda">Vezi linkul tău</Link>
      </div>
    </CadruCont>
  );
}
