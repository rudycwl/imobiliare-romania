import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { utilizatorCurent } from "@/lib/auth";
import { poatePublica } from "@/lib/anunturi";
import { ANUNTURI_GRATUITE } from "@/lib/tarife";
import { retrimiteConfirmare } from "../actiuni";
import { FormularAnunt } from "./Formular";

export const metadata: Metadata = { title: "Adaugă anunț" };

// Marcajele reclamelor (Google Ads, Facebook) trebuie să ajungă și pe pagina de înregistrare, altfel vizita apare „organic” (15.12.2026).
const MARCAJE = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid"];

export default async function AnuntNouPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const link = typeof sp.link === "string" ? sp.link : undefined;
  const linkInitial = typeof link === "string" && /^https?:\/\//i.test(link) ? link.slice(0, 500) : undefined;
  const u = await utilizatorCurent();
  if (!u) {
    const q = new URLSearchParams();
    for (const k of MARCAJE) {
      const v = sp[k];
      if (typeof v === "string" && v.length <= 300) q.set(k, v);
    }
    redirect("/cont/inregistrare" + (q.size ? "?" + q.toString() : ""));
  }
  if (!u.emailConfirmat) {
    return (
      <div className="ingust">
        <h1>Adaugă anunț</h1>
        <p className="eroare">Mai ai un pas: confirmă adresa de email{u.email ? ` ${u.email}` : ""}.</p>
        <p>
          Ți-am trimis un email cu linkul de confirmare la înscriere (uită-te și în Spam). După ce apeși linkul, revino aici și publici anunțul.
          Așa ne asigurăm că anunțurile de pe CheiaMea sunt puse de oameni reali.
        </p>
        {u.email && (
          <form action={retrimiteConfirmare}>
            <button type="submit">Trimite din nou emailul de confirmare</button>
          </form>
        )}
      </div>
    );
  }
  if (u.tip === "agentie" && !u.agentieConfirmata) {
    return (
      <div className="ingust">
        <h1>Adaugă anunț</h1>
        <p className="eroare">Contul agenției e în verificare.</p>
        <p>
          Confirmăm că CUI-ul e al agenției, de obicei în aceeași zi lucrătoare. După confirmare publici anunțuri aici, din link, CSV, feed XML sau API.
          Ne poți grăbi scriind la agentii@cheiamea.ro de pe adresa agenției.
        </p>
      </div>
    );
  }
  if (!(await poatePublica(u))) {
    return (
      <div className="ingust">
        <h1>Adaugă anunț</h1>
        <p className="eroare">
          Ai deja {ANUNTURI_GRATUITE} anunțuri active, cât permite publicarea gratuită.
        </p>
        <p>
          Retrage din <Link href="/cont#anunturile-mele">contul tău</Link> un anunț vândut sau închiriat, apoi revino aici.
        </p>
      </div>
    );
  }
  return (
    <div className="anunt-nou">
      <h1>Adaugă anunț</h1>
      <FormularAnunt judet={u.judet} oras={u.oras} poateImporta agentie={u.tip === "agentie"} linkInitial={linkInitial} />
    </div>
  );
}
