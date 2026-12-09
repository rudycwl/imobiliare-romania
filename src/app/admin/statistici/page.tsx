import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cerePanou } from "@/lib/panou";
import { db } from "@/lib/db";
import { Bare, Concluzie, Zile } from "./Grafice";

export const metadata: Metadata = { title: "Statistici surse", robots: { index: false } };
export const dynamic = "force-dynamic";

const nr = (n: number) => new Intl.NumberFormat("ro-RO").format(n);
const ora = (d: Date) => new Intl.DateTimeFormat("ro-RO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format(d);

export default async function StatisticiPage({ searchParams }: { searchParams: Promise<{ zile?: string }> }) {
  const u = await cerePanou();
  const zile = Math.min(365, Math.max(1, Number((await searchParams).zile) || 30));
  const din = new Date(Date.now() - zile * 86_400_000);

  const [vizite, campanii, conturi, recomandatori, platforme, browsere, localitati, ultimele, peZi] = await Promise.all([
    db.vizita.groupBy({ by: ["sursa"], where: { creatLa: { gte: din } }, _count: true, orderBy: { _count: { sursa: "desc" } }, take: 30 }),
    db.vizita.groupBy({ by: ["sursa", "mediu", "campanie"], where: { creatLa: { gte: din }, campanie: { not: null } }, _count: true, orderBy: { _count: { sursa: "desc" } }, take: 30 }),
    db.utilizator.groupBy({ by: ["sursa", "tip"], where: { creatLa: { gte: din } }, _count: true, orderBy: { _count: { sursa: "desc" } } }),
    db.utilizator.findMany({
      where: { recomandari: { some: { creatLa: { gte: din } } } },
      select: { nume: true, tip: true, _count: { select: { recomandari: true } } },
      orderBy: { recomandari: { _count: "desc" } },
      take: 20,
    }),
    db.vizita.groupBy({ by: ["dispozitiv", "sistem"], where: { creatLa: { gte: din } }, _count: true, orderBy: { _count: { sistem: "desc" } }, take: 20 }),
    db.vizita.groupBy({ by: ["browser"], where: { creatLa: { gte: din } }, _count: true, orderBy: { _count: { browser: "desc" } }, take: 15 }),
    db.vizita.groupBy({ by: ["oras", "regiune", "tara"], where: { creatLa: { gte: din } }, _count: true, orderBy: { _count: { oras: "desc" } }, take: 40 }),
    db.vizita.findMany({ orderBy: { creatLa: "desc" }, take: 50 }),
    db.$queryRaw<{ zi: string; vizite: number }[]>`
      SELECT to_char(("creatLa" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Bucharest', 'DD.MM.YYYY') AS zi, count(*)::int AS vizite
      FROM "Vizita" WHERE "creatLa" >= ${din} GROUP BY 1`,
  ]);
  const totalVizite = vizite.reduce((s, v) => s + v._count, 0);

  // Toate zilele perioadei (și cele fără vizite), în ordine.
  const dupaZi = new Map(peZi.map((z) => [z.zi, z.vizite]));
  const fmtZi = new Intl.DateTimeFormat("ro-RO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Bucharest" });
  const zileLista = Array.from({ length: zile }, (_, i) => {
    const zi = fmtZi.format(new Date(Date.now() - (zile - 1 - i) * 86_400_000));
    return { zi, vizite: dupaZi.get(zi) ?? 0 };
  });
  const suma = (l: { vizite: number }[]) => l.reduce((s, z) => s + z.vizite, 0);
  const ult7 = suma(zileLista.slice(-7));
  const ant7 = suma(zileLista.slice(-14, -7));
  const varf = zileLista.reduce((a, b) => (b.vizite > a.vizite ? b : a), zileLista[0]);
  const proc = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);

  const direct = vizite.find((v) => v.sursa === "direct")?._count ?? 0;
  const faraDirect = vizite.filter((v) => v.sursa !== "direct");
  const totalPlat = platforme.reduce((s, p) => s + p._count, 0);
  const peDispozitiv = (d: string) => platforme.filter((p) => p.dispozitiv === d).reduce((s, p) => s + p._count, 0);
  const linuxCalc = platforme.filter((p) => p.dispozitiv === "Calculator" && p.sistem === "Linux").reduce((s, p) => s + p._count, 0);
  const totalBrowser = browsere.reduce((s, b) => s + b._count, 0);
  const totalLoc = localitati.reduce((s, l) => s + l._count, 0);
  const dinRo = localitati.filter((l) => l.tara === "RO").reduce((s, l) => s + l._count, 0);
  const totalConturi = conturi.reduce((s, c) => s + c._count, 0);
  const conturiPeSursa = [...conturi.reduce((m, c) => m.set(c.sursa ?? "necunoscut", (m.get(c.sursa ?? "necunoscut") ?? 0) + c._count), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const conturiPeTip = [...conturi.reduce((m, c) => m.set(c.tip, (m.get(c.tip) ?? 0) + c._count), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

  return (
    <div className="pagina-statistici">
      <h1>Statistici pe surse</h1>
      <p className="muted">
        Ultimele {zile} zile ·{" "}
        {[7, 30, 90].map((z) => (
          <Link key={z} href={`?zile=${z}`} style={{ marginRight: 8 }}>{z} zile</Link>
        ))}
        · <Link href="/admin/invitatii">Invitații agenții</Link>
      </p>
      <p className="muted small">
        Pune <code>?utm_source=facebook&amp;utm_medium=grup&amp;utm_campaign=lansare</code> la sfârșitul linkurilor pe care le distribui ca să le vezi separat aici.
      </p>

      <h2>Vizite noi: {nr(totalVizite)}</h2>
      <Zile zile={zileLista} />
      <Concluzie>
        Ultimele 7 zile: <strong>{nr(ult7)}</strong> vizite{zile >= 14 && <>, cu {ant7 ? `${ult7 >= ant7 ? "+" : "−"}${Math.abs(proc(ult7 - ant7, ant7))}%` : "—"} față de cele 7 de dinainte ({nr(ant7)})</>}. Ziua de vârf: {varf?.zi} ({nr(varf?.vizite ?? 0)} vizite).
      </Concluzie>
      <Bare randuri={vizite.map((v) => ({ eticheta: v.sursa, valoare: v._count }))} total={totalVizite} max={8} />
      <Concluzie>
        {proc(direct, totalVizite)}% din vizite sunt „direct”: fără site de proveniență (adresa tastată, aplicații de mesaje, linkuri fără etichetă UTM, dar și roboți).
        {faraDirect[0] && <> Dintre sursele cunoscute, cea mai mare e <strong>{faraDirect[0].sursa}</strong> ({proc(faraDirect[0]._count, totalVizite)}%).</>} Ca să știm ce aduce fiecare postare, linkurile distribuite trebuie să aibă eticheta de mai sus.
      </Concluzie>
      <table className="tabel">
        <thead><tr><th>Sursă</th><th>Vizite</th><th>%</th></tr></thead>
        <tbody>
          {vizite.map((v) => (
            <tr key={v.sursa}><td>{v.sursa}</td><td>{nr(v._count)}</td><td>{totalVizite ? Math.round((v._count / totalVizite) * 100) : 0}%</td></tr>
          ))}
        </tbody>
      </table>

      {campanii.length > 0 && (
        <>
          <h2>Campanii (UTM)</h2>
          <Bare randuri={campanii.map((c) => ({ eticheta: c.campanie ?? "—", detaliu: `${c.sursa}${c.mediu ? " / " + c.mediu : ""}`, valoare: c._count }))} max={8} />
          <Concluzie>Campania cu cele mai multe vizite: <strong>{campanii[0].campanie}</strong> ({campanii[0].sursa}), {nr(campanii[0]._count)} vizite.</Concluzie>
          <table className="tabel">
            <thead><tr><th>Sursă</th><th>Mediu</th><th>Campanie</th><th>Vizite</th></tr></thead>
            <tbody>
              {campanii.map((c) => (
                <tr key={`${c.sursa}-${c.mediu}-${c.campanie}`}><td>{c.sursa}</td><td>{c.mediu ?? "—"}</td><td>{c.campanie}</td><td>{nr(c._count)}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="muted small">Platforma și localitatea se înregistrează din 26.10.2026; vizitele mai vechi apar ca „necunoscut”. Localitatea e aproximativă (după adresa de internet; pe date mobile apare des alt oraș). Vizitele din contul de administrator nu se numără. Localitățile: <a href="https://db-ip.com" target="_blank" rel="noopener noreferrer">IP Geolocation by DB-IP</a> (CC BY 4.0).</p>

      <h2>Pe platformă</h2>
      <Bare randuri={platforme.map((p) => ({ eticheta: p.dispozitiv ?? "necunoscut", detaliu: p.sistem ?? undefined, valoare: p._count }))} total={totalPlat} max={8} />
      <Concluzie>
        Telefon {proc(peDispozitiv("Telefon"), totalPlat)}%, calculator {proc(peDispozitiv("Calculator"), totalPlat)}%, tabletă {proc(peDispozitiv("Tabletă"), totalPlat)}%.
        {proc(linuxCalc, totalPlat) >= 10 && <> Calculatoarele cu Linux ({proc(linuxCalc, totalPlat)}%) sunt neobișnuit de multe pentru oameni: cel mai probabil roboți și verificări automate, deci vizitele reale sunt mai puține.</>}
        {proc(peDispozitiv("Telefon"), totalPlat) < 50 && <> La un site imobiliar, de obicei majoritatea vin de pe telefon; aici telefonul e sub jumătate.</>}
      </Concluzie>
      <table className="tabel">
        <thead><tr><th>Dispozitiv</th><th>Sistem</th><th>Vizite</th></tr></thead>
        <tbody>
          {platforme.map((p) => (
            <tr key={`${p.dispozitiv}-${p.sistem}`}><td>{p.dispozitiv ?? "necunoscut"}</td><td>{p.sistem ?? "—"}</td><td>{nr(p._count)}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Pe browser</h2>
      <Bare randuri={browsere.map((b) => ({ eticheta: b.browser ?? "necunoscut", valoare: b._count }))} total={totalBrowser} max={8} />
      {browsere[0] && <Concluzie>Cel mai folosit browser: <strong>{browsere[0].browser ?? "necunoscut"}</strong> ({proc(browsere[0]._count, totalBrowser)}%).</Concluzie>}
      <table className="tabel">
        <thead><tr><th>Browser</th><th>Vizite</th></tr></thead>
        <tbody>
          {browsere.map((b) => (
            <tr key={b.browser ?? "-"}><td>{b.browser ?? "necunoscut"}</td><td>{nr(b._count)}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Pe localitate</h2>
      <Bare randuri={localitati.map((l) => ({ eticheta: l.oras ?? "necunoscut", detaliu: l.tara && l.tara !== "RO" ? l.tara : l.regiune ?? undefined, valoare: l._count }))} total={totalLoc} max={10} />
      {localitati[0] && (
        <Concluzie>
          {proc(dinRo, totalLoc)}% din vizitele cu localitate cunoscută sunt din România. Cele mai multe: <strong>{localitati[0].oras ?? "necunoscut"}</strong> ({proc(localitati[0]._count, totalLoc)}%).
          {" "}Localitatea e aproximativă (după adresa de internet).
        </Concluzie>
      )}
      <table className="tabel">
        <thead><tr><th>Localitate</th><th>Județ / regiune</th><th>Țara</th><th>Vizite</th></tr></thead>
        <tbody>
          {localitati.map((l) => (
            <tr key={`${l.oras}-${l.regiune}-${l.tara}`}><td>{l.oras ?? "necunoscut"}</td><td>{l.regiune ?? "—"}</td><td>{l.tara ?? "—"}</td><td>{nr(l._count)}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Ultimele 50 de vizite</h2>
      <div className="tabel-wrap">
        <table className="tabel">
          <thead><tr><th>Când</th><th>Sursă</th><th>Platformă</th><th>Localitate</th><th>Prima pagină</th></tr></thead>
          <tbody>
            {ultimele.map((v) => (
              <tr key={v.id}>
                <td>{ora(v.creatLa)}</td>
                <td>{v.sursa}</td>
                <td>{v.dispozitiv ? `${v.dispozitiv}, ${v.sistem}, ${v.browser}` : "—"}</td>
                <td>{v.oras ? `${v.oras}${v.regiune ? `, ${v.regiune}` : ""}${v.tara && v.tara !== "RO" ? ` (${v.tara})` : ""}` : "—"}</td>
                <td>{v.pagina ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Conturi noi pe surse</h2>
      <Bare randuri={conturiPeSursa.map(([eticheta, valoare]) => ({ eticheta, valoare }))} total={totalConturi} max={8} />
      <Concluzie>
        {nr(totalConturi)} conturi noi în {zile} zile ({conturiPeTip.map(([t, n]) => `${n} ${t}`).join(", ") || "niciunul"}).
        {totalVizite > 0 && <> Adică {(totalConturi / totalVizite * 100).toLocaleString("ro-RO", { maximumFractionDigits: 1 })} conturi la 100 de vizite.</>}
      </Concluzie>
      <table className="tabel">
        <thead><tr><th>Sursă</th><th>Tip cont</th><th>Conturi</th></tr></thead>
        <tbody>
          {conturi.map((c) => (
            <tr key={`${c.sursa}-${c.tip}`}><td>{c.sursa ?? "necunoscut"}</td><td>{c.tip}</td><td>{nr(c._count)}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Cine a adus cele mai multe conturi</h2>
      {recomandatori.length > 0 && (
        <>
          <Bare randuri={recomandatori.map((r) => ({ eticheta: r.nume, detaliu: r.tip, valoare: r._count.recomandari }))} max={8} />
          <Concluzie>Cel mai activ în recomandări: <strong>{recomandatori[0].nume}</strong> ({nr(recomandatori[0]._count.recomandari)}).</Concluzie>
        </>
      )}
      <table className="tabel">
        <thead><tr><th>Cont</th><th>Tip</th><th>Recomandări (total)</th></tr></thead>
        <tbody>
          {recomandatori.map((r) => (
            <tr key={r.nume}><td>{r.nume}</td><td>{r.tip}</td><td>{nr(r._count.recomandari)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
