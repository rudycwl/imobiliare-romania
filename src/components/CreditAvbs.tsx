"use client";

import { useState } from "react";

// Partener AVBS Broker de Credite (contract semnat 10.12.2026). Scriptul lor se încarcă DOAR la clic,
// ca vizitatorii care nu-l folosesc să nu încarce nimic de la terți (fără cookie-uri, fără consimțământ necesar).
const SCRIPT = "https://avbs-public.neooffice.ro/plugins/avbs-avatar-public/embed.js";
const PARTENER = "e5ibppl3rrnw06f1ikxcvvs5";

type Avbs = { open: () => void };

function incarca(): Promise<Avbs> {
  const w = window as unknown as { AvbsAvatar?: Avbs };
  if (w.AvbsAvatar) return Promise.resolve(w.AvbsAvatar);
  return new Promise((ok, eroare) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.setAttribute("data-partner", PARTENER);
    s.onload = () => (w.AvbsAvatar ? ok(w.AvbsAvatar) : eroare(new Error("AVBS indisponibil")));
    s.onerror = () => eroare(new Error("AVBS indisponibil"));
    document.body.appendChild(s);
  });
}

export function CreditAvbs() {
  const [stare, setStare] = useState<"" | "incarca" | "eroare">("");
  async function deschide() {
    setStare("incarca");
    try {
      (await incarca()).open();
      setStare("");
    } catch {
      setStare("eroare");
    }
  }
  return (
    <div className="credit-avbs">
      <p className="credit-avbs-titlu"><b>Ai nevoie de credit pentru această locuință?</b></p>
      <p className="small">Află în câteva minute, gratuit, ce credit ipotecar poți obține, cu AVBS Broker de Credite.</p>
      <button type="button" className="buton secundar" onClick={deschide} disabled={stare === "incarca"}>
        {stare === "incarca" ? "Se deschide…" : "Pre-calificare credit"}
      </button>
      {stare === "eroare" && <p className="small eroare">Serviciul AVBS nu răspunde acum. Încearcă mai târziu.</p>}
      <p className="small muted">
        Serviciul este oferit de AVBS Broker de Credite. Datele pe care le introduci ajung direct la AVBS, care le prelucrează conform{" "}
        <a href="https://www.avbs.ro/" target="_blank" rel="noopener noreferrer">politicii lor de confidențialitate</a>.
      </p>
    </div>
  );
}
