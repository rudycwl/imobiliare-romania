import { adresaSite } from "@/lib/email";
import { textAnunturi } from "@/lib/etichete";
import { agentiiAgentiei, tokenAgent } from "@/lib/poza-agent";
import { PozaAgent } from "./PozaAgent";
import type { Acces } from "./actiuni";

/** Lista agenților agenției, fiecare cu poza lui și cu linkul prin care și-o poate pune singur. */
export async function PozeAgenti({ proprietarId, acces }: { proprietarId: string; acces: Acces }) {
  const agenti = await agentiiAgentiei(proprietarId);
  if (!agenti.length) return <p className="muted small">Agenții apar aici după ce vin anunțuri care au numele agentului.</p>;
  return (
    <>
      <p className="muted small">
        Poza apare pe anunțurile agentului, lângă nume. O puteți încărca aici sau îi trimiteți agentului linkul lui, ca să și-o pună singur, fără parolă.
      </p>
      <ul className="lista-agenti">
        {agenti.map((a) => (
          <li key={a.nume}>
            <PozaAgent acces={acces} nume={a.nume} anunturi={textAnunturi(a.anunturi)} poza={a.poza} link={`${adresaSite()}/poza-agent/${tokenAgent(proprietarId, a.nume)}`} />
          </li>
        ))}
      </ul>
    </>
  );
}
