import assert from "node:assert/strict";
import { test } from "node:test";
import { idPagina } from "../src/lib/postare-automata";

test("ID-ul paginii: implicit cel bun, cel vechi greșit e înlocuit, altul din configurare rămâne", () => {
  const vechi = process.env.META_PAGINA_ID;
  delete process.env.META_PAGINA_ID;
  assert.equal(idPagina(), "1412711321906055");
  process.env.META_PAGINA_ID = "122112321081532828";
  assert.equal(idPagina(), "1412711321906055");
  process.env.META_PAGINA_ID = "999";
  assert.equal(idPagina(), "999");
  if (vechi === undefined) delete process.env.META_PAGINA_ID;
  else process.env.META_PAGINA_ID = vechi;
});
