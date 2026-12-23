import { test } from "node:test";
import assert from "node:assert/strict";
import { anuntDinPagina, esteLinkAnuntAgentie } from "@/lib/import-site-softimobiliar";
import { numarHouzez, pozeHouzez } from "@/lib/import-site-houzez";

const U = "https://cartier-rhm.ro/wp-content/uploads/2022/04/";
const pagina = (status: string) => `<html><head><title>Apartament 2 camere Dumbravita - Cartier RHM</title><link rel="stylesheet" href="/wp-content/themes/houzez/style.css"></head><body>
<img src="${U}../09/logo_2_mic-1.png">
<div class="houzez-photoswipe listing-slider"><img src="${U}Freziei-505-1-592x444.jpg"><a href="${U}Freziei-505-1.jpg"></a><img src="${U}Freziei-505-2-592x444.jpg"></div>
<img class="rounded" src="${U}logo_new-150x150.png"><img src="https://cartier-rhm.ro/wp-content/uploads/2026/12/alt-anunt.jpg">
<ul><li><strong>Oraș</strong> <span>Dumbrăvița, Timișoara</span></li><li><strong>Județ</strong> <span>Timiș</span></li>
<li><strong>ID Proprietate:</strong> <span>505</span></li><li><strong>Preț:</strong> <span> €156,000</span></li>
<li><strong>Suprafață Proprietate:</strong> <span>45 mp</span></li><li><strong>Camere:</strong> <span>2</span></li>
<li><strong>Tip Proprietate:</strong> <span>2 Camere, Apartamente</span></li><li><strong>Status Proprietate:</strong> <span>${status}</span></li></ul>
<div class="property-description-wrap property-section-wrap" id="property-description-wrap"><div class="block-wrap"><div class="block-content-wrap"><p>&gt; De vanzare apartament 2 camere, Dumbravita.</p></div></div></div>
</body></html>`;

test("linkurile Houzez sunt recunoscute", () => {
  assert.equal(esteLinkAnuntAgentie("https://cartier-rhm.ro/proprietate/apartament-2-camere-dumbravita/"), true);
  assert.equal(esteLinkAnuntAgentie("https://bisimobiliare.ro/proprietate/casa-bistrita"), true);
  assert.equal(esteLinkAnuntAgentie("https://cartier-rhm.ro/vanzari/vanzari-apartamente/"), false);
});

test("anunțul Houzez se citește: cod, preț, suprafață, localitate curată, doar pozele lui", () => {
  const r = anuntDinPagina(pagina("De Vânzare"), "https://cartier-rhm.ro/proprietate/apartament-2-camere-dumbravita/", { judet: "Timiș", oras: "Timișoara" });
  assert.ok("rand" in r, JSON.stringify(r));
  assert.equal(r.externId, "505");
  assert.equal(r.rand.pret, "156000");
  assert.equal(r.rand.suprafata, "45");
  assert.equal(r.rand.camere, "2");
  assert.equal(r.rand.oras, "Dumbrăvița");
  assert.equal(r.rand.judet, "Timiș");
  assert.equal(r.rand.tranzactie, "vanzare");
  assert.equal(r.rand.titlu, "Apartament 2 camere Dumbravita");
  assert.equal(r.rand.descriere, "De vanzare apartament 2 camere, Dumbravita.");
  assert.deepEqual(r.rand.poze.split(" "), [`${U}Freziei-505-1.jpg`, `${U}Freziei-505-2.jpg`]);
});

test("anunțul vândut = pagina nu mai e anunț (se retrage la recitire)", () => {
  const r = anuntDinPagina(pagina("Vândut"), "https://cartier-rhm.ro/proprietate/apartament-2-camere-dumbravita/");
  assert.ok("eroare" in r && /nu e un anunț/.test(r.eroare));
});

test("numerele Houzez", () => {
  assert.equal(numarHouzez("€156,000"), 156000);
  assert.equal(numarHouzez("79.000€"), 79000);
  assert.equal(numarHouzez("45 mp"), 45);
  assert.equal(numarHouzez("54,5 mp"), 54.5);
  assert.equal(pozeHouzez("<p>fără galerie</p>").length, 0);
});
