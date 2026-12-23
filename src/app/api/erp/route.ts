import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { cheieBuna } from "@/lib/cheie-erp";
import { raportAnunturiNoi, type RandZi } from "@/lib/raport-anunturi-noi";

export const dynamic = "force-dynamic";

// Date pentru ERP-ul Hugetech (doar citire). ERP-ul cere la 10 minute ce s-a schimbat de la ultima sincronizare
// (create, plătite, emise SAU modificate după `de` – câmpul actualizatLa: storno, e-Factura, plăți respinse, conturi):
//   GET /api/erp?de=2026-10-01T00:00:00Z   cu antetul X-ERP-Key: <ERP_KEY din pagina /configurare>
// Fără `de` se întorc toate datele (prima sincronizare).

const ZI = 864e5;

export async function GET(req: NextRequest) {
  // Fără cheie setată pe site răspundem altfel decât la o cheie greșită, ca ERP-ul să arate cauza exactă.
  if (!process.env.ERP_KEY?.trim()) return NextResponse.json({ eroare: "ERP_KEY nu e setată pe site" }, { status: 503 });
  if (!cheieBuna(req.headers.get("x-erp-key")?.trim() ?? null)) return new NextResponse(null, { status: 403 });
  const p = req.nextUrl.searchParams.get("de");
  const de = p && !Number.isNaN(Date.parse(p)) ? new Date(p) : new Date(0);
  const acum = new Date();

  const [comenzi, facturi, utilizatori, toateId, idComenzi, idFacturi, pePeTip, anunturiActive, anunturiVerificare, vizite30, noiPeZile] = await Promise.all([
    db.comanda.findMany({
      where: { OR: [{ creatLa: { gte: de } }, { platitaLa: { gte: de } }, { actualizatLa: { gte: de } }] },
      orderBy: { creatLa: "asc" },
      include: { utilizator: { select: { id: true, nume: true, email: true, tip: true } } },
    }),
    db.factura.findMany({ where: { OR: [{ creatLa: { gte: de } }, { emisaLa: { gte: de } }, { actualizatLa: { gte: de } }] }, orderBy: { creatLa: "asc" } }),
    // Conturile noi sau modificate, plus toate agențiile (ca abonamentul și data expirării să fie mereu la zi în ERP).
    db.utilizator.findMany({
      where: { stersLa: null, OR: [{ creatLa: { gte: de } }, { actualizatLa: { gte: de } }, { tip: "agentie" }] },
      select: {
        id: true, tip: true, nume: true, contact: true, email: true, emailConfirmatLa: true, telefon: true, judet: true, oras: true, cui: true, creatLa: true,
        fondator: true, gratuitPanaLa: true, abonament: true, abonamentPanaLa: true, plataAnuala: true, sursa: true,
        _count: { select: { anunturi: true } },
      },
    }),
    // Id-urile conturilor existente, ca ERP-ul să scoată conturile șterse de pe site.
    db.utilizator.findMany({ where: { stersLa: null }, select: { id: true } }),
    // La fel pentru plăți și facturi (ex. plățile de test șterse din /admin/plati).
    db.comanda.findMany({ select: { id: true } }),
    db.factura.findMany({ select: { id: true } }),
    db.utilizator.groupBy({ by: ["tip"], where: { stersLa: null }, _count: { _all: true } }),
    db.anunt.count({ where: { moderare: "ok", expiraLa: { gt: acum } } }),
    db.anunt.count({ where: { moderare: "verificare" } }),
    db.vizita.count({ where: { creatLa: { gte: new Date(acum.getTime() - 30 * ZI) }, robot: false } }),
    // Anunțurile noi pe zile (ora României), pe tipul contului și import automat / adăugat de mână; 31 de zile ca să prindem ziua întreagă.
    // publicatLa e TIMESTAMP(3) fără fus orar, în UTC (Prisma).
    db.$queryRaw<RandZi[]>`
      SELECT to_char((a."publicatLa" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Bucharest', 'YYYY-MM-DD') AS zi,
             u.tip AS tip, (a."externId" IS NOT NULL) AS importat, count(*)::int AS n,
             (count(*) FILTER (WHERE a.moderare = 'ok' AND a."expiraLa" > ${acum}))::int AS active
      FROM "Anunt" a JOIN "Utilizator" u ON u.id = a."proprietarId"
      WHERE a."publicatLa" >= ${new Date(acum.getTime() - 31 * ZI)}
      GROUP BY 1, 2, 3`,
  ]);

  return NextResponse.json({
    generat: acum.toISOString(),
    rezumat: {
      utilizatori: Object.fromEntries(pePeTip.map((r) => [r.tip, r._count._all])),
      anunturiActive,
      anunturiVerificare,
      vizite30,
      anunturiNoi: raportAnunturiNoi(noiPeZile, acum),
    },
    comenzi: comenzi.map((c) => ({
      id: c.id, creatLa: c.creatLa, platitaLa: c.platitaLa, tip: c.tip, produs: c.produs, descriere: c.descriere, anual: c.anual,
      anuntId: c.anuntId, sumaBani: c.sumaBani, stare: c.stare, client: c.utilizator, actualizatLa: c.actualizatLa,
    })),
    facturi: facturi.map((f) => ({
      id: f.id, creatLa: f.creatLa, tip: f.tip, stare: f.stare, plataRef: f.plataRef, seria: f.seria, numar: f.numar, emisaLa: f.emisaLa,
      totalBani: f.totalBani, cotaTva: f.cotaTva, eFactura: f.eFactura, linkPdf: f.linkPdf, eroare: f.eroare, utilizatorId: f.utilizatorId,
      cumparator: f.cumparator, actualizatLa: f.actualizatLa,
      // Pentru storno: factura stornată (de aici ERP-ul ajunge la plată prin plataRef-ul ei).
      referintaId: f.referintaId,
    })),
    utilizatori: utilizatori.map(({ _count, ...u }) => ({ ...u, anunturi: _count.anunturi })),
    idUtilizatori: toateId.map((u) => u.id),
    idComenzi: idComenzi.map((c) => c.id),
    idFacturi: idFacturi.map((f) => f.id),
  });
}
