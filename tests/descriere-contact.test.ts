import assert from "node:assert/strict";
import { test } from "node:test";
import { faraRanduriContact, siteAgentie } from "../src/lib/descriere-contact";

test("rândurile de contact ale agenției dispar, textul despre proprietate rămâne", () => {
  const d = "Hotel in constructie in zona Cetate.\nAre parcare de 6 locuri.\nPentru mai multe informatii si vizionari sunati: DAN - 0756 // 33 // 44 // 36 -\n📌 COD OFERTA / ID intern :  📍  P7808 📍\n🎁 Zilnic, oferte noi si actualizate pe: 🌐 www.vanzarialba.ro  🏠\n😊 Va asteptam la vizionare !";
  assert.equal(faraRanduriContact(d), "Hotel in constructie in zona Cetate.\nAre parcare de 6 locuri.");
  assert.equal(faraRanduriContact("Teren 800 mp.Gaz, curent, canalizarePentru detalii sunati GEORGE: - 0756 // 33 // 44 // 31 -📌 COD OFERTA / ID intern : 📍 P1 📍"), "Teren 800 mp.Gaz, curent, canalizare");
  assert.equal(faraRanduriContact("Casa noua.\nPentru detalii si vizionari sunati:\nTavi 0756 // 33 // 44 // 32"), "Casa noua.");
  const normal = "Apartament 2 camere, 54 mp, 85.000 euro.\nDetalii la vizionare. Construit in 1985, etaj 4/10.";
  assert.equal(faraRanduriContact(normal), normal);
  assert.equal(faraRanduriContact("Sunati 0756334436"), "Sunati 0756334436"); // nu lăsăm descrierea goală
});

test("site-ul agenției vine din adresa anunțului", () => {
  assert.deepEqual(siteAgentie("https://www.vanzarialba.ro/teren-1"), { nume: "www.vanzarialba.ro", url: "https://www.vanzarialba.ro" });
  assert.equal(siteAgentie("javascript:alert(1)"), null);
  assert.equal(siteAgentie(null), null);
});
