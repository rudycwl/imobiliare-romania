"use client";

import { useActionState } from "react";
import { genereazaCheieImport, type StareCheieAdmin } from "./cheie-actiuni";

export function CheieImport({ id, areCheie }: { id: string; areCheie: boolean }) {
  const [stare, actiune, inLucru] = useActionState<StareCheieAdmin, FormData>(genereazaCheieImport, undefined);
  return (
    <form action={actiune} className="cheie-import">
      <input type="hidden" name="id" value={id} />
      <p className="small">
        <b>Import anunțuri pentru agenție.</b> După ce agenția răspunde „DA”, generează cheia și dă-i-o lui Andrei: el aduce anunțurile în contul agenției.
        {areCheie && " Atenție: contul are deja o cheie; una nouă o anulează pe cea veche."}
      </p>
      <button
        type="submit"
        className="buton secundar"
        disabled={inLucru}
        onClick={(e) => {
          if (areCheie && !window.confirm("Contul are deja o cheie de import. Generezi una nouă? Cea veche nu mai merge.")) e.preventDefault();
        }}
      >
        {inLucru ? "Se generează…" : "Generează cheia de import"}
      </button>
      {stare?.eroare && <p className="small eroare">{stare.eroare}</p>}
      {stare?.cheie && (
        <p className="small">
          Cheia (apare o singură dată): <code style={{ userSelect: "all" }}>{stare.cheie}</code>
        </p>
      )}
    </form>
  );
}
