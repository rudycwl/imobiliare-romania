import { test } from "node:test";
import assert from "node:assert/strict";
import { citesteRaspunsAnaf, coreleaza, confirmareAutomata, cuiValid, numeDomeniu } from "../src/lib/anaf";

test("cifra de control CUI", () => {
  assert.equal(cuiValid("RO14399840"), true); // Dante International
  assert.equal(cuiValid("14399841"), false);
  assert.equal(cuiValid("1"), false);
});

test("răspunsul ANAF: găsit, inexistent, radiat, inactiv", () => {
  const g = (extra: object, inactiv: object = {}) => ({ found: [{ date_generale: { denumire: "STIL IMOBIL SRL", cod_CAEN: "6831", nrRegCom: "J22/1/2010", stare_inregistrare: "INREGISTRAT din data 01.01.2010", ...extra }, stare_inactiv: { statusInactivi: false, dataRadiere: "", ...inactiv } }], notFound: [] });
  assert.deepEqual(citesteRaspunsAnaf(g({})).stare, "ok");
  assert.equal(citesteRaspunsAnaf({ found: [], notFound: [123] }).stare, "inexistent");
  assert.equal(citesteRaspunsAnaf(g({}, { dataRadiere: "2020-01-01" })).stare, "radiat");
  assert.equal(citesteRaspunsAnaf(g({}, { statusInactivi: true })).stare, "inactiv");
  assert.equal(citesteRaspunsAnaf(null).stare, "indisponibil");
});

test("domeniul: gratuitele nu contează", () => {
  assert.equal(numeDomeniu("ana@stilimobil.ro"), "stilimobil");
  assert.equal(numeDomeniu("https://www.stilimobil.ro/anunturi"), "stilimobil");
  assert.equal(numeDomeniu("ana@gmail.com"), null);
});

test("corelarea: agenția reală se confirmă singură, persoana fizică nu", () => {
  const real = coreleaza("STIL IMOBIL CONSULTING SRL", { denumire: "Stil Imobil", email: "office@stilimobil.ro", site: "www.stilimobil.ro" });
  assert.deepEqual(real, { denumire: true, email: true, site: true });
  assert.equal(confirmareAutomata(real), true);
  // Persoana fizică ce folosește CUI-ul unei agenții, cu email personal: rămâne în verificare.
  const pf = coreleaza("STIL IMOBIL CONSULTING SRL", { denumire: "Stil Imobil", email: "ion.popescu@gmail.com", site: "www.stilimobil.ro" });
  assert.equal(pf.email, false);
  assert.equal(confirmareAutomata(pf), false);
  // Email pe alt domeniu decât firma: rămâne în verificare.
  assert.equal(confirmareAutomata(coreleaza("STIL IMOBIL CONSULTING SRL", { denumire: "Stil Imobil", email: "x@altceva.ro" })), false);
});
