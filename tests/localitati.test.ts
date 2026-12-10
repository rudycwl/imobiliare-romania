import { test } from "node:test";
import assert from "node:assert/strict";
import { JUDETE, JUDETE_ALESE } from "@/modules/judete";
import { judetPentruOras } from "@/lib/import-site-softimobiliar";
import { satDinCoada, uatPentruSat } from "@/lib/sate";

test("toate cele 3.181 de municipii, orașe și comune; cele alese de mână rămân primele, cu aceleași sluguri", () => {
  const fara = JUDETE.filter((j) => j.slug !== "bucuresti").reduce((n, j) => n + j.orase.length, 0);
  assert.equal(fara, 3180);
  for (const [i, j] of JUDETE.entries()) {
    const alese = JUDETE_ALESE[i].orase.map((o) => o.slug);
    assert.deepEqual(j.orase.slice(0, alese.length).map((o) => o.slug), alese, j.slug);
    assert.equal(new Set(j.orase.map((o) => o.slug)).size, j.orase.length, `sluguri unice în ${j.slug}`);
  }
  assert.ok(JUDETE.find((j) => j.slug === "cluj")!.orase.some((o) => o.slug === "marisel" && o.tip === "comuna"));
});

test("satele țin de comuna lor; numele ambigue nu se ghicesc", () => {
  assert.deepEqual(uatPentruSat("Cluj", "Dezmir"), { oras: "apahida", numeOras: "Apahida", sat: "Dezmir" });
  assert.deepEqual(uatPentruSat("cluj", "Sannicoara"), { oras: "apahida", numeOras: "Apahida", sat: "Sânnicoară" });
  assert.equal(uatPentruSat("Cluj", "Rașca"), null);
  assert.equal(satDinCoada("Cluj", "central dezmir")?.oras, "apahida");
});

test("același nume în mai multe județe: județul știut, apoi orașul ales de mână", () => {
  assert.equal(judetPentruOras("Florești"), "Cluj");
  assert.equal(judetPentruOras("Florești", "Prahova"), "Prahova");
  assert.equal(judetPentruOras("Iași"), "Iași");
});

