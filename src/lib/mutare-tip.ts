import type { TipUtilizator } from "@/modules/types";

/** Tipul în care poate fi mutat un cont din panou: doar firmă ↔ dezvoltator. Agențiile trec prin verificarea CUI-ului, deci nu se mută de aici. */
export function tipDupaMutare(tip: string): TipUtilizator | null {
  if (tip === "firma") return "dezvoltator";
  if (tip === "dezvoltator") return "firma";
  return null;
}
