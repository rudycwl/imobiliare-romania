// 22.12.2026 (Rudy: „te rog”): după o publicare, o pagină deschisă înainte cere fișiere JS din versiunea veche,
// care nu mai există („Cannot read properties of undefined (reading 'call')”, ChunkLoadError).
// Pagina de eroare recunoaște aceste erori și reîncarcă o singură dată pagina, ca vizitatorul să primească versiunea nouă.

const SEMNE = [/reading 'call'/i, /ChunkLoadError/i, /Loading chunk [\w-]+ failed/i, /Loading CSS chunk/i, /dynamically imported module/i, /Failed to find Server Action/i];

/** E o eroare de versiune veche (după publicare)? */
export function eEroareVersiuneVeche(e: { name?: string; message?: string } | null | undefined): boolean {
  if (!e) return false;
  const t = `${e.name ?? ""} ${e.message ?? ""}`;
  return SEMNE.some((r) => r.test(t));
}

export const CHEIE_REINCARCARE = "cheiamea-reincarcat-la";
const PAUZA_MS = 60_000;

/** Reîncărcăm doar dacă nu am făcut-o deja în ultimul minut (fără bucle de reîncărcare). */
export function poateReincarca(ultima: string | null, acum: number): boolean {
  const t = Number(ultima);
  return !Number.isFinite(t) || t <= 0 || acum - t > PAUZA_MS;
}
