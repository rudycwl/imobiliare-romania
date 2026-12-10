// Numele cartierelor, cum se scriu corect. Agențiile și importurile le trimit și „manastur”, „iris auchan”,
// „centru p ta mihai viteazu”: pe site apar „Mănăștur”, „Iris – Auchan”, iar în indicele de prețuri anunțurile
// se adună la cartierul lor. Funcții pure; textul din baza de date nu se schimbă.

/** Fără diacritice, litere mici, doar litere și cifre: „Cartierul Tătărași” → „tatarasi”. */
export function cheieZona(zona: string) {
  return zona
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/^\s*(cartier(ul)?|zona|zone|bulevardul|bd\.?|strada|str\.?)\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Cartierele cunoscute pe oraș: numele corect și alte începuturi de nume care înseamnă același cartier. */
const CARTIERE: Record<string, (string | [string, ...string[]])[]> = {
  "cluj/cluj-napoca": [
    "Andrei Mureșanu", "Borhanci", "Bulgaria", "Bună Ziua", "Calea Turzii", "Dâmbul Rotund", "Europa", "Făget", "Gara", "Gheorgheni",
    "Grigorescu", "Gruia", "Hașdeu", "Iris", "Între Lacuri", "Mănăștur", "Mărăști", "Plopilor", "Semicentral", "Someșeni", "Sopor", "Zorilor",
    // Agențiile pun Horea și Piața Mihai Viteazul și singure, și ca „centru horea”, „centru p-ta Mihai Viteazu”.
    ["Centru", "horea", "p ta mihai viteaz", "piata mihai viteaz"],
  ],
  "iasi/iasi": ["Canta", "Centru", "Nicolina", "Podu Roș", "Tătărași", "Tudor Vladimirescu"],
};

const CUVINTE: Record<string, string> = {
  piata: "Piața", garii: "Gării", taietura: "Tăietura", parang: "Parâng", fantanele: "Fântânele", dunarii: "Dunării", marasti: "Mărăști",
  motilor: "Moților", studentilor: "Studenților", baritiu: "Barițiu", cordos: "Cordoș", sesul: "Șesul", cetatii: "Cetății", cultura: "Cultură",
  fsega: "FSEGA", vivo: "VIVO", a: "a", de: "de", din: "din", la: "la", cu: "cu", sus: "Sus", jos: "Jos",
};

/** „p ta garii” → „Piața Gării”; doar pentru numele scrise fără nicio majusculă. */
const frumos = (cheie: string) =>
  cheie
    .replace(/\bp ta\b/g, "piata")
    .split(" ")
    .map((c, i) => {
      const x = CUVINTE[c] ?? c.charAt(0).toUpperCase() + c.slice(1);
      return i ? x : x.charAt(0).toUpperCase() + x.slice(1);
    })
    .join(" ");

const curata = (zona: string) => cheieZona(zona).replace(/\s*\bfara zona$/, "");

/** Cartierul cunoscut cu care începe numele și ce rămâne după el („iris auchan” → Iris + „auchan”). */
function cunoscut(cheie: string, judet: string, oras: string): { nume: string; rest: string } | null {
  for (const c of CARTIERE[`${judet}/${oras}`] ?? []) {
    const [nume, ...alte] = typeof c === "string" ? [c] : c;
    const k = cheieZona(nume);
    if (cheie === k) return { nume, rest: "" };
    if (cheie.startsWith(`${k} `)) return { nume, rest: cheie.slice(k.length + 1) };
    if (alte.some((a) => cheie.startsWith(a))) return { nume, rest: cheie };
  }
  // „central” și „centru” sunt același loc în orice localitate.
  return /^(central|centrala|centrul|ultracentral)$/.test(cheie) ? { nume: "Centru", rest: "" } : null;
}

/** Cartierul la care se adună anunțul în indicele de prețuri: numele afișat și cheia din link. */
export function cartier(zona: string, judet: string, oras: string): { nume: string; slug: string } {
  const cheie = curata(zona);
  const c = cunoscut(cheie, judet, oras);
  const nume = c ? c.nume : numeZona(zona, judet, oras);
  return { nume, slug: (c ? cheieZona(c.nume) : cheie).replace(/ /g, "-") };
}

/** Zona cum se arată pe anunț și pe hartă: „manastur parang” → „Mănăștur – Parâng”. Ce e scris îngrijit rămâne neschimbat. */
export function numeZona(zona: string, judet: string, oras: string): string {
  const brut = zona.trim();
  const cheie = curata(brut);
  if (!cheie) return "";
  const c = cunoscut(cheie, judet, oras);
  if (c && !c.rest) return c.nume;
  if (brut !== brut.toLowerCase() || /[^a-z0-9 .\-]/.test(brut)) return brut;
  if (c) {
    const rest = c.rest === cheieZona(c.nume) ? "" : frumos(c.rest);
    return rest ? `${c.nume} – ${rest}` : c.nume;
  }
  return frumos(cheie);
}
