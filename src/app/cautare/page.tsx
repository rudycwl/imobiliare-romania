import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Filtre } from "@/components/Filtre";
import { LinkHarta } from "@/components/harta/LinkHarta";
import { SalveazaCautarea } from "@/components/SalveazaCautarea";
import { curataFiltre } from "@/lib/cautari";
import { ListaAnunturi } from "@/components/AnuntCard";
import { cautaAnunturi, type Filtre as F } from "@/lib/anunturi";

// Audit 05.12.2026: descriere proprie și canonical. Căutările cu filtre arată spre /cautare, ca Google să nu le ia drept pagini dublate.
export const metadata: Metadata = {
  title: "Căutare anunțuri",
  description: "Caută apartamente, case, terenuri și spații de vânzare sau de închiriat în toată România: filtre după județ, oraș, preț, camere și suprafață, cu anunțuri de la proprietari și agenții.",
  alternates: { canonical: "/cautare" },
};

export default async function CautarePage({ searchParams }: { searchParams: Promise<F> }) {
  const sp = await searchParams;
  const { anunturi, total } = await cautaAnunturi(sp);
  return (
    <>
      <Breadcrumbs items={[{ label: "Căutare" }]} />
      <div className="titlu-cu-actiune">
        <h1>Caută anunțuri în toată țara</h1>
        <LinkHarta filtre={sp} />
      </div>
      <Filtre valori={sp} action="/cautare" cuJudet />
      <SalveazaCautarea filtre={curataFiltre(sp)} />
      <ListaAnunturi anunturi={anunturi} total={total} />
    </>
  );
}
