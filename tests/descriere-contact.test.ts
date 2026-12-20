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

test("alt număr decât cel de pe buton rămâne în descriere", () => {
  const d = "Casa cu 4 camere.\nPentru detalii, sunati la:\n0723 660160 - Adriana\n0745677647 - Iulian";
  assert.equal(faraRanduriContact(d, ["0745677647"]), d);
  assert.equal(faraRanduriContact("Casa cu 4 camere.\nPentru detalii, sunati la:\n0745 677 647 - Iulian", ["0745677647"]), "Casa cu 4 camere.");
  assert.equal(faraRanduriContact("Teren.\nContactează echipa Grand Imob Expert și programează o vizionare!", ["0749905267"]), "Teren.");
  assert.equal(faraRanduriContact("Se vinde la pretul de 10 euro / mp. Pentru alte informatii si pentru vizionare va rog sa ma contactati la telefon.", []), "Se vinde la pretul de 10 euro / mp.");
  const info = "Teren.\nVizionările se efectuează exclusiv însoțiți de proprietar.";
  assert.equal(faraRanduriContact(info, []), info);
  assert.equal(siteAgentie("https://www.olx.ro/d/oferta/x"), null);
});

test("site-ul agenției vine din adresa anunțului", () => {
  assert.deepEqual(siteAgentie("https://www.vanzarialba.ro/teren-1"), { nume: "www.vanzarialba.ro", url: "https://www.vanzarialba.ro" });
  assert.equal(siteAgentie("javascript:alert(1)"), null);
  assert.equal(siteAgentie(null), null);
});
