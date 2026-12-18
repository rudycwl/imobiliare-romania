// Agentul de pe anunț (nume + telefon), la agențiile care au pornit „Agentul pe fiecare anunț” din Setări cont.

export type Agent = { agentNume: string | null; agentTelefon: string | null };

/** „+40756334436”, „0756-33.44.36”, „0040 756 334 436” → „0756334436”; null dacă nu e un număr românesc. */
export function telefonRo(v: string): string | null {
  const c = v.replace(/\D/g, "").replace(/^(?:00)?40(?=\d{9}$)/, "0");
  return /^0[2379]\d{8}$/.test(c) ? c : null;
}

/** Coloanele „agent” și „telefonAgent” dintr-un rând de import. Fără nume nu punem telefonul: nu s-ar ști al cui e. */
export function agentDinRand(r: Record<string, string>): Agent {
  const nume = (r.agent ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (nume.length < 2) return { agentNume: null, agentTelefon: null };
  return { agentNume: nume, agentTelefon: telefonRo(r.telefonAgent ?? "") };
}
