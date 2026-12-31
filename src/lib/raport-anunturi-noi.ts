// Anunțurile noi pentru ERP (Rudy, 14.12.2026: „rezolv-o cu raportările de anunțuri noi în ERP”).
// „Nou” = publicat prima dată în ziua respectivă (publicatLa; reactualizările mută doar `ordine`), zilele pe ora României.
// Anunțurile șterse definitiv nu mai apar (nu mai există în bază).

export type RandZi = { zi: string; tip: string; importat: boolean; n: number; active: number };

export type ZiNoi = { zi: string; total: number; active: number; importate: number; peTip: Record<string, number> };
export type Perioada = { total: number; active: number; importate: number; peTip: Record<string, number> };
export type RaportAnunturiNoi = { azi: Perioada; ieri: Perioada; z7: Perioada; z30: Perioada; zile: ZiNoi[] };

/** Ziua calendaristică (AAAA-LL-ZZ) în România pentru un moment dat. */
export function ziRo(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Ziua cu `n` zile înainte de `zi` (AAAA-LL-ZZ, aritmetică pe calendar, fără ore). */
export function ziInainte(zi: string, n: number): string {
  const d = new Date(`${zi}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

const gol = (): Perioada => ({ total: 0, active: 0, importate: 0, peTip: {} });
function adauga(p: Perioada, r: RandZi) {
  p.total += r.n;
  p.active += r.active;
  if (r.importat) p.importate += r.n;
  p.peTip[r.tip] = (p.peTip[r.tip] ?? 0) + r.n;
}

/**
 * Din rândurile grupate (zi × tip cont × importat) face: azi, ieri, ultimele 7 zile (cu azi), ultimele 30 de zile (cu azi)
 * și lista pe zile pentru cele 30 de zile (și zilele fără anunțuri, cu 0), cea mai veche prima.
 */
export function raportAnunturiNoi(randuri: RandZi[], acum = new Date()): RaportAnunturiNoi {
  const azi = ziRo(acum), ieri = ziInainte(azi, 1), de7 = ziInainte(azi, 6), de30 = ziInainte(azi, 29);
  const r: RaportAnunturiNoi = { azi: gol(), ieri: gol(), z7: gol(), z30: gol(), zile: [] };
  const peZi = new Map<string, ZiNoi>();
  for (let i = 29; i >= 0; i--) {
    const zi = ziInainte(azi, i);
    peZi.set(zi, { zi, total: 0, active: 0, importate: 0, peTip: {} });
  }
  for (const x of randuri) {
    if (x.zi < de30 || x.zi > azi) continue;
    if (x.zi === azi) adauga(r.azi, x);
    if (x.zi === ieri) adauga(r.ieri, x);
    if (x.zi >= de7) adauga(r.z7, x);
    adauga(r.z30, x);
    const z = peZi.get(x.zi);
    if (z) adauga(z, x);
  }
  r.zile = [...peZi.values()];
  return r;
}
