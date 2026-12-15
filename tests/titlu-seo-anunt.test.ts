import { test } from "node:test";
import assert from "node:assert/strict";
import { titluSeoAnunt } from "../src/lib/anunt-format";

test("apartament cu zonă și oraș, prescurtat ca să încapă în 49", () => {
    assert.equal(titluSeoAnunt({ tip: "apartament", tranzactie: "vanzare", camere: 2 }, "Apartament", "Mărăști", "Cluj-Napoca"), "Ap. 2 camere de vânzare, Mărăști, Cluj-Napoca");
});
test("garsonieră de închiriat", () => {
    assert.equal(titluSeoAnunt({ tip: "apartament", tranzactie: "inchiriere", camere: 1 }, "Apartament", "Mănăștur", "Cluj-Napoca"), "Garsonieră de închiriat, Mănăștur, Cluj-Napoca");
});
test("renunță la zonă când e prea lung", () => {
    const t = titluSeoAnunt({ tip: "apartament", tranzactie: "inchiriere", camere: 3 }, "Apartament", "Zorilor – Observatorului", "Cluj-Napoca");
    assert.ok([...t].length <= 49);
    assert.equal(t, "Apartament 3 camere de închiriat, Cluj-Napoca");
});
test("casă, fără zonă identică cu orașul", () => {
    assert.equal(titluSeoAnunt({ tip: "casa", tranzactie: "vanzare" }, "Casă / vilă", "Iași", "Iași"), "Casă de vânzare, Iași");
});
test("spațiu comercial", () => {
    assert.equal(titluSeoAnunt({ tip: "spatiu-comercial", tranzactie: "inchiriere" }, "Spațiu comercial", "Centru", "Iași"), "Spațiu comercial de închiriat, Centru, Iași");
});
