import { test } from "node:test";
import assert from "node:assert/strict";
import { citesteDestinatari, mesajCampanie } from "@/lib/campanie-agentii";

test("citesteDestinatari: antet, dubluri, adrese greșite", () => {
  const { destinatari, respinse } = citesteDestinatari("EMAIL;NUME;ORAS;JUDET\noffice@a.ro;A Imob;Iași;Iași\nOFFICE@a.ro;A;Iași;Iași\nnu-e-email;B;Cluj;Cluj\n\ncontact@b.ro;B Imob;;Cluj");
  assert.deepEqual(destinatari.map((d) => d.email), ["office@a.ro", "contact@b.ro"]);
  assert.equal(respinse.length, 1);
});

test("mesajele nu conțin prețuri sau oferta Fondatoare (DECIZII-RUDY 07.12.2026)", () => {
  for (const tip of ["agentie", "dezvoltator"] as const) {
    const m = mesajCampanie(tip, { email: "x@y.ro", nume: "X", oras: "Cluj-Napoca" });
    const tot = m.subiect + " " + m.paragrafe.join(" ");
    for (const interzis of ["lei", "€", "gratuit", "50%", "Fondatoare", "reducere", "fără intermediari", "comision", "vostru", "voastră"]) assert.ok(!tot.includes(interzis), `${tip}: ${interzis}`);
    assert.ok(tot.includes("Cluj-Napoca"));
  }
});
