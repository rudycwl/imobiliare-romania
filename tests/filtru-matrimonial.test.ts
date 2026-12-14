import { test } from "node:test";
import assert from "node:assert/strict";
import { verificaText } from "../src/lib/moderare";

test("paturile matrimoniale nu declanșează filtrul", () => {
  assert.equal(verificaText("Ap 3 camere", "2 dormitoare cu paturi matrimoniale, living open-space"), null);
  assert.equal(verificaText("Garsonieră", "pat matrimonial nou"), null);
});

test("anunțurile matrimoniale sunt încă oprite", () => {
  assert.match(verificaText("Anunturi matrimoniale", "caut partenera") ?? "", /nepotrivit/);
});
