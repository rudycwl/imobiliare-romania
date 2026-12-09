import { test } from "node:test";
import assert from "node:assert/strict";
import { anuntDinPagina, esteLinkAnuntAgentie, pozeDinSite } from "@/lib/import-site-softimobiliar";
import { pozeCuSiglaImmoflux } from "@/lib/import-site-crm";

const rebs = `<html><head><script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": ["RealEstateListing", "Apartment"],
  address: { "@type": "PostalAddress", addressCountry: "RO", addressLocality: "Craiova", addressRegion: "Dolj" },
  floorSize: { "@type": "QuantitativeValue", unitCode: "MTK", value: 50.0 },
  image: ["https://media.crmrebs.com/property_images/1/a.jpg", "https://media.crmrebs.com/property_images/1/b.png"],
  name: "2 decomandate Rovine",
  numberOfRooms: 2,
  offers: { "@type": "Offer", businessFunction: "http://purl.org/goodrelations/v1#LeaseOut", price: 330, priceCurrency: "EUR" },
  description: "Apartament de închiriat",
})}</script></head><body><h1>2 decomandate Rovine</h1><footer>crmrebs</footer></body></html>`;

const immoflux = `<html><body><h1>Casa 4 camere Tuzla</h1>
<span class="property-show-price"> 187.500€</span>
<ul class="list-group property-show-carac"><li>ID: <b>P3396</b></li><li>Nr. camere: <b>4</b></li><li>S. utila: <b>180.00 mp</b></li><li>Etaj: <b>Etaj 2</b></li></ul>
<div class="property-box-price" itemprop="price">999.000€</div>
<img src="https://www.agentia.ro/oferte/3396/big__casa_1.jpg"><img src="https://www.agentia.ro/oferte/3396/big__casa_2.jpg">
<script src="https://fluxcdn.immoflux.ro/x.js"></script></body></html>`;

test("linkurile REBS și ImmoFlux sunt recunoscute; blogul nu", () => {
  assert.equal(esteLinkAnuntAgentie("https://www.biros.ro/apartament-2-camere-de-inchiriat-rovine-craiova-cp3575093/"), true);
  assert.equal(esteLinkAnuntAgentie("https://blueskyimobiliare.ro/apartament-2-camere-de-vanzare-tomis-nord-constanta-3586"), true);
  assert.equal(esteLinkAnuntAgentie("https://foxfort.ro/blog/case-de-vanzare-in-timisoara-top-4-cartiere-in-2025-62"), false);
  assert.equal(esteLinkAnuntAgentie("https://www.stilimobil.ro/apartament-3-camere-de-vanzare-12345.html"), true);
});

test("REBS: datele din JSON-LD; închiriere; orașul și județul; fără PNG", () => {
  const url = "https://www.biros.ro/apartament-2-camere-de-inchiriat-rovine-craiova-cp3575093/";
  const r = anuntDinPagina(rebs, url);
  assert.ok(!("eroare" in r));
  if ("eroare" in r) return;
  assert.equal(r.externId, "3575093");
  assert.equal(r.rand.pret, "330");
  assert.equal(r.rand.tranzactie, "inchiriere");
  assert.equal(r.rand.tip, "apartament");
  assert.equal(r.rand.suprafata, "50");
  assert.equal(r.rand.camere, "2");
  assert.equal(r.rand.oras, "Craiova");
  assert.equal(r.rand.judet, "Dolj");
  assert.deepEqual(pozeDinSite(r.rand.poze.split(" "), url, 30), ["https://media.crmrebs.com/property_images/1/a.jpg"]);
});

test("ImmoFlux vechi: prețul din antet (nu de la anunțurile similare), caracteristici, pozele de pe site", () => {
  const url = "https://www.agentia.ro/casa-vila-4-camere-de-vanzare-central-tuzla-3396";
  const r = anuntDinPagina(immoflux, url, { judet: "Constanța", oras: "Constanța" });
  assert.ok(!("eroare" in r));
  if ("eroare" in r) return;
  assert.equal(r.externId, "P3396");
  assert.equal(r.rand.pret, "187500");
  assert.equal(r.rand.tip, "casa");
  assert.equal(r.rand.tranzactie, "vanzare");
  assert.equal(r.rand.suprafata, "180");
  assert.equal(r.rand.camere, "4");
  assert.equal(r.rand.etaj, "2");
  assert.equal(r.rand.poze.split(" ").length, 2);
});

test("ImmoFlux: pozele cu sigla agenției (wp_), o mărime pe poză, cea mai apropiată de 1024 px", () => {
  const p = (h: string, m: string, f: string) => `https://fluxcdn.immoflux.ro/a/${h}/resize/${m}/sites/228/proprietati/7826/${f}`;
  const html = `<img src="${p("aa", "1900x4224", "wp_unu.jpg")}"><img src="${p("bb", "1024x2276", "wp_unu.jpg")}">
<img src="${p("cc", "540x720", "fara-sigla.jpg")}"><img src="${p("dd", "480x1065", "wp_doi.jpg")}">
<img src="https://fluxcdn.immoflux.ro/a/ee/resize/1024x576/sites/228/proprietati/9999/wp_alt-anunt.jpg">`;
  assert.deepEqual(pozeCuSiglaImmoflux(html, "7826"), [p("bb", "1024x2276", "wp_unu.jpg"), p("dd", "480x1065", "wp_doi.jpg")]);
  assert.deepEqual(pozeCuSiglaImmoflux(`<img src="${p("cc", "540x720", "fara-sigla.jpg")}">`, "7826"), []);
});
