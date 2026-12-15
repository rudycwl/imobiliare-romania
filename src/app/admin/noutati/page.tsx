import type { Metadata } from "next";
import { cerePanou } from "@/lib/panou";
import { db } from "@/lib/db";
import { destinatariNoutati, paragrafe } from "@/lib/noutati";
import { ButonCuConfirmare } from "@/components/ButonCuConfirmare";
import { salveazaNoutate, stergeNoutate, trimite } from "./actiuni";

export const metadata: Metadata = { title: "Noutăți pentru agenții", robots: { index: false } };
export const dynamic = "force-dynamic";

const data = (d: Date) =>
  new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format(d);

export default async function NoutatiPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await cerePanou();
  const { m } = await searchParams;
  const [noutati, destinatari] = await Promise.all([
    db.noutate.findMany({ orderBy: { creatLa: "desc" }, take: 30 }),
    destinatariNoutati(),
  ]);
  const deTrimis = noutati.filter((n) => !n.trimisLa);
  const trimise = noutati.filter((n) => n.trimisLa);

  return (
    <div className="pagina-noutati">
      <h1>Noutăți pentru agenții</h1>
      <p className="muted">
        Emailuri despre funcțiile noi din CheiaMea. Pleacă doar când apeși „Trimite”, la agențiile confirmate care nu s-au dezabonat
        ({destinatari.length} acum). Fiecare email are linkul de dezabonare.
      </p>
      {m && <p className="succes">{m}</p>}

      <h2>De trimis ({deTrimis.length})</h2>
      {deTrimis.length === 0 && <p className="muted">Nicio noutate pregătită.</p>}
      {deTrimis.map((n) => (
        <section key={n.id} className="noutate">
          <p className="noutate-subiect">{n.subiect}</p>
          <div className="noutate-text">
            {paragrafe(n.text).map((p, i) => <p key={i}>{p}</p>)}
            {n.butonText && n.butonLink && <p><span className="buton">{n.butonText}</span> <span className="muted">→ {n.butonLink}</span></p>}
          </div>
          <form className="filtre">
            <input type="hidden" name="id" value={n.id} />
            <ButonCuConfirmare
              actiune={trimite}
              text={`Trimite la ${destinatari.length} agenții`}
              intrebare={`Trimiți „${n.subiect}” la ${destinatari.length} agenții? Nu se poate anula.`}
            />
            <ButonCuConfirmare actiune={stergeNoutate} className="secundar" text="Șterge" intrebare="Ștergi această noutate netrimisă?" />
          </form>
          <details>
            <summary>Modifică textul</summary>
            <FormularNoutate n={n} />
          </details>
        </section>
      ))}

      <h2>Noutate nouă</h2>
      <FormularNoutate />

      <h2>Cine primește ({destinatari.length})</h2>
      <ul className="muted">
        {destinatari.map((d) => <li key={d.id}>{d.nume}</li>)}
      </ul>

      {trimise.length > 0 && (
        <>
          <h2>Trimise</h2>
          <div className="tabel-wrap">
            <table className="tabel">
              <thead><tr><th>Subiect</th><th>Când</th><th>Trimise</th></tr></thead>
              <tbody>
                {trimise.map((n) => (
                  <tr key={n.id}><td>{n.subiect}</td><td>{data(n.trimisLa!)}</td><td>{n.trimise} din {n.destinatari}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function FormularNoutate({ n }: { n?: { id: number; subiect: string; text: string; butonText: string | null; butonLink: string | null } }) {
  return (
    <form action={salveazaNoutate} className="formular-noutate">
      {n && <input type="hidden" name="id" value={n.id} />}
      <label>Subiect<input name="subiect" defaultValue={n?.subiect} maxLength={150} required /></label>
      <label>Text (paragrafele despărțite de un rând gol)<textarea name="text" defaultValue={n?.text} rows={8} maxLength={4000} required /></label>
      <label>Textul butonului (opțional)<input name="butonText" defaultValue={n?.butonText ?? ""} maxLength={60} /></label>
      <label>Linkul butonului, pe cheiamea.ro (opțional)<input name="butonLink" defaultValue={n?.butonLink ?? ""} maxLength={300} placeholder="https://cheiamea.ro/cont" /></label>
      <button type="submit">Salvează</button>
    </form>
  );
}
