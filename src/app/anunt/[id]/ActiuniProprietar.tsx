"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { prelungeste } from "@/app/cont/actiuni";
import { ZILE_VALABILITATE } from "@/lib/tarife";

/** Butoanele de administrare, vizibile doar proprietarului anunțului. */
export function ActiuniProprietar({ id, activ }: { id: number; activ: boolean }) {
  const [proprietar, setProprietar] = useState(false);
  useEffect(() => {
    fetch(`/api/anunt/${id}/proprietar`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { proprietar?: boolean }) => setProprietar(!!j.proprietar))
      .catch(() => {});
  }, [id]);
  if (!proprietar) return null;
  return (
    <div className="actiuni-proprietar">
      <span className="muted small">Anunțul tău:</span>
      {!activ && (
        <form action={prelungeste}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="inapoi" value="anunt" />
          <button type="submit">Reactivează anunțul ({ZILE_VALABILITATE} de zile)</button>
        </form>
      )}
      <Link href={`/cont/anunt/${id}/editeaza`} className="buton secundar">Editează</Link>
      <Link href={`/cont/anunt/${id}/poze`} className="buton buton-contur-inchis">Poze</Link>
      {activ && <Link href={`/cont/promoveaza/${id}`} className="buton">Promovează</Link>}
    </div>
  );
}
