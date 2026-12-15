import { test } from "node:test";
import assert from "node:assert/strict";
import { textConfirmare } from "../src/lib/email-agentie-confirmata";

test("emailul de confirmare: oferta fondatoare și site-ul agenției", () => {
  const t = textConfirmare({ nume: "Casa Palia Imobiliare", site: "https://casapalia.ro/" }, true).join("\n");
  assert.match(t, /Contul Casa Palia Imobiliare pe CheiaMea a fost confirmat/);
  assert.match(t, /6 luni gratuit/);
  assert.match(t, /de pe casapalia\.ro,/);
});

test("emailul de confirmare fără ofertă și fără site", () => {
  const t = textConfirmare({ nume: "Agenția X", site: null }, false).join("\n");
  assert.doesNotMatch(t, /6 luni gratuit/);
  assert.match(t, /dintr-un fișier Excel sau prin API/);
});
