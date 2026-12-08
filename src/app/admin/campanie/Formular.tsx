"use client";

import { useActionState, useState } from "react";
import { trimiteCampanie, type RezultatCampanie } from "./actiuni";

export function FormularCampanie() {
  // Câmpurile țin minte valorile: după „Trimite un test” lista rămâne pentru „Trimite tura” (React golește altfel formularul).
  const [lista, setLista] = useState("");
  const [tip, setTip] = useState("agentie");
  const [rez, actiune, lucreaza] = useActionState<RezultatCampanie | null, FormData>(trimiteCampanie, null);
  return (
    <form action={actiune} className="formular">
      <label>
        Cui trimiți
        <select name="tip" value={tip} onChange={(e) => setTip(e.target.value)}>
          <option value="agentie">Agenții</option>
          <option value="dezvoltator">Dezvoltatori</option>
        </select>
      </label>
      <label>
        Lista zilei (lipește fișierul CSV: EMAIL;NUME;ORAS;JUDET, un rând pe adresă)
        <textarea name="lista" rows={12} required placeholder="EMAIL;NUME;ORAS;JUDET" value={lista} onChange={(e) => setLista(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" name="confirm" value="da" /> Am verificat lista și textul; trimite mesajele.
      </label>
      <div className="rand">
        <button type="submit" name="mod" value="test" className="buton-contur-inchis" disabled={lucreaza}>
          Trimite un test la mine
        </button>
        <button type="submit" name="mod" value="trimite" disabled={lucreaza}>
          {lucreaza ? "Se trimite…" : "Trimite tura"}
        </button>
      </div>
      {rez && (
        <div className={rez.ok ? "succes" : "eroare"} style={{ marginTop: 16 }}>
          <p><b>{rez.mesaj}</b></p>
          {!!rez.esuate?.length && (
            <ul>{rez.esuate.map((x) => <li key={x.email}>{x.email}: {x.motiv}</li>)}</ul>
          )}
          {!!rez.respinse?.length && <p className="small">Rânduri ignorate (adresă greșită): {rez.respinse.join(" · ")}</p>}
        </div>
      )}
    </form>
  );
}
