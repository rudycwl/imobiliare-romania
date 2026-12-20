"use client";

import { useActionState } from "react";
import { comutaAgentPeAnunt } from "./agent-actiuni";

/** Aceeași opțiune ca în Setări cont al agenției. */
export function AgentPeAnunt({ id, pornit }: { id: string; pornit: boolean }) {
  const [, actiune, inLucru] = useActionState(comutaAgentPeAnunt, undefined);
  return (
    <form action={actiune} className="cheie-import">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="porneste" value={pornit ? "0" : "1"} />
      <p className="small">
        <b>Agentul pe anunțuri: {pornit ? "pornit" : "oprit"}.</b>{" "}
        {pornit
          ? "Pe fiecare anunț apar numele și telefonul agentului, plus ID-ul ofertei."
          : "Pe anunțuri apare telefonul agenției. Pornește doar dacă agenția a cerut în scris să apară agenții."}
      </p>
      <button type="submit" className="buton secundar" disabled={inLucru}>{inLucru ? "Se salvează…" : pornit ? "Oprește" : "Pornește"}</button>
    </form>
  );
}
