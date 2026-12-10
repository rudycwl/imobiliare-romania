// Grafice desenate pe server (fără biblioteci): bare colorate, inel (donut) pe părți din total și evoluția pe zile pe surse.
// Rudy 09.12.2026: „vreau si interpretare grafic la toate datele din pagina”.
// Rudy 10.12.2026: „vreau pe culori si vreau alt tip de grafic (chart)”.

const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);

/** Culori distincte, ușor de deosebit între ele (și pentru daltonism, în primele 6). */
export const CULORI = ["#2563EB", "#F97316", "#16A34A", "#9333EA", "#DC2626", "#0891B2", "#CA8A04", "#DB2777", "#64748B", "#0F766E"];
const culoare = (i: number) => CULORI[i % CULORI.length];

export type Rand = { eticheta: string; valoare: number; detaliu?: string };

/** Bare orizontale colorate, cea mai mare umple lățimea; procentul e din total. */
export function Bare({ randuri, total, max = 10 }: { randuri: Rand[]; total?: number; max?: number }) {
  const lista = randuri.slice(0, max);
  const tot = total ?? randuri.reduce((s, r) => s + r.valoare, 0);
  const sus = Math.max(1, ...lista.map((r) => r.valoare));
  return (
    <div className="grafic-bare" role="img" aria-label={lista.map((r) => `${r.eticheta}: ${r.valoare}`).join(", ")}>
      {lista.map((r, i) => (
        <div key={r.eticheta + (r.detaliu ?? "")} className="gb-rand">
          <span className="gb-eticheta" title={r.eticheta}>
            {r.eticheta}
            {r.detaliu && <span className="muted"> · {r.detaliu}</span>}
          </span>
          <span className="gb-pista">
            <span className="gb-bara" style={{ width: `${(r.valoare / sus) * 100}%`, background: culoare(i) }} />
          </span>
          <span className="gb-valoare">
            {nr(r.valoare)}
            {tot > 0 && <span className="muted"> {Math.round((r.valoare / tot) * 100)}%</span>}
          </span>
        </div>
      ))}
      {randuri.length > max && <p className="muted small">+ încă {randuri.length - max} în tabel</p>}
    </div>
  );
}

/** Inel (donut): părțile din total, fiecare cu culoarea ei, și legenda alături. Restul peste `max` intră în „Altele”. */
export function Inel({ randuri, max = 6, titlu, culoareFixa }: { randuri: Rand[]; max?: number; titlu: string; culoareFixa?: (eticheta: string, i: number) => string }) {
  const cul = (e: string, i: number) => (e === "Altele" ? "#94A3B8" : culoareFixa ? culoareFixa(e, i) : culoare(i));
  const sortate = [...randuri].sort((a, b) => b.valoare - a.valoare);
  const primele = sortate.slice(0, max);
  const rest = sortate.slice(max).reduce((s, r) => s + r.valoare, 0);
  const felii = rest > 0 ? [...primele, { eticheta: "Altele", valoare: rest }] : primele;
  const total = felii.reduce((s, r) => s + r.valoare, 0);
  const R = 70;
  const r = 44;
  let unghi = -Math.PI / 2;
  const arc = (v: number) => {
    const a0 = unghi;
    const a1 = unghi + (total ? (v / total) * Math.PI * 2 : 0);
    unghi = a1;
    if (a1 - a0 >= Math.PI * 2 - 1e-6) return `M ${R} 0 A ${R} ${R} 0 1 1 ${R - 0.01} 0 L ${R - 0.01} ${R - r} A ${r} ${r} 0 1 0 ${R} ${R - r} Z`;
    const p = (a: number, raza: number) => `${R + raza * Math.cos(a)} ${R + raza * Math.sin(a)}`;
    const mare = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${p(a0, R)} A ${R} ${R} 0 ${mare} 1 ${p(a1, R)} L ${p(a1, r)} A ${r} ${r} 0 ${mare} 0 ${p(a0, r)} Z`;
  };
  return (
    <div className="grafic-inel">
      <svg viewBox={`0 0 ${R * 2} ${R * 2}`} role="img" aria-label={`${titlu}: ${felii.map((f) => `${f.eticheta} ${f.valoare}`).join(", ")}`}>
        {felii.map((f, i) => (
          <path key={f.eticheta} d={arc(f.valoare)} fill={cul(f.eticheta, i)}>
            <title>{`${f.eticheta}: ${nr(f.valoare)}`}</title>
          </path>
        ))}
        <text x={R} y={R - 4} textAnchor="middle" className="gi-total">{nr(total)}</text>
        <text x={R} y={R + 14} textAnchor="middle" className="gi-sub">{titlu}</text>
      </svg>
      <ul className="gi-legenda">
        {felii.map((f, i) => (
          <li key={f.eticheta}>
            <span className="gi-punct" style={{ background: cul(f.eticheta, i) }} />
            <span className="gi-eticheta">{f.eticheta}</span>
            <span className="gi-valoare">{nr(f.valoare)} <span className="muted">{total ? Math.round((f.valoare / total) * 100) : 0}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type ZiPeSurse = { zi: string; valori: Record<string, number> };

/** Vizitele pe zile, pe surse: arii suprapuse colorate (fiecare sursă peste cea de dedesubt), cu media pe zi. */
export function ZileSurse({ zile, surse, culori }: { zile: ZiPeSurse[]; surse: string[]; culori?: Record<string, string> }) {
  const W = 720;
  const H = 200;
  const sus = 12;
  const jos = 24;
  const totaluri = zile.map((z) => surse.reduce((s, k) => s + (z.valori[k] ?? 0), 0));
  const maxim = Math.max(1, ...totaluri);
  const medie = totaluri.reduce((s, v) => s + v, 0) / Math.max(1, zile.length);
  const x = (i: number) => (zile.length <= 1 ? W / 2 : (i / (zile.length - 1)) * W);
  const y = (v: number) => sus + (H - sus - jos) * (1 - v / maxim);
  const pas = Math.max(1, Math.ceil(zile.length / 8));

  // Pentru fiecare sursă: marginea de jos = suma surselor de dedesubt, marginea de sus = aceasta + valoarea ei.
  const baza = zile.map(() => 0);
  const arii = surse.map((k, si) => {
    const jos0 = [...baza];
    const sus0 = zile.map((z, i) => (baza[i] += z.valori[k] ?? 0));
    const linieSus = sus0.map((v, i) => `${x(i)},${y(v)}`).join(" ");
    const linieJos = jos0.map((v, i) => `${x(i)},${y(v)}`).reverse().join(" ");
    return { k, culoare: culori?.[k] ?? culoare(si), puncte: `${linieSus} ${linieJos}`, linie: linieSus };
  });

  return (
    <div className="grafic-zile">
      <ul className="gi-legenda gi-orizontal">
        {arii.map((a) => (
          <li key={a.k}><span className="gi-punct" style={{ background: a.culoare }} />{a.k}</li>
        ))}
        <li><span className="gz-medie-semn" />media {nr(Math.round(medie))}/zi</li>
      </ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Vizite pe zi, pe surse; media ${Math.round(medie)} pe zi`}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={0} x2={W} y1={y(maxim * f)} y2={y(maxim * f)} className="gz-grila" />
        ))}
        {arii.map((a) => (
          <g key={a.k}>
            <polygon points={a.puncte} fill={a.culoare} fillOpacity={0.75} />
            <polyline points={a.linie} fill="none" stroke={a.culoare} strokeWidth={1.5} />
          </g>
        ))}
        <line x1={0} x2={W} y1={y(medie)} y2={y(medie)} className="gz-medie" />
        {zile.map((z, i) => (
          <rect key={z.zi} x={x(i) - W / zile.length / 2} y={sus} width={W / zile.length} height={H - sus - jos} fill="transparent">
            <title>{`${z.zi}: ${nr(totaluri[i])} vizite (${surse.filter((k) => z.valori[k]).map((k) => `${k} ${z.valori[k]}`).join(", ") || "niciuna"})`}</title>
          </rect>
        ))}
        {zile.map((z, i) =>
          i % pas === 0 ? (
            <text key={z.zi} x={Math.min(W - 16, Math.max(16, x(i)))} y={H - 6} textAnchor="middle" className="gz-text">{z.zi.slice(0, 5)}</text>
          ) : null,
        )}
      </svg>
    </div>
  );
}

/** Concluzia unei secțiuni, scoasă din cifre. */
export function Concluzie({ children }: { children: React.ReactNode }) {
  return <p className="concluzie">{children}</p>;
}
