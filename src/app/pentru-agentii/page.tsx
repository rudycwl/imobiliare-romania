import Link from "next/link";
import type { Metadata } from "next";
import { formatData, getInvitatieValabila } from "@/lib/fondatori";

export const metadata: Metadata = {
  title: "Pentru agenții imobiliare",
  description: "Cont de agenție pe CheiaMea: profil public, anunțurile agenției în toate județele, import din linkul anunțului de pe site-ul agenției.",
};

// Rudy, 07.12.2026: pagina publică pentru agenții e informativă – fără prețuri, fără oferte, fără contor de locuri.
// Prețurile și oferta Agenție Fondatoare se văd doar în contul agenției (/cont/abonament). Deciziile din 23.10 (PR #55) și 25.10 (PR #92).
export default async function PentruAgentiiPage({ searchParams }: { searchParams: Promise<{ cod?: string }> }) {
  const { cod } = await searchParams;
  const invitatie = await getInvitatieValabila(cod);
  const inscriere = invitatie ? `/pentru-agentii/inregistrare?cod=${invitatie.cod}` : "/pentru-agentii/inregistrare";
  return (
    <div className="pagina-pro">
      <header className="pro-antet">
        <h1>CheiaMea pentru agenții imobiliare</h1>
        <p className="pro-intro">
          Contul de agenție publică ofertele agenției pe un portal cu anunțuri din toate județele, sub numele agenției și separat de anunțurile
          proprietarilor.
        </p>
        {invitatie && <p>Ai o invitație valabilă până la {formatData(invitatie.expiraLa)}.</p>}
        <div className="rand">
          <Link href={inscriere} className="buton">Creează cont de agenție</Link>
          <Link href="/cont/autentificare" className="buton buton-contur-inchis">Am deja cont</Link>
        </div>
      </header>

      <section className="pro-sectiune">
        <h2>Cum îți aduci anunțurile</h2>
        <dl className="pro-lista">
          <dt>Din linkul anunțului de pe site-ul agenției</dt>
          <dd>
            În „Adaugă anunț” lipești linkul paginii anunțului de pe site-ul agenției. Completăm formularul cu datele și pozele, tu verifici și publici.
            După publicare, anunțul se actualizează singur, la 3 ore, după pagina de pe site-ul agenției. Merge cu site-urile făcute cu
            Soft Imobiliar, REBS sau ImmoFlux; pentru alte site-uri scrie-ne la <a href="mailto:agentii@cheiamea.ro">agentii@cheiamea.ro</a>.
          </dd>
          <dt>Dintr-un fișier Excel (CSV)</dt>
          <dd>Mai multe anunțuri odată, din „Contul meu” → „Import anunțuri”, după modelul de fișier de acolo.</dd>
          <dt>Automat, din programul agenției</dt>
          <dd>
            Dacă programul agenției (CRM) are export XML sau poate trimite anunțuri prin API, anunțurile se publică și se actualizează singure. Detalii:{" "}
            <Link href="/pentru-agentii/feed">feed XML</Link> și <Link href="/pentru-agentii/api">API</Link>.
          </dd>
        </dl>
      </section>

      <section className="pro-sectiune">
        <h2>Cum apare agenția pe CheiaMea</h2>
        <ul>
          <li>Profil public, în <Link href="/agentii">lista agențiilor</Link>: denumirea agenției, CUI-ul, localitatea, telefonul și toate anunțurile active.</li>
          <li>Pe fiecare anunț: eticheta „Agenție imobiliară” și numele agenției, cu legătură spre profil.</li>
          <li>În căutare, clienții pot alege „Oferit de: Agenție imobiliară”.</li>
          <li>În cont vezi câte vizualizări au avut anunțurile și de câte ori s-a apăsat pe „Sună”.</li>
        </ul>
      </section>

      <section className="pro-sectiune">
        <h2>Cum te înscrii</h2>
        <ol>
          <li>Completezi formularul: denumirea agenției, CUI-ul, persoana de contact, e-mailul, telefonul și localitatea.</li>
          <li>Confirmi adresa de e-mail din mesajul primit. Anunțurile se publică după confirmare.</li>
          <li>Adaugi anunțurile, în oricare dintre modurile de mai sus.</li>
        </ol>
        <Link href={inscriere} className="buton">Creează cont de agenție</Link>
      </section>

      <section id="abonamente" className="pro-sectiune">
        <h2>Prețuri</h2>
        <p>
          Oferta pentru agenții se trimite personalizat, la cerere. După înscriere, prețurile abonamentelor se văd în contul agenției, la „Abonament și
          prețuri”.
        </p>
      </section>

      <section className="pro-sectiune">
        <h2>Contact</h2>
        <p>
          Te ajutăm la înscriere și la aducerea anunțurilor: <a href="mailto:agentii@cheiamea.ro">agentii@cheiamea.ro</a>.
        </p>
      </section>
    </div>
  );
}
