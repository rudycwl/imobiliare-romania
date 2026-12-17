/** Ziua de azi, ora României, ca dată (miezul nopții UTC), pentru coloana DATE. */
export function ziRomania(acum = new Date()): Date {
  const z = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" }).format(acum);
  return new Date(`${z}T00:00:00Z`);
}
