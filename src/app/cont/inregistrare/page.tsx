import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { TipUtilizator } from "@/modules/types";
import { utilizatorCurent } from "@/lib/auth";
import { FormularInregistrare } from "./Formular";

export const metadata: Metadata = { title: "Creează cont" };

// Toate tipurile de cont (Rudy, 08.12.2026: „nu ar trebui sa fie si agentie imobiliara?”). Invitațiile de agenție (cod) rămân pe /pentru-agentii/inregistrare.
const VALIDE: TipUtilizator[] = ["persoana-fizica", "firma", "agentie", "dezvoltator"];

export default async function InregistrarePage({ searchParams }: { searchParams: Promise<{ tip?: string }> }) {
  if (await utilizatorCurent()) redirect("/cont");
  const { tip } = await searchParams;
  const tipInitial = VALIDE.includes(tip as TipUtilizator) ? (tip as TipUtilizator) : "persoana-fizica";
  return (
    <div className="ingust">
      <h1>Creează cont și publică anunțuri</h1>
      <ul className="avantaje-inscriere">
        <li><strong>Gratuit pentru proprietari</strong>: apartamente, case și terenuri, în toată țara.</li>
        <li><strong>Anunțul tău pe hartă</strong>, cu preț pe m², iar cumpărătorii te sună direct.</li>
        <li><strong>Ai anunțul pe alt site?</strong> Lipești linkul și completăm noi titlul, prețul și pozele.</li>
      </ul>
      <FormularInregistrare tipInitial={tipInitial} tipuri={VALIDE} />
      <p className="muted">
        Ești agenție imobiliară? <Link href="/pentru-agentii">Vezi zona pentru agenții</Link>
      </p>
      <p className="muted">
        Ești dezvoltator imobiliar? <Link href="/pentru-dezvoltatori">Vezi zona pentru dezvoltatori</Link>
      </p>
      <p className="muted">
        Ai deja cont? <Link href="/cont/autentificare">Autentifică-te</Link>
      </p>
    </div>
  );
}
