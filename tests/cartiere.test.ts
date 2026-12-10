import assert from "node:assert/strict";
import { test } from "node:test";
import { cartier, numeZona } from "../src/lib/cartiere";

const cj = (z: string) => cartier(z, "cluj", "cluj-napoca");
const nz = (z: string) => numeZona(z, "cluj", "cluj-napoca");

test("cartierul: variantele aceluiași cartier se adună, cu numele scris corect", () => {
  for (const z of ["manastur", "Mănăștur", "Cartierul Manastur", "manastur parang", "manastur p ta flora"]) assert.deepEqual(cj(z), { nume: "Mănăștur", slug: "manastur" });
  for (const z of ["iris", "iris auchan", "iris oasului", "iris p ta garii"]) assert.deepEqual(cj(z), { nume: "Iris", slug: "iris" });
  for (const z of ["centru", "centru horea", "horea", "p ta mihai viteazul", "centru p ta mihai viteazu", "centru fara zona"]) assert.deepEqual(cj(z), { nume: "Centru", slug: "centru" });
  assert.deepEqual(cj("dambul rotund dambul rotund"), { nume: "Dâmbul Rotund", slug: "dambul-rotund" });
  assert.deepEqual(cj("intre lacuri dunarii"), { nume: "Între Lacuri", slug: "intre-lacuri" });
  assert.deepEqual(cj("aeroport"), { nume: "Aeroport", slug: "aeroport" });
  // „irisului” nu e cartierul Iris.
  assert.equal(cj("irisului").slug, "irisului");
});

test("cartierul: cheia din link dă același cartier (redirecționarea linkurilor vechi)", () => {
  for (const z of ["iris auchan", "semicentral p ta abator", "europa eugen ionesco", "buna ziua", "aeroport"]) {
    const s = cj(z).slug;
    assert.equal(cj(s.replace(/-/g, " ")).slug, s);
  }
});

test("cartierul: alte orașe", () => {
  assert.deepEqual(cartier("Tatarasi", "iasi", "iasi"), { nume: "Tătărași", slug: "tatarasi" });
  assert.deepEqual(cartier("central", "cluj", "gilau"), { nume: "Centru", slug: "centru" });
  assert.deepEqual(cartier("eroilor", "cluj", "floresti"), { nume: "Eroilor", slug: "eroilor" });
  assert.deepEqual(cartier("sesul de sus", "cluj", "floresti"), { nume: "Șesul de Sus", slug: "sesul-de-sus" });
  assert.deepEqual(cartier("", "iasi", "iasi"), { nume: "", slug: "" });
  // Regula pentru Iris e doar a Clujului.
  assert.equal(cartier("iris auchan", "iasi", "iasi").slug, "iris-auchan");
});

test("zona pe anunț: fără majuscule și fără diacritice devine scrisă corect, restul rămâne", () => {
  assert.equal(nz("manastur"), "Mănăștur");
  assert.equal(nz("manastur parang"), "Mănăștur – Parâng");
  assert.equal(nz("semicentral p ta abator"), "Semicentral – Piața Abator");
  assert.equal(nz("gruia fara zona"), "Gruia");
  assert.equal(nz("dambul rotund dambul rotund"), "Dâmbul Rotund");
  assert.equal(nz("horea"), "Centru – Horea");
  assert.equal(nz("gheorgheni fsega"), "Gheorgheni – FSEGA");
  assert.equal(nz("Zona Iulius Mall, aproape de lac"), "Zona Iulius Mall, aproape de lac");
  assert.equal(numeZona("Jucu de Sus", "cluj", "jucu"), "Jucu de Sus");
});
