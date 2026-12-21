"use client";

import Link from "next/link";
import { useState } from "react";
import { CATEGORII, linkCategorie, numarCategorie, textNumar, type Tranz } from "@/lib/categorii-acasa";

/** Secțiunea „Proprietăți de vânzare și de închiriat” de pe prima pagină: comutator + plăci cu poză pe tip. */
export function CategoriiAcasa({ numar }: { numar: Record<string, Record<string, number>> }) {
  const [tranz, setTranz] = useState<Tranz>("vanzare");
  return (
    <section aria-labelledby="categorii" className="a2-categorii">
      <div className="cap-sectiune a2-cat-cap">
        <h2 id="categorii" className="titlu-mare">Proprietăți de vânzare și de închiriat</h2>
        <div className="a2-comutator" role="tablist" aria-label="Tipul tranzacției">
          {(["vanzare", "inchiriere"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tranz === t} className={tranz === t ? "activ" : ""} onClick={() => setTranz(t)}>
              {t === "vanzare" ? "De vânzare" : "De închiriat"}
            </button>
          ))}
        </div>
      </div>
      <div className="a2-cat-grila">
        {CATEGORII.map((c) => {
          const n = numarCategorie(numar, tranz, c);
          return (
            <Link key={c.tip} href={linkCategorie(tranz, c.tip)} className="a2-cat">
              <span className="a2-cat-foto" style={{ backgroundImage: `url(${c.poza})` }} aria-hidden="true" />
              <span className="a2-cat-text">
                <strong>{c.nume}</strong>
                <span>{n > 0 ? textNumar(n) : "Încă niciun anunț"}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
