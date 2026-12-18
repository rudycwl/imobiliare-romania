import test from "node:test";
import assert from "node:assert/strict";
import { agentDinRand, telefonRo } from "../src/lib/agent";
import { agentImmoflux, anuntDinPaginaCrm } from "../src/lib/import-site-crm";
import { randDinJson } from "../src/lib/api-format";

test("telefonul agentului, adus la forma 07…", () => {
  assert.equal(telefonRo("+40756334436"), "0756334436");
  assert.equal(telefonRo("0756-33.44.36"), "0756334436");
  assert.equal(telefonRo("0040 258 811 222"), "0258811222");
  assert.equal(telefonRo("12345"), null);
});

test("agentul din caseta ImmoFlux; telefonul agenției din antet nu se ia", () => {
  const antet = `<a href="tel:+40756000000" class="phone-number">x</a>`;
  const caseta = `<div class="agent-show-short-side-title">ION - POP</div> <div class="agent-show-short-side-role">Broker</div> <a href="tel:+40756111222" title="Telefon ION - POP" class="agent-show-short-side-phone" >`;
  assert.deepEqual(agentImmoflux(antet + caseta), { agent: "ION - POP", telefonAgent: "+40756111222" });
  assert.deepEqual(agentImmoflux(antet), { agent: "", telefonAgent: "" });
});

test("fără nume nu se păstrează telefonul", () => {
  assert.deepEqual(agentDinRand({ telefonAgent: "0756111222" }), { agentNume: null, agentTelefon: null });
  assert.deepEqual(agentDinRand(randDinJson({ agent: " Ion  Pop ", telefonAgent: "0756111222" })), { agentNume: "Ion Pop", agentTelefon: "0756111222" });
});

test("ImmoFlux: tranzacția din link, descrierea din pagină când JSON-LD-ul e stricat", () => {
  const html = `<script type="application/ld+json">{ "@type": "Offer", "itemOffered": { "name": "x", }</script><body><h1>Casa ideala pentru locuit sau inchiriat</h1>
<span class="property-show-price"> 229.000€</span><li>ID: <b>P7586</b></li>
<div class="property-show-description"><div class="text-content truncated">Prima linie.<br />A doua.</div></div></body>`;
  const r = anuntDinPaginaCrm(html, "https://www.exemplu.ro/casa-vila-4-camere-de-vanzare-central-alba-iulia-562");
  assert.ok("rand" in r);
  if (!("rand" in r)) return;
  assert.equal(r.rand.tranzactie, "vanzare");
  assert.match(r.rand.descriere, /Prima linie\.\s+A doua\./);
});
