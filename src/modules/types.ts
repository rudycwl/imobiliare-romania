export type Oras = {
  slug: string;
  nume: string;
  /** Felul localității în SIRUTA (lipsește la cele alese de mână). */
  tip?: "municipiu" | "oras" | "comuna" | "sector";
  /** Aleasă de mână: orașele mari și comunele din jurul lor (apar primele, au pagini promovate). */
  principal?: boolean;
};

export type Judet = {
  slug: string;
  /** Indicativul auto al județului (ex. CJ, B). */
  cod: string;
  nume: string;
  orase: Oras[];
};

export type TipProprietate =
  | "apartament"
  | "casa"
  | "casa-vacanta"
  | "teren"
  | "spatiu-comercial"
  | "birouri"
  | "cladire-birouri"
  | "hala"
  | "depozit"
  | "hotel-pensiune";
export type Tranzactie = "vanzare" | "inchiriere";

export type Anunt = {
  id: number;
  titlu: string;
  descriere: string;
  tip: TipProprietate;
  tranzactie: Tranzactie;
  /** Prețul în euro (pentru închiriere: pe lună). */
  pret: number;
  suprafata: number;
  camere: number | null;
  judet: string;
  oras: string;
  zona: string;
  publicatLa: Date;
  /** Până când e public anunțul. */
  expiraLa: Date;
  imagine: string;
  proprietarId: string;
};

/**
 * Tipuri de cont:
 * - persoana-fizica: proprietar care își publică singur anunțurile
 * - firma: persoană juridică ce nu e agenție (dezvoltator, firmă cu imobile proprii)
 * - agentie: firmă de imobiliare, cu profil public și agenți
 */
export type TipUtilizator = "persoana-fizica" | "firma" | "agentie" | "dezvoltator";

export type Utilizator = {
  id: string;
  slug: string;
  nume: string;
  tip: TipUtilizator;
  telefon: string;
  judet: string;
  oras: string;
  /** Persoana de contact, doar pentru firme și agenții. */
  contact?: string | null;
  /** Doar pentru firme și agenții. */
  cui?: string | null;
  culoare: string;
  /** Agenție Fondatoare (oferta de lansare). */
  fondator?: boolean;
  /** Agențiile: false cât timp contul e în verificare (CUI necorelat). Celelalte tipuri: true. */
  agentieConfirmata?: boolean;
};
