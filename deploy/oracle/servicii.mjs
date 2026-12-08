// Verifică singur serviciile externe (Brevo, Cloudflare R2) cu cheile din /etc/cheiamea/env.json și duce
// configurarea emailurilor cât se poate fără butoane: adaugă domeniul în Brevo, cere verificarea, creează
// expeditorul și trimite un singur email de test. Rândurile DNS nu le schimbă singur: le pune adminul
// din /admin/email („Pune rândurile în Netlify DNS”).
// Rezultatul (fără nicio cheie) apare public în /configurare/stare, ca să poată fi verificat de oriunde.
import { createHash, createHmac } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const TEST_TRIMIS = "/etc/cheiamea/email-test-trimis";

async function cerere(url, { metoda = "GET", antete = {}, corp } = {}) {
  try {
    const r = await fetch(url, {
      method: metoda,
      headers: { accept: "application/json", ...(corp === undefined ? {} : { "content-type": "application/json" }), ...antete },
      body: corp === undefined ? undefined : typeof corp === "string" ? corp : JSON.stringify(corp),
      signal: AbortSignal.timeout(20000),
    });
    const text = await r.text();
    let date = {};
    try { date = text ? JSON.parse(text) : {}; } catch { date = { message: text.slice(0, 300) }; }
    return { ok: r.ok, status: r.status, date, text };
  } catch (e) {
    return { ok: false, status: 0, date: { message: String(e?.message ?? e) }, text: "" };
  }
}

const mesaj = (r) => String(r.date?.message ?? r.date?.code ?? `HTTP ${r.status}`).slice(0, 300);

// ---------- Brevo ----------

async function brevo(env, metoda, cale, corp) {
  return cerere(`https://api.brevo.com/v3${cale}`, { metoda, corp, antete: { "api-key": env.BREVO_API_KEY } });
}

async function email(env) {
  if (!env.BREVO_API_KEY) return { stare: "lipseste-cheia" };
  const expeditor = (env.EMAIL_EXPEDITOR || "noreply@cheiamea.ro").trim().toLowerCase();
  const domeniu = expeditor.split("@")[1];
  const cont = await brevo(env, "GET", "/account");
  // Cel mai des: „unrecognised IP address” (Brevo → Settings → Security → Authorized IPs).
  if (!cont.ok) return { stare: "cheie-refuzata", mesaj: mesaj(cont) };

  let d = await brevo(env, "GET", `/senders/domains/${domeniu}`);
  if (!d.ok && d.status === 404) {
    const p = await brevo(env, "POST", "/senders/domains", { name: domeniu });
    if (!p.ok) return { stare: "domeniu-refuzat", mesaj: mesaj(p) };
    d = await brevo(env, "GET", `/senders/domains/${domeniu}`);
  }
  if (!d.ok) return { stare: "domeniu-necitit", mesaj: mesaj(d) };

  const randuri = Object.values(d.date?.dns_records ?? {}).filter((r) => r?.type && r?.value);
  const lista = () => randuri.map((r) => ({ tip: r.type, nume: r.host_name, gasit: !!r.status }));
  if (!(d.date?.authenticated && d.date?.verified)) {
    await brevo(env, "PUT", `/senders/domains/${domeniu}/authenticate`);
    d = await brevo(env, "GET", `/senders/domains/${domeniu}`);
    if (d.ok) randuri.splice(0, randuri.length, ...Object.values(d.date?.dns_records ?? {}).filter((r) => r?.type && r?.value));
  }
  const gata = !!(d.date?.authenticated && d.date?.verified);
  if (!gata) return { stare: "astept-dns", domeniu, randuri: lista() };

  const s = await brevo(env, "GET", "/senders");
  if (!(s.date?.senders ?? []).some((x) => String(x.email).toLowerCase() === expeditor)) {
    await brevo(env, "POST", "/senders", { name: "CheiaMea", email: expeditor });
  }
  // Un singur email de test, la primul admin, ca proprietarul să vadă că merge.
  const admin = String(env.ADMIN_EMAILS ?? "").split(",")[0]?.trim();
  if (admin && !existsSync(TEST_TRIMIS)) {
    const t = await brevo(env, "POST", "/smtp/email", {
      sender: { name: "CheiaMea", email: expeditor },
      to: [{ email: admin }],
      subject: "CheiaMea: emailurile site-ului merg",
      textContent: "Bună,\n\nDacă citești asta, site-ul CheiaMea poate trimite emailuri: „Am uitat parola” și alertele pentru căutările salvate funcționează.\n\nEchipa CheiaMea",
    });
    if (t.ok) writeFileSync(TEST_TRIMIS, new Date().toISOString());
    else return { stare: "test-esuat", domeniu, mesaj: mesaj(t) };
  }
  return { stare: "gata", domeniu, testTrimis: existsSync(TEST_TRIMIS) ? readFileSync(TEST_TRIMIS, "utf8").trim() : null };
}

// ---------- Cloudflare R2 (semnătură S3 v4, doar o listare de 1 obiect) ----------

const sha = (s) => createHash("sha256").update(s).digest("hex");
const hmac = (k, s) => createHmac("sha256", k).update(s).digest();

/** Acceptă atât ID-ul contului, cât și adresa S3 (https://<id>.r2.cloudflarestorage.com) copiată din Cloudflare. */
export const contR2 = (v) => String(v ?? "").trim().replace(/^https?:\/\//, "").split(".")[0].split("/")[0];

async function r2(env) {
  const cont = contR2(env.R2_ACCOUNT_ID);
  if (!cont || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) return { stare: "lipsesc-cheile" };
  const bucket = env.R2_BUCKET || "cheiamea-poze";
  const host = `${cont}.r2.cloudflarestorage.com`;
  const acum = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const zi = acum.slice(0, 8);
  const qs = "list-type=2&max-keys=1";
  const antete = `host:${host}\nx-amz-content-sha256:${sha("")}\nx-amz-date:${acum}\n`;
  const semnate = "host;x-amz-content-sha256;x-amz-date";
  const canonic = ["GET", `/${bucket}`, qs, antete, semnate, sha("")].join("\n");
  const scop = `${zi}/auto/s3/aws4_request`;
  const deSemnat = ["AWS4-HMAC-SHA256", acum, scop, sha(canonic)].join("\n");
  const k = hmac(hmac(hmac(hmac(`AWS4${env.R2_SECRET_ACCESS_KEY}`, zi), "auto"), "s3"), "aws4_request");
  const r = await cerere(`https://${host}/${bucket}?${qs}`, {
    antete: {
      "x-amz-date": acum,
      "x-amz-content-sha256": sha(""),
      authorization: `AWS4-HMAC-SHA256 Credential=${env.R2_ACCESS_KEY_ID}/${scop}, SignedHeaders=${semnate}, Signature=${createHmac("sha256", k).update(deSemnat).digest("hex")}`,
    },
  });
  if (r.ok) return { stare: "gata" };
  return { stare: "chei-refuzate", mesaj: (r.text.match(/<Message>([^<]*)/)?.[1] ?? mesaj(r)).slice(0, 200) };
}

/**
 * O cerere semnată (S3 v4) către bucket-ul R2: GET/PUT pe o cheie, sau listare (cheie goală + query).
 * Folosită de copia pg_dump de noapte și de restaurarea din copie (scripts/restaureaza-copie.mjs).
 */
export async function cerereR2(env, metoda, cheie = "", query = {}, corp) {
  const cont = contR2(env.R2_ACCOUNT_ID);
  if (!cont || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) return { ok: false, status: 0, text: "lipsesc cheile R2" };
  const bucket = env.R2_BUCKET || "cheiamea-poze";
  const host = `${cont}.r2.cloudflarestorage.com`;
  const acum = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const zi = acum.slice(0, 8);
  const enc = (x) => encodeURIComponent(x).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const cale = `/${bucket}${cheie ? `/${cheie.split("/").map(enc).join("/")}` : ""}`;
  const qs = Object.keys(query).sort().map((k) => `${enc(k)}=${enc(query[k])}`).join("&");
  const hashCorp = corp ? createHash("sha256").update(corp).digest("hex") : sha("");
  const antete = `host:${host}\nx-amz-content-sha256:${hashCorp}\nx-amz-date:${acum}\n`;
  const semnate = "host;x-amz-content-sha256;x-amz-date";
  const canonic = [metoda, cale, qs, antete, semnate, hashCorp].join("\n");
  const scop = `${zi}/auto/s3/aws4_request`;
  const deSemnat = ["AWS4-HMAC-SHA256", acum, scop, sha(canonic)].join("\n");
  const k = hmac(hmac(hmac(hmac(`AWS4${env.R2_SECRET_ACCESS_KEY}`, zi), "auto"), "s3"), "aws4_request");
  try {
    const r = await fetch(`https://${host}${cale}${qs ? `?${qs}` : ""}`, {
      method: metoda,
      body: corp,
      headers: {
        "x-amz-date": acum,
        "x-amz-content-sha256": hashCorp,
        authorization: `AWS4-HMAC-SHA256 Credential=${env.R2_ACCESS_KEY_ID}/${scop}, SignedHeaders=${semnate}, Signature=${createHmac("sha256", k).update(deSemnat).digest("hex")}`,
      },
      signal: AbortSignal.timeout(10 * 60_000),
    });
    const buffer = Buffer.from(await r.arrayBuffer());
    return { ok: r.ok, status: r.status, buffer, text: metoda === "GET" && cheie ? "" : buffer.toString("utf8") };
  } catch (e) {
    return { ok: false, status: 0, text: String(e?.message ?? e) };
  }
}

// ---------- paza site-ului ----------
// La fiecare minut cerem pagina de start; după 5 minute la rând fără răspuns, adminii primesc un email
// (și încă unul când site-ul revine). systemd repornește singur aplicația dacă se oprește.

const PRAG = 5;
let paza = { ok: true, esecuri: 0, cazutLa: null, alertat: false, ultimaEroare: null };

async function anuntaAdminii(env, subiect, text) {
  const admini = String(env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!env.BREVO_API_KEY || !admini.length) return false;
  const r = await brevo(env, "POST", "/smtp/email", {
    sender: { name: "CheiaMea", email: (env.EMAIL_EXPEDITOR || "noreply@cheiamea.ro").trim() },
    to: admini.map((email) => ({ email })),
    subject: subiect,
    textContent: text,
  });
  return r.ok;
}

const ora = (d) => new Date(d).toLocaleString("ro-RO", { timeZone: "Europe/Bucharest" });

export async function pazesteSite(env) {
  const r = await cerere("http://127.0.0.1:3000/", { antete: { accept: "text/html" } });
  if (r.ok) {
    if (paza.alertat) {
      await anuntaAdminii(env, "CheiaMea: site-ul merge din nou", `Bună,\n\nSite-ul cheiamea.ro răspunde din nou (${ora(Date.now())}). Nu răspundea de la ${ora(paza.cazutLa)}.\n\nNu trebuie să faci nimic.`);
    }
    paza = { ok: true, esecuri: 0, cazutLa: null, alertat: false, ultimaEroare: null };
    return;
  }
  paza.esecuri++;
  paza.cazutLa ??= new Date().toISOString();
  paza.ultimaEroare = r.status ? `HTTP ${r.status}` : mesaj(r);
  paza.ok = false;
  if (paza.esecuri >= PRAG && !paza.alertat) {
    paza.alertat = await anuntaAdminii(
      env,
      "CheiaMea: site-ul nu răspunde",
      `Bună,\n\nSite-ul cheiamea.ro nu răspunde de la ${ora(paza.cazutLa)} (${paza.ultimaEroare}). Serverul încearcă singur să-l repornească.\n\nScrie-i lui Claude în proiectul CheiaMea: „site-ul nu merge”. Când revine, primești alt email.`,
    );
  }
}

export const starePaza = () => paza;

// ---------- ciclul ----------

let ultima = { verificat: null };

// ---------- ANAF (verificarea CUI la înscrierea agențiilor) ----------

/** Răspunde serviciul public ANAF de pe acest server? Dacă nu, agențiile noi rămân „în verificare” (le confirmă adminul). */
async function anaf() {
  const r = await cerere("https://webservicesp.anaf.ro/api/PlatitorTvaRest/v9/tva", { metoda: "POST", corp: [{ cui: 14399840, data: new Date().toISOString().slice(0, 10) }] });
  return r.date?.found?.length ? { stare: "raspunde" } : { stare: "nu-raspunde", mesaj: mesaj(r) };
}

export async function verificaServiciile(env) {
  const [e, r, a] = await Promise.all([
    email(env).catch((x) => ({ stare: "eroare", mesaj: String(x) })),
    r2(env).catch((x) => ({ stare: "eroare", mesaj: String(x) })),
    anaf().catch((x) => ({ stare: "eroare", mesaj: String(x) })),
  ]);
  ultima = { verificat: new Date().toISOString(), email: e, r2: r, anaf: a, netlifyToken: !!env.NETLIFY_TOKEN, adminiAnuntati: !!env.ADMIN_EMAILS };
  return ultima;
}

export const stareServicii = () => ({ ...ultima, site: paza });
