/** Numerele paginilor din jurul celei curente, cu prima și ultima mereu vizibile („…” între ele). */
export function paginiVizibile(curenta: number, total: number): (number | "…")[] {
  const set = new Set([1, total, curenta - 2, curenta - 1, curenta, curenta + 1, curenta + 2].filter((p) => p >= 1 && p <= total));
  const lista = [...set].sort((a, b) => a - b);
  return lista.flatMap((p, i) => (i && p - lista[i - 1] > 1 ? ["…" as const, p] : [p]));
}
