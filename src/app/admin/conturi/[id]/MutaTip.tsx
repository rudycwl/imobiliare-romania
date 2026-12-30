"use client";

import { useActionState } from "react";
import { mutaTipCont } from "./tip-actiuni";

/** Butonul din panou care mută contul de la firme la dezvoltatori (și înapoi, dacă s-a greșit). */
export function MutaTip({ id, tip }: { id: string; tip: "firma" | "dezvoltator" }) {
  const [, actiune, inLucru] = useActionState(mutaTipCont, undefined);
  const firma = tip === "firma";
  return (
    <form action={actiune} className="cheie-import">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="din" value={tip} />
      <p className="small">
        <b>{firma ? "Mută contul la dezvoltatori" : "Mută contul înapoi la firme"}.</b>{" "}
        {firma
          ? "Clientul intră cu același email și aceeași parolă. Anunțurile lui apar la „Dezvoltator”, iar în cont vede „Tarif și servicii”. Pagina de proiect se face separat, la Proiecte dezvoltatori."
          : "Anunțurile lui apar din nou la „Firmă”, iar „Tarif și servicii” dispare din cont. Paginile de proiect nu se schimbă."}
      </p>
      <label className="bifa-cookie">
        <input type="checkbox" name="confirmat" required /> {firma ? "Firma a confirmat în scris că e dezvoltator și știe prețul" : "Confirm mutarea"}
      </label>
      <button type="submit" className="buton secundar" disabled={inLucru}>{inLucru ? "Se mută…" : firma ? "Mută la dezvoltatori" : "Mută la firme"}</button>
    </form>
  );
}
