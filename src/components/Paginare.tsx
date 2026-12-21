import Link from "next/link";
import { paginiVizibile } from "@/lib/pagini";

/** Butoanele „Înapoi / 1 2 3 … / Înainte”. `link(p)` dă adresa paginii p. */
export function Paginare({ pagina, pagini, link }: { pagina: number; pagini: number; link: (p: number) => string }) {
  if (pagini <= 1) return null;
  return (
    <nav className="paginare" aria-label="Pagini">
      {pagina > 1 && <Link href={link(pagina - 1)} rel="prev">← Înapoi</Link>}
      {paginiVizibile(pagina, pagini).map((p, i) =>
        p === "…" ? (
          <span key={`p${i}`} className="muted" aria-hidden>…</span>
        ) : (
          <Link key={p} href={link(p)} aria-current={p === pagina ? "page" : undefined} aria-label={`Pagina ${p}`}>{p}</Link>
        ),
      )}
      {pagina < pagini && <Link href={link(pagina + 1)} rel="next">Înainte →</Link>}
    </nav>
  );
}
