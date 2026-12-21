import assert from "node:assert/strict";
import { test } from "node:test";
import { alegeAnunt, alegeCarusel, textPostare } from "../src/lib/postare-text";

const a = { id: 1612, titlu: "Apartament 2 camere, renovat", tranzactie: "inchiriere", tip: "apartament", pret: 450, suprafata: 52, camere: 2, oras: "cluj-napoca", zona: "Mărăști", numeOras: "Cluj-Napoca", proprietarId: "p1" };

test("text Facebook: link clicabil cu UTM, chirie pe lună, fără telefon", () => {
  const t = textPostare(a, "facebook", "https://cheiamea.ro");
  assert.match(t, /Apartament de închiriat în Mărăști, Cluj-Napoca/);
  assert.match(t, /450 € \/ lună/);
  assert.match(t, /https:\/\/cheiamea\.ro\/anunt\/1612\?utm_source=facebook/);
  assert.match(t, /#clujnapoca/);
  assert.doesNotMatch(t, /07\d{8}/);
});

test("text Instagram: fără link (nu e clicabil), cu numărul anunțului", () => {
  const t = textPostare({ ...a, tranzactie: "vanzare", pret: 125000 }, "instagram", "https://cheiamea.ro");
  assert.match(t, /de vânzare/);
  assert.match(t, /125\.000 €\n/);
  assert.match(t, /Anunțul #1612 pe cheiamea\.ro \(link în bio\)/);
  assert.doesNotMatch(t, /https?:\/\//);
});

test("alegerea: sare peste proprietarii postați recent, altfel ia cel mai nou", () => {
  const c = [{ id: 3, proprietarId: "x" }, { id: 2, proprietarId: "y" }];
  assert.equal(alegeAnunt(c, ["x"])?.id, 2);
  assert.equal(alegeAnunt(c, ["x", "y"])?.id, 3);
  assert.equal(alegeAnunt([], []), null);
});

test("caruselul: cel mult 10, câte unul de la fiecare proprietar pe rând", () => {
  const c = [...Array(8)].map((_, i) => ({ id: i, proprietarId: "agentie" })).concat([{ id: 100, proprietarId: "pf1" }, { id: 101, proprietarId: "pf2" }]);
  const r = alegeCarusel(c, 4);
  assert.deepEqual(r.map((x) => x.id), [0, 100, 101, 1]);
  assert.equal(alegeCarusel(c).length, 10);
});
