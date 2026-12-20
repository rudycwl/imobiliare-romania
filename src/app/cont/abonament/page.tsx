import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { utilizatorCurent } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatData } from "@/lib/fondatori";
import { CadruCont } from "../CadruCont";
import { ABONAMENTE, LUNI_PLATITE_PE_AN, getAbonament, lei, pretAnual, pretLunar } from "@/lib/tarife";

export const metadata: Metadata = { title: "Abonament și prețuri", robots: { index: false } };

export default async function AbonamentPage() {
  const s = await utilizatorCurent();
  if (!s) redirect("/cont/autentificare");
  if (s.tip !== "agentie") redirect("/pentru-agentii");
  // Agenția în verificare (CUI necorelat): nici import, nici abonament/prețuri până la confirmare.
  if (!s.agentieConfirmata) redirect("/cont");
  const u = await db.utilizator.findUniqueOrThrow({ where: { id: s.id } });
  const acum = new Date();
  const platit = u.abonamentPanaLa && u.abonamentPanaLa > acum ? getAbonament(u.abonament) : null;
  const gratuit = u.gratuitPanaLa && u.gratuitPanaLa > acum;
  return (
    <CadruCont u={s}>
      <h1>Abonament și prețuri</h1>
      {platit && gratuit ? (
        <p className="succes">
          Ai acces gratuit, cu toate funcțiile, până la {formatData(u.gratuitPanaLa!)}. După aceea începe abonamentul <strong>{platit.nume}</strong>, plătit până la {formatData(u.abonamentPanaLa!)}.
        </p>
      ) : platit && u.abonamentPanaLa ? (
        <p className="succes">Ai abonamentul <strong>{platit.nume}</strong> până la {formatData(u.abonamentPanaLa)}. Dacă plătești din nou același abonament, perioada se adaugă.</p>
      ) : gratuit ? (
        <p className="succes">
          Ai acces gratuit, cu toate funcțiile, până la {formatData(u.gratuitPanaLa!)}. Abonamentul plătit acum începe după această dată.
        </p>
      ) : (
        <p className="muted">Nu ai un abonament activ. Fără abonament poți avea 3 anunțuri active.</p>
      )}
      {u.fondator && <p>⭐ Ca Agenție Fondatoare plătești 50% din prețul de listă, permanent.</p>}
      <div className="grid abonamente">
        {ABONAMENTE.map((a) => (
          <div key={a.cod} className={`card card-body abonament${a.recomandat ? " recomandat" : ""}`}>
            <h2>{a.nume}</h2>
            <p>{a.anunturi === null ? "Anunțuri nelimitate" : `${a.anunturi} anunțuri active`}{a.agenti !== 1 && `, ${a.agenti ?? "agenți nelimitați"}${a.agenti ? " agenți" : ""}`}</p>
            <p className="muted small">
              Pe lună: {a.credite.reactualizari} reactualizări{a.credite.top7 > 0 && `, ${a.credite.top7} × Top în oraș 7 zile`}
              {a.extra && `, ${a.extra}`}
            </p>
            <p className="pret">{lei(pretLunar(a, u.fondator))} / lună</p>
            {u.fondator && <p className="muted small">Preț de listă {lei(a.pret)} / lună; ca Agenție Fondatoare plătești 50%.</p>}
            <Link href={`/cont/plata?abonament=${a.cod}`} className="buton">Plătește 30 de zile</Link>
            <Link href={`/cont/plata?abonament=${a.cod}&anual=1`} className="buton buton-contur-inchis">
              12 luni: {lei(pretAnual(a, u.fondator))} ({LUNI_PLATITE_PE_AN} luni plătite)
            </Link>
          </div>
        ))}
      </div>
      <p className="muted small">Prețuri finale, fără TVA (Hugetech SRL nu este plătitoare de TVA). Abonamentul nu se reînnoiește automat. Vezi <Link href="/termeni">Termenii și condițiile</Link>.</p>
    </CadruCont>
  );
}
