import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { db } from "./db";
import { urlPublic } from "./stocare";

// Pozele agenților. Le pune agenția din Setări cont, administratorul din panou sau chiar agentul, cu linkul lui personal.

const ZILE_LINK = 30;
const cheie = () => createHash("sha256").update(`poza-agent:${process.env.DATABASE_URL ?? ""}`).digest();
const semneaza = (t: string) => createHmac("sha256", cheie()).update(t).digest("base64url");

/** Linkul personal al unui agent: îi permite doar să-și pună sau să-și șteargă poza lui. Valabil 30 de zile. */
export function tokenAgent(proprietarId: string, nume: string, acum = Date.now()): string {
  const date = Buffer.from(JSON.stringify([proprietarId, nume, acum + ZILE_LINK * 24 * 3600_000])).toString("base64url");
  return `${date}.${semneaza(date)}`;
}

export function citesteToken(token: string, acum = Date.now()): { proprietarId: string; nume: string } | null {
  const [date, sig] = token.split(".");
  if (!date || !sig) return null;
  const a = Buffer.from(semneaza(date));
  const b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [proprietarId, nume, expira] = JSON.parse(Buffer.from(date, "base64url").toString()) as [string, string, number];
  return expira > acum ? { proprietarId, nume } : null;
}

export async function pozaAgentului(proprietarId: string, nume: string): Promise<string | null> {
  const p = await db.pozaAgent.findUnique({ where: { proprietarId_nume: { proprietarId, nume } }, select: { cheie: true } });
  return p && urlPublic(p.cheie);
}

/** Agenții de pe anunțurile agenției, cu poza și numărul de anunțuri; cei cu mai multe anunțuri, primii. */
export async function agentiiAgentiei(proprietarId: string) {
  const [grup, poze] = await Promise.all([
    db.anunt.groupBy({ by: ["agentNume"], where: { proprietarId, agentNume: { not: null } }, _count: true }),
    db.pozaAgent.findMany({ where: { proprietarId } }),
  ]);
  return grup
    .map((g) => ({ nume: g.agentNume!, anunturi: g._count, poza: poze.find((p) => p.nume === g.agentNume) }))
    .map((a) => ({ ...a, poza: a.poza ? urlPublic(a.poza.cheie) : null }))
    .sort((a, b) => b.anunturi - a.anunturi || a.nume.localeCompare(b.nume, "ro"));
}

export const areAgent = async (proprietarId: string, nume: string) =>
  !!(await db.anunt.findFirst({ where: { proprietarId, agentNume: nume, proprietar: { tip: "agentie", stersLa: null } }, select: { id: true } }));
