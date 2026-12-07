import Link from "next/link";
import type { Metadata } from "next";
import { FIRMA } from "@/lib/firma";

export const metadata: Metadata = {
  title: "Pentru dezvoltatori imobiliari",
  description: "Pagină de proiect pe CheiaMea pentru dezvoltatori: galerie, hartă, lista unităților disponibile și cererile clienților direct pe e-mail.",
  alternates: { canonical: "/pentru-dezvoltatori" },
};

// Rudy, 07.12.2026: oferta pentru dezvoltatori nu e publică; tariful îl vede dezvoltatorul în contul lui (/cont/tarif).
export default function PentruDezvoltatoriPage() {
  const inscriere = "/cont/inregistrare?tip=dezvoltator";
  return (
    <div className="pagina-pro">
      <header className="pro-antet">
        <h1>CheiaMea pentru dezvoltatori imobiliari</h1>
        <p className="pro-intro">
          Prezintă un proiect nou într-o pagină proprie, cu unitățile disponibile, iar cererile clienților ajung direct pe adresa ta de e-mail.
        </p>
        <div className="rand">
          <Link href={inscriere} className="buton">Creează cont de dezvoltator</Link>
          <Link href="/cont/autentificare" className="buton buton-contur-inchis">Am deja cont</Link>
        </div>
      </header>

      <section className="pro-sectiune">
        <h2>Ce conține pagina proiectului</h2>
        <ul>
          <li>Galerie foto, descrierea proiectului și locul pe hartă.</li>
          <li>Lista unităților, cu suprafață, preț și stare: disponibilă, rezervată sau vândută. Numărul de unități nu e limitat.</li>
          <li>Formular de cerere: mesajul clientului ajunge pe e-mailul tău, iar răspunsul îl trimiți direct clientului.</li>
          <li>Proiectul apare în lista <Link href="/proiecte">Proiecte noi</Link> și pe pagina județului.</li>
        </ul>
      </section>

      <section className="pro-sectiune">
        <h2>Cum începi</h2>
        <ol>
          <li>Creezi contul de dezvoltator și confirmi adresa de e-mail.</li>
          <li>În cont, la „Tarif și servicii”, vezi tariful și ne trimiți datele proiectului: unitățile, pozele și adresa.</li>
          <li>Pregătim noi pagina proiectului.</li>
        </ol>
        <Link href={inscriere} className="buton">Creează cont de dezvoltator</Link>
      </section>

      <section className="pro-sectiune">
        <h2>Tarif</h2>
        <p>Tariful pentru pagina de proiect se vede în contul de dezvoltator, la „Tarif și servicii”.</p>
      </section>

      <section className="pro-sectiune">
        <h2>Contact</h2>
        <p>
          Întrebări despre pagina de proiect: <a href={`mailto:${FIRMA.email}`}>{FIRMA.email}</a>.
        </p>
      </section>
    </div>
  );
}
