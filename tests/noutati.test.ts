import { test } from "node:test";
import assert from "node:assert/strict";
import { esteAdresaDeTest, paragrafe, semnaturaNoutati, semnaturaNoutatiBuna } from "../src/lib/noutati";

test("paragrafele se despart la rândul gol, iar rândurile simple se unesc", () => {
  assert.deepEqual(paragrafe("Bună ziua!\n\nRândul unu\nși doi.\n\n\nUltimul."), ["Bună ziua!", "Rândul unu și doi.", "Ultimul."]);
});

test("adresele de test nu primesc noutăți", () => {
  assert.equal(esteAdresaDeTest("verificare.andrei@example.com"), true);
  assert.equal(esteAdresaDeTest("contact@grandimobexpert.ro"), false);
});

test("semnătura de dezabonare e legată de cont", () => {
  process.env.ALERTE_CHEIE = "cheie-de-test";
  const s = semnaturaNoutati("cont1")!;
  assert.equal(semnaturaNoutatiBuna("cont1", s), true);
  assert.equal(semnaturaNoutatiBuna("cont2", s), false);
  assert.equal(semnaturaNoutatiBuna("cont1", "x".repeat(s.length)), false);
});
