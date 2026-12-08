import type { Metadata } from "next";
import { cerePanou } from "@/lib/panou";
import { emailConfigurat } from "@/lib/email";
import { EXPEDITOR_CAMPANIE, MAXIM_PE_TRIMITERE, mesajCampanie, SUBSOL_CAMPANIE } from "@/lib/campanie-agentii";
import { FormularCampanie } from "./Formular";

export const metadata: Metadata = { title: "Campanie agenții", robots: { index: false } };
export const dynamic = "force-dynamic";

const EXEMPLU = { email: "office@exemplu.ro", nume: "Exemplu Imobiliare", oras: "Iași" };

export default async function CampaniePage() {
  await cerePanou();
  const a = mesajCampanie("agentie", EXEMPLU);
  const d = mesajCampanie("dezvoltator", EXEMPLU);
  return (
    <>
      <h1>Campanie agenții și dezvoltatori</h1>
      <p className="muted">
        Mesajele pleacă prin Brevo de la {EXPEDITOR_CAMPANIE}, câte unul pe destinatar, cel mult {MAXIM_PE_TRIMITERE} la o apăsare. Răspunsurile vin în {EXPEDITOR_CAMPANIE}; acolo ajunge și raportul cu adresele trimise.
        Întâi „Trimite un test la mine”, apoi bifa și „Trimite tura”.
      </p>
      {!emailConfigurat() && <p className="eroare">Lipsește BREVO_API_KEY: nu se poate trimite nimic.</p>}
      <FormularCampanie />
      <h2>Textele (exemplu pentru „{EXEMPLU.nume}”, {EXEMPLU.oras})</h2>
      {[a, d].map((m, i) => (
        <details key={i} open={i === 0}>
          <summary><b>{i === 0 ? "Agenții" : "Dezvoltatori"}:</b> {m.subiect}</summary>
          {m.paragrafe.map((p, j) => <p key={j} style={{ whiteSpace: "pre-line" }}>{p}</p>)}
          <p className="small muted">{SUBSOL_CAMPANIE}</p>
        </details>
      ))}
    </>
  );
}
