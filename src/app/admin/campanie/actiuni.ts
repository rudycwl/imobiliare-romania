"use server";

import { cerePanou } from "@/lib/panou";
import { trimiteEmailDetaliat } from "@/lib/email";
import { citesteDestinatari, EXPEDITOR_CAMPANIE, MAXIM_PE_TRIMITERE, mesajCampanie, SUBSOL_CAMPANIE, type TipDestinatar } from "@/lib/campanie-agentii";

export type RezultatCampanie = { mesaj: string; ok: boolean; trimise?: string[]; esuate?: { email: string; motiv: string }[]; respinse?: string[] };

const pauza = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** „test”: trimite primul mesaj din listă doar la adminul logat. „trimite”: tuturor, câte unul pe destinatar, de la agentii@. */
export async function trimiteCampanie(_: RezultatCampanie | null, form: FormData): Promise<RezultatCampanie> {
  const admin = await cerePanou();
  const tip: TipDestinatar = form.get("tip") === "dezvoltator" ? "dezvoltator" : "agentie";
  const mod = form.get("mod") === "trimite" ? "trimite" : "test";
  const { destinatari, respinse } = citesteDestinatari(String(form.get("lista") ?? ""));
  if (!destinatari.length) return { ok: false, mesaj: "Lista nu are nicio adresă validă.", respinse };
  if (destinatari.length > MAXIM_PE_TRIMITERE) return { ok: false, mesaj: `Lista are ${destinatari.length} adrese; trimite cel mult ${MAXIM_PE_TRIMITERE} odată.`, respinse };
  if (mod === "trimite" && form.get("confirm") !== "da") return { ok: false, mesaj: "Bifează confirmarea înainte de trimitere.", respinse };

  const antete = { "List-Unsubscribe": `<mailto:${EXPEDITOR_CAMPANIE}?subject=Dezabonare>` };
  if (mod === "test") {
    const m = mesajCampanie(tip, destinatari[0]);
    const r = await trimiteEmailDetaliat({ catre: admin.email!, subiect: `[TEST] ${m.subiect}`, paragrafe: m.paragrafe, subsol: SUBSOL_CAMPANIE, de: EXPEDITOR_CAMPANIE, raspunsLa: EXPEDITOR_CAMPANIE, antete, faraSemnatura: true });
    return r.ok
      ? { ok: true, mesaj: `Test trimis la ${admin.email} (mesajul pentru ${destinatari[0].email}). Lista are ${destinatari.length} adrese valide.`, respinse }
      : { ok: false, mesaj: `Testul n-a plecat: ${r.motiv}`, respinse };
  }

  const trimise: string[] = [];
  const esuate: { email: string; motiv: string }[] = [];
  for (const d of destinatari) {
    const m = mesajCampanie(tip, d);
    const r = await trimiteEmailDetaliat({ catre: d.email, subiect: m.subiect, paragrafe: m.paragrafe, subsol: SUBSOL_CAMPANIE, de: EXPEDITOR_CAMPANIE, raspunsLa: EXPEDITOR_CAMPANIE, antete, faraSemnatura: true });
    if (r.ok) trimise.push(d.email);
    else esuate.push({ email: d.email, motiv: r.motiv ?? "necunoscut" });
    // La primele 3 eșecuri la rând (ex. expeditor neverificat), ne oprim: restul ar eșua la fel.
    if (!trimise.length && esuate.length >= 3) break;
    await pauza(250);
  }
  // Evidența în căsuța agentii@ (în loc de „Trimise”): cine a primit și cine nu.
  await trimiteEmailDetaliat({
    catre: EXPEDITOR_CAMPANIE,
    subiect: `Raport campanie ${tip === "agentie" ? "agenții" : "dezvoltatori"}: ${trimise.length} trimise, ${esuate.length} eșuate`,
    paragrafe: [`Trimise (${trimise.length}):\n${trimise.join("\n") || "—"}`, `Eșuate (${esuate.length}):\n${esuate.map((x) => `${x.email} – ${x.motiv}`).join("\n") || "—"}`],
  });
  console.log(`Campanie ${tip}: ${trimise.length} trimise, ${esuate.length} eșuate`);
  return { ok: !esuate.length, mesaj: `${trimise.length} trimise, ${esuate.length} eșuate (din ${destinatari.length}).`, trimise, esuate, respinse };
}
