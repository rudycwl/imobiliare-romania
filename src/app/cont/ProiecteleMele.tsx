import Link from "next/link";
import { formatData } from "@/lib/fondatori";
import { proiecteCont } from "@/lib/proiecte";
import { unitatiDinJson } from "@/lib/proiecte-unitati";

/** „Proiectele mele”: ce vede orice dezvoltator în cont, fie că s-a înscris direct, fie că l-am mutat noi de la firme (Rudy, 30.12.2026). */
export async function ProiecteleMele({ id }: { id: string }) {
  const proiecte = await proiecteCont(id);
  const acum = new Date();
  return (
    <section>
      <h2>Proiectele mele</h2>
      {proiecte.length === 0 ? (
        <p className="abonament-stare">
          Nu ai încă o pagină de proiect. O pregătim noi, după datele trimise de tine: <Link href="/cont/tarif">Tarif și servicii</Link>.
        </p>
      ) : (
        proiecte.map((p) => {
          const unitati = unitatiDinJson(p.unitati);
          const libere = unitati.filter((x) => x.stare === "disponibil").length;
          return (
            <p key={p.id} className="abonament-stare">
              {p.activ ? <Link href={`/proiecte/${p.slug}`}><strong>{p.nume}</strong></Link> : <strong>{p.nume}</strong>}
              {" · "}{p.activ ? "publicat" : "nepublicat"}
              {unitati.length > 0 && <> · {libere} din {unitati.length} unități disponibile</>}
              {" · "}{p.gratuitPanaLa > acum ? <>gratuit până la {formatData(p.gratuitPanaLa)}</> : <>perioada gratuită s-a încheiat la {formatData(p.gratuitPanaLa)}</>}
              <br />
              <span className="muted small">Cererile clienților ajung la {p.email}. Pentru modificări, scrie-ne: <Link href="/contact">Contact</Link>.</span>
            </p>
          );
        })
      )}
    </section>
  );
}
