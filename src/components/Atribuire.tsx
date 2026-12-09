"use client";

import { useEffect, useState } from "react";
import { acordStatistici, citesteAlegere, ID_GA4, ID_PIXEL, MASURARE_CONFIGURATA, type Alegere } from "@/lib/masurare";

// Cookie-urile de statistică (cm_sursa, cm_ref) se pun doar după acord. Alegerea stă în cm_cookie, 6 luni:
// „nu” (doar necesare), „s” (statistici, cu Google Analytics), „sm” (statistici + marketing, pixelul Meta), „da” (acordul vechi, fără terți).
const ALEGERE = "cm_cookie";

function trimite(corp: Record<string, unknown>) {
  return fetch("/api/vizita", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corp), keepalive: true }).catch(() => {});
}

const AREGA = /^G-/.test(ID_GA4);
const AREPIXEL = /^\d+$/.test(ID_PIXEL);

/**
 * Numără vizita o dată pe sesiune (fără date personale) și arată bannerul de cookie-uri până la o alegere.
 * Sursa primei vizite (utm_*, ?ref=, site de proveniență) se păstrează în sesiune, ca să ajungă în cookie dacă vizitatorul acceptă mai târziu.
 * Când sunt configurate Google Analytics sau pixelul Meta, acordul vechi („da”, dat fără terți) se cere din nou.
 */
export function Atribuire() {
  const [arata, setArata] = useState(false);
  const [stat, setStat] = useState(false);
  const [mkt, setMkt] = useState(false);
  useEffect(() => {
    const prima = { search: location.search, referrer: document.referrer, pagina: location.pathname, webdriver: navigator.webdriver === true };
    try {
      if (!sessionStorage.getItem("cm_prima")) sessionStorage.setItem("cm_prima", JSON.stringify(prima));
      if (!sessionStorage.getItem("cm_v")) {
        sessionStorage.setItem("cm_v", "1");
        trimite(prima);
      }
    } catch {
      /* fără sessionStorage nu numărăm */
    }
    const a = citesteAlegere();
    setArata(!a || (MASURARE_CONFIGURATA && a === "da"));
    // Linkul „Setări cookie-uri” din subsol redeschide bannerul, cu alegerea de acum bifată.
    const redeschide = () => {
      const x = citesteAlegere();
      setStat(x === "s" || x === "sm" || x === "da");
      setMkt(x === "sm");
      setArata(true);
    };
    window.addEventListener("cm-cookie", redeschide);
    return () => window.removeEventListener("cm-cookie", redeschide);
  }, []);

  function alege(v: Alegere) {
    const inainte = citesteAlegere();
    document.cookie = `${ALEGERE}=${v}; Max-Age=${180 * 24 * 3600}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setArata(false);
    if (acordStatistici(v)) {
      let prima = {};
      try {
        prima = JSON.parse(sessionStorage.getItem("cm_prima") ?? "{}");
      } catch {}
      trimite({ ...prima, doarCookie: true });
    } else {
      trimite({ stergeCookie: true });
    }
    window.dispatchEvent(new Event("cm-consimtamant"));
    // Scripturile deja încărcate (GA4, pixelul) nu se pot opri din pagină: la retragerea acordului reîncărcăm.
    if ((inainte === "s" || inainte === "sm") && v !== inainte && !(inainte === "s" && v === "sm")) location.reload();
  }

  if (!arata) return null;
  if (!MASURARE_CONFIGURATA)
    return (
      <div className="banner-cookie" role="dialog" aria-label="Cookie-uri">
        <p>
          Folosim cookie-ul <b>sesiune</b>, necesar ca să rămâi autentificat. Cu acordul tău, mai reținem 30 de zile de unde ai venit pe site și linkul de
          recomandare (pentru statistici și programul de recomandări). Fără publicitate și fără cookie-uri de la terți.{" "}
          <a href="/confidentialitate#cookie-uri">Detalii</a>
        </p>
        <div className="butoane-cookie">
          <button type="button" className="secundar" onClick={() => alege("nu")}>Doar necesare</button>
          <button type="button" onClick={() => alege("da")}>Accept</button>
        </div>
      </div>
    );
  return (
    <div className="banner-cookie" role="dialog" aria-label="Cookie-uri">
      <div>
        <p>
          Folosim cookie-ul <b>sesiune</b>, necesar ca să rămâi autentificat. Cu acordul tău folosim și: <a href="/confidentialitate#cookie-uri">Detalii</a>
        </p>
        <label className="bifa-cookie">
          <input type="checkbox" checked={stat} onChange={(e) => { setStat(e.target.checked); if (!e.target.checked) setMkt(false); }} />
          <span><b>Statistici</b>: de unde ai venit pe site și linkul de recomandare (30 de zile){AREGA ? ", plus Google Analytics (ce pagini se citesc)" : ""}.</span>
        </label>
        {AREPIXEL && (
          <label className="bifa-cookie">
            <input type="checkbox" checked={mkt} onChange={(e) => { setMkt(e.target.checked); if (e.target.checked) setStat(true); }} />
            <span><b>Marketing</b>: pixelul Meta (Facebook, Instagram), ca să știm dacă reclamele noastre aduc anunțuri.</span>
          </label>
        )}
      </div>
      <div className="butoane-cookie">
        <button type="button" className="secundar" onClick={() => alege("nu")}>Doar necesare</button>
        <button type="button" className="secundar" onClick={() => alege(mkt ? "sm" : stat ? "s" : "nu")}>Salvează alegerea</button>
        <button type="button" onClick={() => alege(AREPIXEL ? "sm" : "s")}>Accept tot</button>
      </div>
    </div>
  );
}

/** Link în subsol care redeschide bannerul. */
export function SetariCookie() {
  return (
    <button type="button" className="link-buton" onClick={() => window.dispatchEvent(new Event("cm-cookie"))}>
      Setări cookie-uri
    </button>
  );
}
