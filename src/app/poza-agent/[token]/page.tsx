import type { Metadata } from "next";
import { PozaAgent } from "@/components/agenti/PozaAgent";
import { db } from "@/lib/db";
import { areAgent, citesteToken, pozaAgentului } from "@/lib/poza-agent";

export const metadata: Metadata = { title: "Poza ta de agent", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

/** Pagina personală a agentului: își pune poza, fără cont. Linkul i-l trimite agenția. */
export default async function PozaAgentPage({ params }: { params: Promise<{ token: string }> }) {
  const token = decodeURIComponent((await params).token);
  const t = citesteToken(token);
  if (!t || !(await areAgent(t.proprietarId, t.nume)))
    return (
      <div className="ingust">
        <h1>Linkul nu mai e valabil</h1>
        <p>Cere agenției un link nou, din Contul meu → Setări → Pozele agenților.</p>
      </div>
    );
  const ag = await db.utilizator.findUnique({ where: { id: t.proprietarId }, select: { nume: true } });
  return (
    <div className="ingust">
      <h1>Poza ta de agent</h1>
      <p>
        Poza apare public pe CheiaMea, lângă numele tău, la anunțurile <strong>{ag?.nume}</strong> de care te ocupi. O poți schimba sau șterge oricând de aici, cât timp linkul e valabil.
      </p>
      <div className="agent-singur">
        <PozaAgent acces={{ fel: "link", token }} nume={t.nume} poza={await pozaAgentului(t.proprietarId, t.nume)} />
      </div>
      <p className="muted small">Alege o poză în care ți se vede bine fața. O decupăm pătrat, automat.</p>
    </div>
  );
}
