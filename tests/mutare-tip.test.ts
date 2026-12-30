import { test } from "node:test";
import assert from "node:assert/strict";
import { tipDupaMutare } from "../src/lib/mutare-tip";

test("contul de firmă se mută la dezvoltatori și înapoi", () => {
  assert.equal(tipDupaMutare("firma"), "dezvoltator");
  assert.equal(tipDupaMutare("dezvoltator"), "firma");
});

test("agențiile și persoanele fizice nu se mută din buton", () => {
  for (const t of ["agentie", "persoana-fizica", "", "admin"]) assert.equal(tipDupaMutare(t), null);
});
