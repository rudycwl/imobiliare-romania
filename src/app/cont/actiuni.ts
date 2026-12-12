"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { deschideSesiune, inchideSesiune, utilizatorCurent } from "@/lib/auth";
import { creeazaAnunt, editeaza, poatePublica, prelungesteAnunt, retrageAnunt, type AnuntNou } from "@/lib/anunturi";
import { ANUNTURI_GRATUITE } from "@/lib/tarife";
import { esteTipUtilizator, slugify, TIPURI, TRANZACTII } from "@/lib/etichete";
import { getOras } from "@/lib/geo";
import { anuntaAgentieNoua, aplicaOfertaFondator, getInvitatieValabila } from "@/lib/fondatori";
import { trimiteEmailAgentieConfirmata } from "@/lib/email-agentie-confirmata";
import { cifreCui, confirmareAutomata, coreleaza, cuiValid, verificaCuiAnaf } from "@/lib/anaf";
import { aplicaRecomandare } from "@/lib/atribuire";
import { aplicaFiltru } from "@/lib/moderare";
import { stocareConfigurata } from "@/lib/stocare";
import { stergeAnuntDefinitiv } from "@/lib/stergere-anunt";
import { atasazaPozeDinSite } from "@/lib/poze-agentie";
import { esteLinkAnuntAgentie } from "@/lib/import-site-softimobiliar";
import { completeazaCoordonate } from "@/lib/geocodare";
import { ipClient, noteaza, permis, sterge } from "@/lib/limita";
import { trimiteConfirmare } from "@/lib/confirmare";
import { LUNGIME, preaLung } from "@/lib/lungimi";
import { citesteCaracteristici } from "@/lib/caracteristici";

const MIN15 = 15 * 60_000;
const ORA = 60 * 60_000;

/** `camp`: câmpul greșit (formularul îl marchează și îl aduce în față). */
export type Stare = { eroare?: string; camp?: string; valori?: Record<string, string> } | undefined;

// React golește formularul după trimitere; returnăm valorile (fără parolă) ca să nu fie retastate.
// Câmpurile cu mai multe valori (bifele de dotări) se întorc despărțite prin virgulă.
const esec = (eroare: string, f: FormData, camp?: string): Stare => {
  const valori: Record<string, string> = {};
  for (const [k, v] of f.entries()) {
    if (typeof v !== "string" || k === "parola") continue;
    valori[k] = k in valori ? `${valori[k]},${v}` : v;
  }
  return { eroare, ...(camp ? { camp } : {}), valori };
};

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function inregistrare(_: Stare, f: FormData): Promise<Stare> {
  const tip = text(f, "tip");
  if (!esteTipUtilizator(tip)) return esec("Alege tipul de cont.", f);
  const juridic = tip !== "persoana-fizica";
  const persoana = text(f, "nume");
  const denumire = juridic ? text(f, "denumire") : persoana;
  const cui = juridic ? text(f, "cui").toUpperCase().replace(/\s/g, "") : null;
  const email = text(f, "email").toLowerCase();
  const telefon = text(f, "telefon").replace(/\s/g, "");
  const parola = String(f.get("parola") ?? "");
  const judet = text(f, "judet");
  const oras = text(f, "oras");

  if (!denumire || !persoana) return esec("Completează numele.", f);
  const lung = preaLung([["Numele", persoana, LUNGIME.nume], ["Denumirea", denumire, LUNGIME.nume], ["Emailul", email, LUNGIME.email], ["Parola", parola, LUNGIME.parola]]);
  if (lung) return esec(lung, f);
  if (juridic && !/^(RO)?\d{2,10}$/.test(cui!)) return esec("CUI invalid (ex. RO12345678).", f);
  if (!/^\S+@\S+\.\S+$/.test(email)) return esec("Adresa de email nu e validă.", f);
  if (!/^0\d{9}$/.test(telefon)) return esec("Telefonul trebuie să aibă 10 cifre și să înceapă cu 0.", f);
  if (parola.length < 8) return esec("Parola trebuie să aibă cel puțin 8 caractere.", f);
  if (!getOras(judet, oras)) return esec("Alege județul și orașul.", f);
  const site = tip === "agentie" ? text(f, "site").slice(0, 200) : "";
  if (site && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(site)) return esec("Adresa site-ului nu e validă (ex. www.agentia-ta.ro).", f, "site");
  // Cel mult 5 conturi noi pe oră de la aceeași adresă.
  const ip = await ipClient();
  if (!permis(`inreg:${ip}`, 5, ORA)) return esec("Prea multe conturi create de la această conexiune. Încearcă peste o oră.", f);
  noteaza(`inreg:${ip}`);

  // Agențiile: CUI-ul trebuie să fie al unei firme active la ANAF, unul singur pe CUI, iar contul rămâne
  // „în verificare” până îl corelăm cu agenția (Rudy, 08.12.2026: „ca sa nu poata o persoana fizica sa se inregistreze ca agentie”;
  // „trebuie corelat CUI-ul agentiei”). Fără confirmare: fără profil public, fără anunțuri, fără ofertă.
  let anaf: { denumire: string; caen: string; regCom: string } | null = null;
  let anafEroare: string | null = null;
  let confirmata = false;
  if (tip === "agentie") {
    if (!cuiValid(cui!)) return esec("CUI-ul nu e valid (cifra de control nu se potrivește). Verifică cifrele.", f, "cui");
    const cifre = cifreCui(cui!);
    const existent = await db.utilizator.findFirst({ where: { tip: "agentie", stersLa: null, cui: { in: [cifre, `RO${cifre}`] } }, select: { id: true } });
    if (existent) return esec("Există deja un cont de agenție cu acest CUI. Scrie-ne la agentii@cheiamea.ro dacă e agenția ta.", f, "cui");
    const r = await verificaCuiAnaf(cifre);
    if (r.stare === "inexistent") return esec("CUI-ul nu apare la ANAF. Verifică cifrele.", f, "cui");
    if (r.stare === "radiat") return esec("Firma cu acest CUI e radiată la ANAF. Contul de agenție cere o firmă activă.", f, "cui");
    if (r.stare === "inactiv") return esec("Firma cu acest CUI e declarată inactivă la ANAF. Contul de agenție cere o firmă activă.", f, "cui");
    if (r.stare === "ok") {
      anaf = { denumire: r.denumire, caen: r.caen, regCom: r.regCom };
      confirmata = confirmareAutomata(coreleaza(r.denumire, { denumire, email, site }));
    }
    // ANAF indisponibil: contul se face, dar rămâne în verificare (îl verificăm noi); motivul apare în /admin/conturi.
    if (r.stare === "indisponibil") anafEroare = (r.motiv ?? "fără motiv").slice(0, 200);
    if (await getInvitatieValabila(text(f, "cod"))) confirmata = true;
  }

  try {
    const u = await db.utilizator.create({
      data: {
        tip,
        nume: denumire,
        contact: juridic ? persoana : null,
        cui: tip === "agentie" ? cifreCui(cui!) : cui,
        email,
        telefon,
        judet,
        oras,
        ...(tip === "agentie"
          ? { site: site || null, anafDenumire: anaf?.denumire ?? null, anafCaen: anaf?.caen ?? null, anafEroare, regCom: anaf?.regCom || null, agentieConfirmataLa: confirmata ? new Date() : null }
          : {}),
        parolaHash: await bcrypt.hash(parola, 10),
        slug: `${slugify(denumire)}-${randomBytes(3).toString("hex")}`,
      },
    });
    await deschideSesiune(u.id);
    after(() => trimiteConfirmare(u.id));
    await aplicaRecomandare(u.id, tip);
    if (tip === "agentie") {
      // Oferta se aplică doar agențiilor confirmate; celelalte o primesc la confirmare (/admin/conturi).
      const fondator = confirmata ? await aplicaOfertaFondator(u.id, text(f, "cod")) : false;
      after(() => anuntaAgentieNoua({ ...u, email, telefon }, fondator, { confirmata, anafDenumire: anaf?.denumire ?? null, anafCaen: anaf?.caen ?? null, cui: u.cui, site: site || null }));
      // 12.12.2026: și agențiile confirmate automat la înscriere primesc emailul de bun venit (până acum îl primeau doar cele confirmate din panou).
      if (confirmata) after(() => trimiteEmailAgentieConfirmata({ nume: denumire, email, site: site || null }, fondator));
      revalidatePath("/agentii");
      revalidatePath("/pentru-agentii");
    }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return esec("Există deja un cont cu acest email.", f);
    throw e;
  }
  // ?bun-venit=1: contul nou se numără în GA4 / pixel (doar cu acordul din bannerul de cookie-uri).
  redirect("/cont?bun-venit=1");
}

export async function autentificare(_: Stare, f: FormData): Promise<Stare> {
  const email = text(f, "email").toLowerCase();
  // Contra ghicirii parolei: 10 încercări greșite la 15 minute pe cont și 30 pe adresă.
  const ip = await ipClient();
  if (!permis(`login:${email}`, 10, MIN15) || !permis(`login-ip:${ip}`, 30, MIN15))
    return esec("Prea multe încercări greșite. Așteaptă 15 minute sau folosește „Ai uitat parola?”.", f);
  const u = await db.utilizator.findUnique({ where: { email } });
  const ok = u?.parolaHash && (await bcrypt.compare(String(f.get("parola") ?? ""), u.parolaHash));
  if (!u || !ok) {
    noteaza(`login:${email}`);
    noteaza(`login-ip:${ip}`);
    return esec("Email sau parolă greșită.", f);
  }
  sterge(`login:${email}`);
  await deschideSesiune(u.id);
  const inapoi = text(f, "inapoi");
  // Doar adrese din site: „//site.ro” și „/\site.ro” ar duce în altă parte.
  redirect(/^\/(?![\/\\])/.test(inapoi) ? inapoi : "/cont");
}

/** Butonul „Trimite din nou” de pe pagina contului: cel mult 3 emailuri pe oră. */
export async function retrimiteConfirmare() {
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare");
  if (!permis(`confirmare:${u.id}`, 3, ORA)) redirect("/cont?confirmare=limita");
  noteaza(`confirmare:${u.id}`);
  const ok = await trimiteConfirmare(u.id);
  redirect(`/cont?confirmare=${ok ? "trimis" : "netrimis"}`);
}

export async function deconectare() {
  await inchideSesiune();
  redirect("/");
}

/** Citește și validează câmpurile comune formularelor de adăugare și editare. */
/** Punctul pus de proprietar pe hartă, rotunjit la ~10 m; fără punct, îl căutăm noi după cartier. */
function citestePunct(f: FormData) {
  const lat = Math.round(Number(f.get("lat")) * 1e4) / 1e4;
  const lng = Math.round(Number(f.get("lng")) * 1e4) / 1e4;
  // Doar puncte din România (cu o margine mică).
  const ok = f.get("lat") && f.get("lng") && lat > 43.5 && lat < 48.4 && lng > 20.2 && lng < 29.8;
  return ok ? { lat, lng, punctProprietar: true } : { lat: null, lng: null, punctProprietar: false };
}

function citesteAnunt(f: FormData): { eroare: string; camp?: string } | { date: AnuntNou } {
  const tip = text(f, "tip");
  const tranzactie = text(f, "tranzactie");
  const titlu = text(f, "titlu");
  const pret = Number(f.get("pret"));
  const suprafata = Number(f.get("suprafata"));
  const judet = text(f, "judet");
  const oras = text(f, "oras");

  const descriere = text(f, "descriere");
  const zona = text(f, "zona");
  const camere = Number(f.get("camere")) || null;

  if (!(tip in TIPURI) || !(tranzactie in TRANZACTII)) return { eroare: "Alege tipul proprietății și tranzacția." };
  if (titlu.length < 10) return { eroare: "Titlul trebuie să aibă cel puțin 10 caractere." };
  const lung = preaLung([["Titlul", titlu, LUNGIME.titlu], ["Descrierea", descriere, LUNGIME.descriere], ["Zona", zona, LUNGIME.zona]]);
  if (lung) return { eroare: lung };
  if (!(pret > 0) || !(suprafata > 0)) return { eroare: "Prețul și suprafața trebuie să fie pozitive." };
  // Valori care nu pot fi reale (și ar strica sortarea și mediile de preț).
  if (pret > 100_000_000 || suprafata > 10_000_000) return { eroare: "Verifică prețul și suprafața: valoarea e prea mare." };
  if (camere != null && (!Number.isInteger(camere) || camere < 1 || camere > 100)) return { eroare: "Numărul de camere trebuie să fie între 1 și 100." };
  if (!getOras(judet, oras)) return { eroare: "Alege județul și orașul." };
  // Secțiunea „Caracteristici” și adresa: aceeași verificare ca în browser (câmpurile obligatorii ale tipului).
  const car = citesteCaracteristici((k) => text(f, k), (k) => f.getAll(k).map(String), tip);
  if (car.erori.length) return { eroare: car.erori[0].mesaj, camp: car.erori[0].camp };
  const strada = text(f, "strada").slice(0, LUNGIME.strada);
  const numar = text(f, "numar").slice(0, LUNGIME.numar);
  return {
    date: {
      ...car.date,
      strada: strada || null,
      numar: (strada && numar) || null,
      locatieExacta: f.get("locatieExacta") === "da",
      titlu,
      descriere,
      tip: tip as keyof typeof TIPURI,
      tranzactie: tranzactie as keyof typeof TRANZACTII,
      pret: Math.round(pret),
      suprafata: Math.round(suprafata),
      camere,
      judet,
      oras,
      zona: zona || "Centru",
    },
  };
}

export async function publicaAnunt(_: Stare, f: FormData): Promise<Stare> {
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare");
  // Doar conturile cu email confirmat publică: oprește anunțurile puse de pe adrese inventate.
  if (!u.emailConfirmat) return esec(MESAJ_EMAIL, f);
  if (u.tip === "agentie" && !u.agentieConfirmata) return esec(MESAJ_AGENTIE_IN_VERIFICARE, f);
  const r = citesteAnunt(f);
  if ("eroare" in r) return esec(r.eroare, f, r.camp);
  if (!(await poatePublica(u))) return esec(MESAJ_LIMITA, f);

  const a = await creeazaAnunt(u.id, r.date, citestePunct(f));
  // Anunț importat din link de pe site-ul agenției: pozele rămase în formular (ordinea aleasă) se descarcă și se urcă acum.
  const sursa = text(f, "sursa");
  const pozeSursa = text(f, "pozeSursa").split(/\s+/).filter(Boolean);
  if (u.tip === "agentie" && sursa && esteLinkAnuntAgentie(sursa)) {
    // Legăm anunțul de pagina sursă: de acum se actualizează singur la 3 ore (src/lib/actualizare-site.ts).
    await db.anunt.update({ where: { id: a.id }, data: { sursaLink: sursa.slice(0, 1000), sursaVerificatLa: new Date(), sursaStare: "ok" } });
    if (pozeSursa.length) await atasazaPozeDinSite(a.id, sursa, pozeSursa).catch((e) => console.error("poze agenție", e));
  }
  after(() => completeazaCoordonate());
  await aplicaFiltru(a.id, r.date.titlu, r.date.descriere);
  // Paginile cache-uite (ISR) arată anunțul nou imediat, nu după expirare.
  revalidatePath("/");
  if (u.tip === "agentie") revalidatePath(`/agentii/${u.slug}`);
  // Pozele se adaugă imediat după publicare, dacă stocarea (Cloudflare R2) e configurată.
  redirect(stocareConfigurata() ? `/cont/anunt/${a.id}/poze?nou=1` : `/anunt/${a.id}?nou=1`);
}

/** Salvează modificările unui anunț propriu; valabilitatea și promovările rămân neschimbate. */
export async function editeazaAnunt(_: Stare, f: FormData): Promise<Stare> {
  const { u, id } = await proprietarSiId(f);
  const r = citesteAnunt(f);
  if ("eroare" in r) return esec(r.eroare, f, r.camp);
  if (!(await editeaza(id, u.id, r.date, citestePunct(f)))) redirect("/cont");
  after(() => completeazaCoordonate());
  await aplicaFiltru(id, r.date.titlu, r.date.descriere);
  revalidatePath("/");
  revalidatePath(`/anunt/${id}`);
  if (u.tip === "agentie") revalidatePath(`/agentii/${u.slug}`);
  redirect(`/anunt/${id}`);
}

const MESAJ_EMAIL = "Confirmă întâi adresa de email: apasă linkul din emailul primit la înscriere (uită-te și în Spam). Din „Contul meu” îl poți cere din nou.";
const MESAJ_AGENTIE_IN_VERIFICARE = "Contul agenției e în verificare: confirmăm că CUI-ul e al agenției (de obicei în aceeași zi lucrătoare). După confirmare poți publica anunțuri.";
const MESAJ_LIMITA = `Ai deja ${ANUNTURI_GRATUITE} anunțuri active, cât permite publicarea gratuită. Retrage un anunț vândut sau închiriat din „Contul meu” și apoi publică-l pe cel nou.`;

async function proprietarSiId(f: FormData) {
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare");
  const id = Number(f.get("id"));
  if (!Number.isInteger(id)) redirect("/cont");
  return { u, id };
}

function dupaSchimbare(u: { tip: string; slug: string }, id: number) {
  revalidatePath("/");
  revalidatePath(`/anunt/${id}`);
  if (u.tip === "agentie") revalidatePath(`/agentii/${u.slug}`);
  redirect("/cont#anunturile-mele");
}

/** „Retrage” din „Contul meu”: anunțul dispare de pe site. */
export async function retrage(f: FormData) {
  const { u, id } = await proprietarSiId(f);
  await retrageAnunt(id, u.id);
  dupaSchimbare(u, id);
}

/** „Șterge definitiv” din „Contul meu”: doar anunțurile retrase sau expirate (cele active se retrag întâi). */
export async function stergeDefinitiv(f: FormData) {
  const { u, id } = await proprietarSiId(f);
  await stergeAnuntDefinitiv(id, u.id);
  revalidatePath("/");
  if (u.tip === "agentie") revalidatePath(`/agentii/${u.slug}`);
  redirect("/cont?fila=expirate#anunturile-mele");
}

/** „Șterge toate” din fila „Expirate sau retrase”. */
export async function stergeToateExpirate() {
  const u = await utilizatorCurent();
  if (!u) redirect("/cont/autentificare");
  const lista = await db.anunt.findMany({ where: { proprietarId: u.id, expiraLa: { lte: new Date() } }, select: { id: true } });
  for (const a of lista) await stergeAnuntDefinitiv(a.id, u.id);
  revalidatePath("/");
  if (u.tip === "agentie") revalidatePath(`/agentii/${u.slug}`);
  redirect("/cont#anunturile-mele");
}

/** „Prelungește” / „Reactivează” din „Contul meu”. Eroarea ajunge în pagină prin ?eroare=. */
export async function prelungeste(f: FormData) {
  const { u, id } = await proprietarSiId(f);
  const a = await db.anunt.findFirst({ where: { id, proprietarId: u.id }, select: { expiraLa: true } });
  if (!a) redirect("/cont");
  // Un anunț expirat redevine activ, deci contează la limită; unul încă activ se poate prelungi oricând.
  if (a.expiraLa <= new Date() && !(await poatePublica(u))) redirect("/cont?eroare=limita#anunturile-mele");
  await prelungesteAnunt(id, u.id);
  dupaSchimbare(u, id);
}

/** „Oprește / pornește actualizarea automată” la un anunț importat din link de pe site-ul agenției. */
async function comutaActualizareSite(f: FormData, porneste: boolean) {
  const { u, id } = await proprietarSiId(f);
  await db.anunt.updateMany({ where: { id, proprietarId: u.id, sursaLink: { not: null } }, data: porneste ? { sursaActiva: true, sursaDisparut: 0 } : { sursaActiva: false } });
  revalidatePath("/cont");
  redirect("/cont#anunturile-mele");
}

// Două acțiuni separate: un buton cu formAction nu trimite și name/value (React le omite), deci „porneste=da” nu ajungea pe server.
export async function opresteActualizareSite(f: FormData) {
  await comutaActualizareSite(f, false);
}

export async function pornesteActualizareSite(f: FormData) {
  await comutaActualizareSite(f, true);
}
