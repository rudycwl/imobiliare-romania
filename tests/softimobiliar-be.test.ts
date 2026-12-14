import { test } from "node:test";
import assert from "node:assert/strict";
import { anuntDinPagina } from "../src/lib/import-site-softimobiliar";

const pagina = (status: string) => `<html><head><base href="https://www.exemplu.ro/"></head><body>
<h1 class="captions">Apartament 2 camere Cetate</h1>
<div class="info"><div class="price"><span class="price-num"> 139,900 EUR </span></div></div>
<div class="be-keyfacts"><span>ID: <b>LUC1191</b></span><span>Suprafață construită: <b>80 mp</b></span><span>Zonă: <b>Central, Timisoara</b></span><span>Status: <b>${status}</b></span></div>
<a href="images/propertiessite/img_1191_1.jpg"><img src="images/propertiessmall/img_1191_1.jpg"></a>
<img src="https://www.exemplu.ro/images/propertiessite/img_1191_2.png">
<ul><li class="condition-item"><span>Zona: </span> <span class="value">Central</span></li>
<li class="condition-item"><span>Suprafata utila: </span> <span class="value"> 67 mp </span></li>
<li class="condition-item"><span>Camere: </span> <span class="value">2</span></li>
<li class="condition-item"><span>Etaj: </span> <span class="value"> 2/4 </span></li></ul>
<div class="row description"><div class="col">Descriere<br>Apartament renovat.<br>Liber imediat.</div></div>
</body></html>`;
const URL_ = "https://www.exemplu.ro/apartament-2-camere-de-vanzare-central-timisoara-1191.html";

test("șablonul Soft Imobiliar „be”: anunț disponibil", () => {
  const r = anuntDinPagina(pagina("Disponibil"), URL_, { judet: "Timiș", oras: "Timișoara" });
  assert.ok(!("eroare" in r));
  if ("eroare" in r) return;
  assert.equal(r.externId, "1191");
  assert.equal(r.rand.titlu, "Apartament 2 camere Cetate");
  assert.equal(r.rand.pret, "139900");
  assert.equal(r.rand.tranzactie, "vanzare");
  assert.equal(r.rand.tip, "apartament");
  assert.equal(r.rand.suprafata, "67");
  assert.equal(r.rand.camere, "2");
  assert.equal(r.rand.judet, "Timiș");
  assert.equal(r.rand.zona, "Central");
  assert.match(r.rand.descriere, /Apartament renovat\.\nLiber imediat\./);
  assert.deepEqual(r.rand.poze.split(" "), ["https://www.exemplu.ro/images/propertiessite/img_1191_1.jpg", "https://www.exemplu.ro/images/propertiessite/img_1191_2.png"]);
});

test("șablonul „be”: anunț închiriat sau vândut = dispărut", () => {
  const r = anuntDinPagina(pagina("Închiriat"), URL_, {});
  assert.ok("eroare" in r && /nu e un anunț/.test(r.eroare));
});
