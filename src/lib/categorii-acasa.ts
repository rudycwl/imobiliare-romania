// Plăcile cu tipuri de proprietate de pe prima pagină (Rudy, 22.12.2026: „aceeași idee” ca la Storia, nu identic).
// Pozele: Unsplash, licență gratuită; autorii și linkurile în public/categorii/SURSE.md.

export type Categorie = { tip: string; nume: string; poza: string };

export const CATEGORII: Categorie[] = [
  { tip: "apartament", nume: "Apartamente", poza: "/categorii/apartament.webp" },
  { tip: "casa", nume: "Case și vile", poza: "/categorii/casa.webp" },
  { tip: "teren", nume: "Terenuri", poza: "/categorii/teren.webp" },
  { tip: "spatiu-comercial", nume: "Spații comerciale", poza: "/categorii/spatiu-comercial.webp" },
  { tip: "birouri", nume: "Birouri", poza: "/categorii/birouri.webp" },
];

export type Tranz = "vanzare" | "inchiriere";

/** Linkul spre căutare pentru o placă. */
export function linkCategorie(tranzactie: Tranz, tip: string) {
  return `/cautare?tranzactie=${tranzactie}&tip=${encodeURIComponent(tip)}`;
}

/** Câte anunțuri are o placă la tranzacția dată (același număr pe care îl arată căutarea din link). */
export function numarCategorie(numar: Record<string, Record<string, number>>, tranzactie: Tranz, c: Categorie) {
  return numar[tranzactie]?.[c.tip] ?? 0;
}

/** „1 anunț”, „2 anunțuri”, „20 de anunțuri”. */
export function textNumar(n: number) {
  if (n === 1) return "1 anunț";
  const r = n % 100;
  return n === 0 || (r >= 1 && r <= 19) ? `${n} anunțuri` : `${n} de anunțuri`;
}
