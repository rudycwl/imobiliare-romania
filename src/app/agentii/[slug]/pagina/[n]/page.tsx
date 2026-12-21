import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getAgentie } from "@/lib/utilizatori";
import { linkPagina, ProfilAgentie } from "../../ProfilAgentie";

type Props = { params: Promise<{ slug: string; n: string }> };

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, n } = await params;
  const a = await getAgentie(slug);
  return { title: a ? `${a.nume} – pagina ${n}` : "Agenție inexistentă" };
}

export default async function AgentiePaginaN({ params }: Props) {
  const { slug, n } = await params;
  if (!/^\d+$/.test(n)) notFound();
  const p = Number(n);
  // „/pagina/1” sau „/pagina/02” duc la adresa obișnuită a paginii.
  if (p < 2 || String(p) !== n) permanentRedirect(linkPagina(slug, Math.max(1, p)));
  return <ProfilAgentie slug={slug} pagina={p} />;
}
