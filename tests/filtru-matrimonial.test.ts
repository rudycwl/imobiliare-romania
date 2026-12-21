import { test } from "node:test";
import assert from "node:assert/strict";
import { verificaText } from "@/lib/moderare";

// 21.12.2026 (Rudy): „matrimonial” nu mai e în filtru – apare în anunțuri normale (pat, dormitor matrimonial).
test("„matrimonial” nu mai declanșează filtrul", () => {
  assert.equal(verificaText("Ap 3 camere", "2 dormitoare cu paturi matrimoniale, living open-space"), null);
  assert.equal(verificaText("Vilă", "Dormitor matrimonial cu baie proprie"), null);
  assert.equal(verificaText("Penthouse", "Dormitor matrimonial generos cu baie proprie"), null);
});

test("restul filtrului rămâne", () => {
  assert.match(verificaText("Apartament", "masaj erotic") ?? "", /nepotrivit/);
  assert.match(verificaText("Apartament", "plata in avans prin western union") ?? "", /înșelătorie/);
  assert.match(verificaText("Apartament", "detalii pe www.altsite.ro") ?? "", /linkuri/);
});
