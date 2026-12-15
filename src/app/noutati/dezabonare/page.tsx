import type { Metadata } from "next";
import { db } from "@/lib/db";
import { semnaturaNoutatiBuna } from "@/lib/noutati";
import { dezaboneaza } from "./actiuni";

export const metadata: Metadata = { title: "Dezabonare de la noutăți", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Linkul din emailurile cu noutăți. Cere o apăsare, ca programele care deschid linkurile din email să nu dezaboneze pe nimeni. */
export default async function DezabonarePage({ searchParams }: { searchParams: Promise<{ u?: string; s?: string; gata?: string }> }) {
  const { u = "", s = "", gata } = await searchParams;
  const bun = !!u && !!s && semnaturaNoutatiBuna(u, s);
  const cont = bun ? await db.utilizator.findUnique({ where: { id: u }, select: { nume: true, faraNoutati: true } }) : null;

  return (
    <div className="container ingust">
      <h1>Dezabonare de la noutăți</h1>
      {!cont ? (
        <p>Linkul nu este valid. Scrieți-ne la contact@cheiamea.ro și vă scoatem din listă.</p>
      ) : gata || cont.faraNoutati ? (
        <p>Gata: {cont.nume} nu mai primește emailuri cu noutăți despre CheiaMea. Emailurile despre cont (parolă, plăți) le primiți în continuare.</p>
      ) : (
        <form action={dezaboneaza}>
          <input type="hidden" name="u" value={u} />
          <input type="hidden" name="s" value={s} />
          <p>Nu mai doriți emailuri cu noutăți despre CheiaMea pentru {cont.nume}?</p>
          <button type="submit">Da, dezabonează-mă</button>
        </form>
      )}
    </div>
  );
}
