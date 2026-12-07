import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { utilizatorCurent } from "@/lib/auth";
import { FIRMA } from "@/lib/firma";
import { LUNI_GRATUITE_PROIECT, PRET_PROIECT_LUNAR, lei } from "@/lib/tarife";
import { CadruCont } from "../CadruCont";

export const metadata: Metadata = { title: "Tarif și servicii", robots: { index: false } };

// Rudy, 07.12.2026: oferta pentru dezvoltatori nu e publică; „fiecare dezvoltator își creează cont unde va vedea tariful pentru servicii”.
export default async function TarifDezvoltatorPage() {
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare?inapoi=/cont/tarif");
  if (u.tip !== "dezvoltator") redirect("/pentru-dezvoltatori");
  const subiect = encodeURIComponent(`Pagină de proiect pe CheiaMea – ${u.nume}`);
  return (
    <CadruCont u={u}>
      <h1>Tarif și servicii</h1>

      <h2>Pagina de proiect</h2>
      <p className="pret-proiect">
        Primele <strong>{LUNI_GRATUITE_PROIECT} luni gratuit</strong>, apoi <strong>{lei(PRET_PROIECT_LUNAR)} / lună</strong> pentru fiecare proiect.
      </p>
      <ul>
        <li>pagină dedicată proiectului: galerie foto, descriere și hartă;</li>
        <li>lista unităților, cu suprafață, preț și stare (disponibilă, rezervată, vândută), fără limită de unități;</li>
        <li>cererile clienților ajung direct pe adresa ta de e-mail;</li>
        <li>proiectul apare și în lista „Proiecte noi” și pe pagina județului.</li>
      </ul>
      <p className="muted small">Prețuri finale, fără TVA (Hugetech SRL nu este plătitoare de TVA). Factura se emite lunar, după perioada gratuită.</p>

      <h2>Cere pagina de proiect</h2>
      <p>
        Trimite-ne numele proiectului, adresa, lista unităților (sau un fișier cu ele) și pozele. Pregătim noi pagina proiectului.
      </p>
      <div className="rand">
        <a href={`mailto:${FIRMA.email}?subject=${subiect}`} className="buton">Scrie-ne la {FIRMA.email}</a>
        <Link href="/contact" className="buton buton-contur-inchis">Pagina de contact</Link>
      </div>
    </CadruCont>
  );
}
