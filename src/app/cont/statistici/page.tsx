import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { utilizatorCurent } from "@/lib/auth";
import { db } from "@/lib/db";
import { ziRomania } from "@/lib/zi-romania";
import { CadruCont } from "../CadruCont";

export const metadata: Metadata = { title: "Statistici", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Numărarea pe zile a pornit pe 17.12.2026 (PR #218); înainte există doar totalurile din „Anunțurile mele”. */
const DE_LA = "17.12.2026";
const LUNI = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"];

function inceputLuna(zi: Date, inapoi = 0) {
  return new Date(Date.UTC(zi.getUTCFullYear(), zi.getUTCMonth() - inapoi, 1));
}

/** Diferența față de aceleași zile din luna trecută (1–azi), doar când luna trecută are date. */
function fata(acum: number, inainte: number) {
  if (!inainte) return null;
  const p = Math.round(((acum - inainte) / inainte) * 100);
  return { text: p === 0 ? "la fel ca luna trecută, în aceleași zile" : `${p > 0 ? "+" : ""}${p}% față de aceleași zile din luna trecută`, sus: p >= 0 };
}
const nr = (n: number) => n.toLocaleString("ro-RO");

export default async function StatisticiPage() {
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare?inapoi=/cont/statistici");
  const azi = ziRomania();
  const lunaAceasta = inceputLuna(azi);
  const lunaTrecuta = inceputLuna(azi, 1);
  const acum30 = new Date(azi.getTime() - 29 * 86_400_000);
  // Pentru comparație: aceleași zile din luna trecută (ex. 1–17 noiembrie față de 1–17 decembrie).
  const ziuaLunii = azi.getUTCDate();

  const anunturi = await db.anunt.findMany({
    where: { proprietarId: u.id, moderare: "ok", expiraLa: { gt: new Date() } },
    select: { id: true, titlu: true, _count: { select: { favorite: true } } },
    take: 5000,
  });
  const ids = anunturi.map((a) => a.id);
  const zile = ids.length
    ? await db.statisticaZi.findMany({ where: { anuntId: { in: ids }, zi: { gte: lunaTrecuta < acum30 ? lunaTrecuta : acum30 } }, select: { anuntId: true, zi: true, vizualizari: true, telefon: true } })
    : [];

  const pe = new Map<number, { v: number; t: number; vT: number; tT: number }>();
  const comp = { v: 0, t: 0 };
  const peZi = new Map<string, { v: number; t: number }>();
  for (const r of zile) {
    const x = pe.get(r.anuntId) ?? { v: 0, t: 0, vT: 0, tT: 0 };
    if (r.zi >= lunaAceasta) { x.v += r.vizualizari; x.t += r.telefon; } else if (r.zi >= lunaTrecuta) {
      x.vT += r.vizualizari; x.tT += r.telefon;
      if (r.zi.getUTCDate() <= ziuaLunii) { comp.v += r.vizualizari; comp.t += r.telefon; }
    }
    pe.set(r.anuntId, x);
    if (r.zi >= acum30) {
      const k = r.zi.toISOString().slice(0, 10);
      const z = peZi.get(k) ?? { v: 0, t: 0 };
      z.v += r.vizualizari; z.t += r.telefon;
      peZi.set(k, z);
    }
  }
  const rand = anunturi
    .map((a) => ({ ...a, s: pe.get(a.id) ?? { v: 0, t: 0, vT: 0, tT: 0 }, fav: a._count.favorite }))
    .sort((a, b) => b.s.v - a.s.v || b.s.t - a.s.t);
  const total = rand.reduce((s, r) => ({ v: s.v + r.s.v, t: s.t + r.s.t, vT: s.vT + r.s.vT, tT: s.tT + r.s.tT, fav: s.fav + r.fav }), { v: 0, t: 0, vT: 0, tT: 0, fav: 0 });
  const zile30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(acum30.getTime() + i * 86_400_000);
    const k = d.toISOString().slice(0, 10);
    return { k, eticheta: `${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`, ...(peZi.get(k) ?? { v: 0, t: 0 }) };
  });
  const max = Math.max(1, ...zile30.map((z) => z.v));
  const numeLuna = LUNI[azi.getUTCMonth()];

  return (
    <CadruCont u={u}>
      <h1>📊 Statistici</h1>
      <p className="muted">Câți oameni au deschis anunțurile tale și câți au apăsat pe „Sună”, pe luni. Numărăm pe zile din {DE_LA}; vizitele tale și ale roboților nu se numără.</p>
      <div className="cifre-cont">
        <Cifra n={total.v} text={`vizualizări în ${numeLuna}`} f={fata(total.v, comp.v)} />
        <Cifra n={total.t} text={`apăsări pe „Sună” în ${numeLuna}`} f={fata(total.t, comp.t)} />
        <div><strong>{nr(total.fav)}</strong><span className="muted small">salvări la favorite (anunțuri active)</span></div>
      </div>

      <h2>Ultimele 30 de zile</h2>
      <div className="grafic-cont-zile" role="img" aria-label={`Vizualizări pe zile, ultimele 30 de zile: în total ${zile30.reduce((s, z) => s + z.v, 0)}`}>
        {zile30.map((z) => (
          <div key={z.k} className="zi" title={`${z.eticheta}: ${z.v} vizualizări, ${z.t} apăsări pe „Sună”`}>
            <span className="bara" style={{ height: `${Math.round((z.v / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="grafic-cont-axa small muted"><span>{zile30[0].eticheta}</span><span>{zile30[29].eticheta}</span></div>

      <h2>Pe anunțuri</h2>
      {rand.length ? (
        <div className="tabel-wrap">
          <table className="tabel">
            <thead>
              <tr><th>Anunț</th><th>Vizualizări {numeLuna}</th><th>Luna trecută (toată)</th><th>„Sună” {numeLuna}</th><th>Luna trecută (toată)</th><th>Favorite</th></tr>
            </thead>
            <tbody>
              {rand.slice(0, 500).map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/anunt/${r.id}`}>{r.titlu}</Link></td>
                  <td>{nr(r.s.v)}</td><td className="muted">{nr(r.s.vT)}</td><td>{nr(r.s.t)}</td><td className="muted">{nr(r.s.tT)}</td><td>{nr(r.fav)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Nu ai anunțuri active. <Link href="/cont/anunt-nou">Adaugă un anunț</Link>.</p>
      )}
    </CadruCont>
  );
}

function Cifra({ n, text, f }: { n: number; text: string; f: { text: string; sus: boolean } | null }) {
  return (
    <div>
      <strong>{nr(n)}</strong>
      <span className="muted small">{text}</span>
      {f && <span className={`small ${f.sus ? "cifra-sus" : "cifra-jos"}`}>{f.text}</span>}
    </div>
  );
}
