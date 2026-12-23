import { notFound, redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Vanzator } from "@/components/Vanzator";
import { ListaAnunturi } from "@/components/AnuntCard";
import { Paginare } from "@/components/Paginare";
import { cautaAnunturi } from "@/lib/anunturi";
import { getJudet, getOras } from "@/lib/geo";
import { getAgentie } from "@/lib/utilizatori";

export const PE_PAGINA = 60;

/** Adresa paginii p din profilul agenției: prima e /agentii/slug, restul /agentii/slug/pagina/p. */
export const linkPagina = (slug: string, p: number) => `/agentii/${slug}${p > 1 ? `/pagina/${p}` : ""}`;

/** Profilul agenției cu anunțurile ei, câte 60 pe pagină, și butoanele de pagini dedesubt. */
export async function ProfilAgentie({ slug, pagina }: { slug: string; pagina: number }) {
  const a = await getAgentie(slug);
  if (!a) notFound();
  const { anunturi, total } = await cautaAnunturi({ proprietar: a.id }, PE_PAGINA, pagina);
  const pagini = Math.max(1, Math.ceil(total / PE_PAGINA));
  // O pagină prea mare (de ex. după ce s-au șters anunțuri) duce la ultima pagină care există.
  if (pagina > pagini) redirect(linkPagina(slug, pagini));
  return (
    <>
      <Breadcrumbs items={[{ href: "/agentii", label: "Agenții" }, { label: a.nume }]} />
      <h1 className="ascuns-vizual">{a.nume}{pagina > 1 ? ` – pagina ${pagina}` : ""}</h1>
      <Vanzator u={a} />
      <p className="muted">
        {getOras(a.judet, a.oras)?.nume}, {getJudet(a.judet)?.nume} · Tel. {a.telefon}
      </p>
      <ListaAnunturi anunturi={anunturi} total={total} de={(pagina - 1) * PE_PAGINA + 1} gol="Agenția nu are încă anunțuri publicate." />
      <Paginare pagina={pagina} pagini={pagini} link={(p) => linkPagina(slug, p)} />
    </>
  );
}
