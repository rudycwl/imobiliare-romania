import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { cerePanou } from "@/lib/panou";
import { db } from "@/lib/db";
import { PozeAgenti } from "@/components/agenti/PozeAgenti";
import { AgentPeAnunt } from "./AgentPeAnunt";
import { CheieImport } from "./CheieImport";
import { MutaTip } from "./MutaTip";

export const metadata: Metadata = { title: "Anunțurile contului", robots: { index: false } };
export const dynamic = "force-dynamic";

const PE_PAGINA = 100;
const TIPURI: Record<string, string> = { "persoana-fizica": "Persoană fizică", firma: "Firmă", agentie: "Agenție", dezvoltator: "Dezvoltator" };
const zi = (d: Date) => new Intl.DateTimeFormat("ro-RO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Bucharest" }).format(d);
const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);

/** Filele: aceeași regulă ca „Contul meu” (respins; expirat; în verificare; altfel activ). */
const FILE = {
  toate: { titlu: "Toate", where: (): Prisma.AnuntWhereInput => ({}) },
  active: { titlu: "Active", where: (): Prisma.AnuntWhereInput => ({ moderare: { notIn: ["respins", "verificare"] }, expiraLa: { gt: new Date() } }) },
  verificare: { titlu: "În verificare", where: (): Prisma.AnuntWhereInput => ({ moderare: "verificare", expiraLa: { gt: new Date() } }) },
  retrase: { titlu: "Expirate sau retrase", where: (): Prisma.AnuntWhereInput => ({ moderare: { not: "respins" }, expiraLa: { lte: new Date() } }) },
  respinse: { titlu: "Respinse", where: (): Prisma.AnuntWhereInput => ({ moderare: "respins" }) },
} as const;
type Fila = keyof typeof FILE;

function stare(a: { moderare: string; expiraLa: Date }) {
  if (a.moderare === "respins") return "Respins";
  if (a.expiraLa <= new Date()) return "Expirat sau retras";
  return a.moderare === "verificare" ? "În verificare" : "Activ";
}

export default async function AnunturiCont({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fila?: string; pagina?: string; q?: string }>;
}) {
  await cerePanou();
  const { id } = await params;
  const sp = await searchParams;
  const fila: Fila = sp.fila && sp.fila in FILE ? (sp.fila as Fila) : "toate";
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  const q = sp.q?.trim() ?? "";

  const cont = await db.utilizator.findUnique({
    where: { id },
    select: { id: true, slug: true, tip: true, nume: true, email: true, telefon: true, oras: true, judet: true, apiCheieHash: true, agentieConfirmataLa: true, agentPeAnunt: true },
  });
  if (!cont) notFound();

  const cauta: Prisma.AnuntWhereInput = q
    ? { OR: [{ titlu: { contains: q, mode: "insensitive" } }, { externId: { contains: q } }, ...(/^\d+$/.test(q) ? [{ id: Number(q) }] : [])] }
    : {};
  const baza = { proprietarId: id, ...cauta };
  const [numarFile, anunturi, total] = await Promise.all([
    Promise.all((Object.keys(FILE) as Fila[]).map((f) => db.anunt.count({ where: { ...baza, ...FILE[f].where() } }))),
    db.anunt.findMany({
      where: { ...baza, ...FILE[fila].where() },
      select: { id: true, titlu: true, pret: true, tranzactie: true, oras: true, zona: true, moderare: true, motivModerare: true, expiraLa: true, publicatLa: true, vizualizari: true, afisariTelefon: true, externId: true, sursaLink: true },
      orderBy: { publicatLa: "desc" },
      skip: (pagina - 1) * PE_PAGINA,
      take: PE_PAGINA,
    }),
    db.anunt.count({ where: { ...baza, ...FILE[fila].where() } }),
  ]);
  const pagini = Math.max(1, Math.ceil(total / PE_PAGINA));
  const link = (o: { fila?: Fila; pagina?: number }) => {
    const p = new URLSearchParams();
    const f = o.fila ?? fila;
    if (f !== "toate") p.set("fila", f);
    if (o.pagina && o.pagina > 1) p.set("pagina", String(o.pagina));
    if (q) p.set("q", q);
    const s = p.toString();
    return `/admin/conturi/${id}${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <p className="muted small"><Link href="/admin/conturi">← Conturi</Link></p>
      <h1>{cont.nume}</h1>
      <p className="muted">
        {TIPURI[cont.tip] ?? cont.tip} · {cont.oras}, jud. {cont.judet} · {cont.email ?? "fără email"} · {cont.telefon}
        {cont.tip === "agentie" && <> · <Link href={`/agentii/${cont.slug}`}>profil public</Link></>}
      </p>
      {(cont.tip === "firma" || cont.tip === "dezvoltator") && <MutaTip key={cont.tip} id={cont.id} tip={cont.tip} />}
      {cont.tip === "agentie" && cont.agentieConfirmataLa && <CheieImport id={cont.id} areCheie={!!cont.apiCheieHash} />}
      {cont.tip === "agentie" && cont.agentieConfirmataLa && <AgentPeAnunt id={cont.id} pornit={cont.agentPeAnunt} />}
      {cont.tip === "agentie" && cont.agentieConfirmataLa && (
        <details className="cheie-import">
          <summary><b>Pozele agenților</b></summary>
          <PozeAgenti proprietarId={cont.id} acces={{ fel: "panou", id: cont.id }} />
        </details>
      )}

      <nav className="file-cont" aria-label="Stare anunțuri">
        {(Object.keys(FILE) as Fila[]).map((f, i) => (
          <Link key={f} href={link({ fila: f })} className={f === fila ? "activ" : undefined} aria-current={f === fila ? "page" : undefined}>
            {FILE[f].titlu} ({nr(numarFile[i])})
          </Link>
        ))}
      </nav>

      <form className="filtre" action={`/admin/conturi/${id}`}>
        {fila !== "toate" && <input type="hidden" name="fila" value={fila} />}
        <input name="q" defaultValue={q} placeholder="Titlu, cod agenție sau numărul anunțului" />
        <button type="submit">Caută</button>
      </form>

      {anunturi.length === 0 ? (
        <p className="muted">Niciun anunț aici.</p>
      ) : (
        <div className="tabel-wrap">
          <table className="tabel">
            <thead>
              <tr><th>Nr.</th><th>Anunț</th><th>Preț</th><th>Localitate</th><th>Stare</th><th>Publicat</th><th>Vizualizări</th><th>Telefon afișat</th></tr>
            </thead>
            <tbody>
              {anunturi.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/anunt/${a.id}`}>#{a.id}</Link></td>
                  <td>
                    <Link href={`/anunt/${a.id}`}>{a.titlu}</Link>
                    {a.externId && <span className="muted small"> · cod {a.externId}</span>}
                    {a.sursaLink && <> · <a href={a.sursaLink} className="small" target="_blank" rel="noopener noreferrer">pe site-ul lor</a></>}
                  </td>
                  <td>{nr(a.pret)} {a.tranzactie === "inchiriere" ? "€/lună" : "€"}</td>
                  <td>{a.oras}{a.zona ? `, ${a.zona}` : ""}</td>
                  <td>{stare(a)}{a.motivModerare && a.moderare !== "ok" && a.expiraLa > new Date() && <span className="muted small"> · {a.motivModerare}</span>}</td>
                  <td>{zi(a.publicatLa)}</td>
                  <td>{nr(a.vizualizari)}</td>
                  <td>{nr(a.afisariTelefon)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagini > 1 && (
        <nav className="paginare" aria-label="Pagini">
          {Array.from({ length: pagini }, (_, i) => i + 1).map((n) =>
            n === pagina ? <span key={n} aria-current="page">{n}</span> : <Link key={n} href={link({ pagina: n })}>{n}</Link>,
          )}
        </nav>
      )}
    </>
  );
}
