import type { Metadata } from "next";
import { getAgentie } from "@/lib/utilizatori";
import { ProfilAgentie } from "./ProfilAgentie";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

// Listă goală: paginile se generează static la prima vizită (ISR), nu la build.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getAgentie((await params).slug);
  return { title: a?.nume ?? "Agenție inexistentă" };
}

export default async function AgentiePage({ params }: Props) {
  return <ProfilAgentie slug={(await params).slug} pagina={1} />;
}
