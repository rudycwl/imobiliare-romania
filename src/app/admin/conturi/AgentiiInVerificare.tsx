import { db } from "@/lib/db";
import { coreleaza } from "@/lib/anaf";
import { confirmaAgentie } from "./actiuni";

const da = (b: boolean) => (b ? "✓" : "✗");

/** Agențiile înscrise fără corelare automată: le confirmăm după ce verificăm că CUI-ul e al agenției. */
export async function AgentiiInVerificare() {
  const lista = await db.utilizator.findMany({
    where: { tip: "agentie", stersLa: null, agentieConfirmataLa: null },
    orderBy: { creatLa: "desc" },
    select: { id: true, nume: true, contact: true, email: true, telefon: true, cui: true, site: true, anafDenumire: true, anafCaen: true, anafEroare: true, oras: true, judet: true },
  });
  if (!lista.length) return <p className="muted">Nicio agenție în verificare.</p>;
  return (
    <div className="tabel-wrap">
      <table className="tabel">
        <thead>
          <tr><th>Declarat</th><th>ANAF (CUI)</th><th>Corelare</th><th></th></tr>
        </thead>
        <tbody>
          {lista.map((a) => {
            const c = a.anafDenumire ? coreleaza(a.anafDenumire, { denumire: a.nume, email: a.email ?? "", site: a.site }) : null;
            return (
              <tr key={a.id}>
                <td>
                  <strong>{a.nume}</strong>
                  <div className="muted small">{a.contact} · {a.email} · {a.telefon}{a.site ? <> · <a href={/^https?:/i.test(a.site) ? a.site : `https://${a.site}`} target="_blank" rel="noopener noreferrer">{a.site}</a></> : null}</div>
                  <div className="muted small">{a.oras}, jud. {a.judet}</div>
                </td>
                <td>
                  {a.anafDenumire ?? <span className="muted">ANAF n-a răspuns la înscriere{a.anafEroare ? ` (${a.anafEroare})` : ""}</span>}
                  <div className="muted small">CUI {a.cui}{a.anafCaen ? ` · CAEN ${a.anafCaen}${a.anafCaen === "6831" ? " (agenții imobiliare)" : ""}` : ""}</div>
                </td>
                <td className="small">{c ? <>denumire {da(c.denumire)} · email {da(c.email)} · site {da(c.site)}</> : "—"}</td>
                <td>
                  <form action={confirmaAgentie}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit">Confirmă agenția</button>
                  </form>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
