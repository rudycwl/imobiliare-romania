// Grafice simple, desenate pe server (fără biblioteci): bare orizontale și evoluția pe zile.
// Rudy 09.12.2026: „vreau si interpretare grafic la toate datele din pagina”.

const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);

export type Rand = { eticheta: string; valoare: number; detaliu?: string };

/** Bare orizontale, cea mai mare umple lățimea; procentul e din total. */
export function Bare({ randuri, total, max = 10 }: { randuri: Rand[]; total?: number; max?: number }) {
  const lista = randuri.slice(0, max);
  const tot = total ?? randuri.reduce((s, r) => s + r.valoare, 0);
  const sus = Math.max(1, ...lista.map((r) => r.valoare));
  return (
    <div className="grafic-bare" role="img" aria-label={lista.map((r) => `${r.eticheta}: ${r.valoare}`).join(", ")}>
      {lista.map((r) => (
        <div key={r.eticheta + (r.detaliu ?? "")} className="gb-rand">
          <span className="gb-eticheta" title={r.eticheta}>
            {r.eticheta}
            {r.detaliu && <span className="muted"> · {r.detaliu}</span>}
          </span>
          <span className="gb-pista">
            <span className="gb-bara" style={{ width: `${(r.valoare / sus) * 100}%` }} />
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

/** Vizitele pe zile: coloane, cu media și ziua de vârf notate. */
export function Zile({ zile }: { zile: { zi: string; vizite: number }[] }) {
  const W = 720;
  const H = 180;
  const sus = 22;
  const jos = 26;
  const sus2 = Math.max(1, ...zile.map((z) => z.vizite));
  const lat = W / Math.max(1, zile.length);
  const medie = zile.reduce((s, z) => s + z.vizite, 0) / Math.max(1, zile.length);
  const y = (v: number) => sus + (H - sus - jos) * (1 - v / sus2);
  const pas = Math.max(1, Math.ceil(zile.length / 8));
  return (
    <div className="grafic-zile">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Vizite pe zi, media ${Math.round(medie)}`}>
        {zile.map((z, i) => (
          <rect key={z.zi} x={i * lat + 1} y={y(z.vizite)} width={Math.max(1, lat - 2)} height={H - jos - y(z.vizite)} className="gz-coloana">
            <title>{`${z.zi}: ${z.vizite} vizite`}</title>
          </rect>
        ))}
        <line x1={0} x2={W} y1={y(medie)} y2={y(medie)} className="gz-medie" />
        <text x={W - 4} y={y(medie) - 5} textAnchor="end" className="gz-text">media {nr(Math.round(medie))}/zi</text>
        {zile.map((z, i) =>
          i % pas === 0 ? (
            <text key={z.zi} x={i * lat + lat / 2} y={H - 8} textAnchor="middle" className="gz-text">{z.zi.slice(0, 5)}</text>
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
