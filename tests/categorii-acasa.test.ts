import assert from "node:assert/strict";
import { CATEGORII, linkCategorie, numarCategorie, textNumar } from "../src/lib/categorii-acasa";
import { TIPURI } from "../src/lib/etichete";

for (const c of CATEGORII) assert.ok(c.tip in TIPURI, `tip necunoscut: ${c.tip}`);
assert.equal(linkCategorie("inchiriere", "spatiu-comercial"), "/cautare?tranzactie=inchiriere&tip=spatiu-comercial");
const numar = { vanzare: { apartament: 12 }, inchiriere: { apartament: 3 } };
assert.equal(numarCategorie(numar, "vanzare", CATEGORII[0]), 12);
assert.equal(numarCategorie(numar, "inchiriere", CATEGORII[0]), 3);
assert.equal(numarCategorie(numar, "inchiriere", CATEGORII[2]), 0);
assert.equal(textNumar(1), "1 anunț");
assert.equal(textNumar(5), "5 anunțuri");
assert.equal(textNumar(20), "20 de anunțuri");
assert.equal(textNumar(112), "112 anunțuri");
console.log("categorii-acasa: ok");
