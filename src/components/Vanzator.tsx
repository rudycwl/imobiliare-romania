import Link from "next/link";
import type { Utilizator } from "@/modules/types";
import { TIPURI_UTILIZATOR } from "@/lib/etichete";

export function Vanzator({ u, agent, pozaAgent, codOferta, idIntern }: { u: Utilizator; agent?: string | null; pozaAgent?: string | null; codOferta?: string | null; idIntern?: number }) {
  return (
    <div className="vanzator">
      {agent && pozaAgent ? (
        // eslint-disable-next-line @next/next/no-img-element -- poza vine direct din stocare
        <img className="avatar poza-agent" src={pozaAgent} alt={`Agent: ${agent}`} width={72} height={72} />
      ) : (
        <div className="avatar" style={{ background: u.culoare }}>{u.nume[0]}</div>
      )}
      <div>
        <span className={`badge badge-${u.tip}`}>{TIPURI_UTILIZATOR[u.tip]}</span>
        {/* 08.12.2026 (Rudy): insigna publică „Agenție Fondatoare” scoasă – „scoate, oricum nu am făcut nimic cu ele”. Oferta rămâne doar în contul agenției. */}
        <div>
          {u.tip === "agentie" ? <Link href={`/agentii/${u.slug}`}><strong>{u.nume}</strong></Link> : <strong>{u.nume}</strong>}
        </div>
        {agent && <div className="small">Agent: <strong>{agent}</strong></div>}
        {codOferta && <div className="muted small">ID ofertă agenție: {codOferta}</div>}
        {/* Regulă (Rudy, 20.12.2026): numărul anunțului de pe CheiaMea apare la toate anunțurile, sub cel al agenției dacă există. */}
        {idIntern && <div className="muted small">ID intern: {idIntern}</div>}
        {u.cui && <div className="muted small">CUI {u.cui}</div>}
      </div>
    </div>
  );
}
