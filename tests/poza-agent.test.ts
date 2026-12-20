import assert from "node:assert/strict";
import { test } from "node:test";
import { citesteToken, tokenAgent } from "../src/lib/poza-agent";
import { caleLocala } from "../src/lib/stocare";

test("linkul agentului: doar pentru el, 30 de zile, nu se poate falsifica", () => {
  const t = tokenAgent("ag1", "DANIEL - DAN", 1000);
  assert.deepEqual(citesteToken(t, 2000), { proprietarId: "ag1", nume: "DANIEL - DAN" });
  assert.equal(citesteToken(t, 1000 + 31 * 24 * 3600_000), null);
  const altul = Buffer.from(JSON.stringify(["ag1", "ALTUL", 9e15])).toString("base64url");
  assert.equal(citesteToken(`${altul}.${t.split(".")[1]}`, 2000), null);
  for (const x of ["", "abc", "a.b", t + "x"]) assert.equal(citesteToken(x, 2000), null);
});

test("pozele agenților au doar chei generate de noi", () => {
  assert.ok(caleLocala("local/agenti/cmabc123/0123456789abcdef.webp"));
  assert.equal(caleLocala("local/agenti/../x/0123456789abcdef.webp"), null);
  assert.equal(caleLocala("local/agenti/a/b/0123456789abcdef.webp"), null);
});
