import { test } from "node:test";
import assert from "node:assert/strict";
import { actualizareRecenta, comparatie, mediana, textAcum } from "@/lib/pret-zona-calc";

const ACUM = new Date("2026-12-08T12:00:00Z");
const inUrma = (min: number) => new Date(ACUM.getTime() - min * 60_000);

test("textAcum", () => {
  assert.equal(textAcum(inUrma(5), ACUM), "acum câteva minute");
  assert.equal(textAcum(inUrma(61), ACUM), "acum o oră");
  assert.equal(textAcum(inUrma(5 * 60), ACUM), "acum 5 ore");
  assert.equal(textAcum(inUrma(21 * 60), ACUM), "acum 21 de ore");
  assert.equal(textAcum(inUrma(30 * 60), ACUM), "ieri");
  assert.equal(textAcum(inUrma(3 * 24 * 60), ACUM), "acum 3 zile");
});

test("actualizareRecenta: doar sursă activă, verificată cu succes, în ultimele 48 de ore", () => {
  const baza = { sursaLink: "https://agentie.test/a-1.html", sursaActiva: true, sursaStare: "ok", sursaVerificatLa: inUrma(120) };
  assert.ok(actualizareRecenta(baza, ACUM));
  assert.equal(actualizareRecenta({ ...baza, sursaLink: null }, ACUM), null);
  assert.equal(actualizareRecenta({ ...baza, sursaActiva: false }, ACUM), null);
  assert.equal(actualizareRecenta({ ...baza, sursaStare: "eroare" }, ACUM), null);
  assert.equal(actualizareRecenta({ ...baza, sursaVerificatLa: inUrma(49 * 60) }, ACUM), null);
});

test("mediana cere cel puțin 3 anunțuri", () => {
  assert.equal(mediana([1000, 2000]), null);
  assert.equal(mediana([1000, 3000, 2000]), 2000);
  assert.equal(mediana([1000, 2000, 3000, 4000]), 2500);
});

test("comparatie", () => {
  assert.deepEqual(comparatie(1800, 2000), { procent: -10, text: "cu 10% sub media" });
  assert.deepEqual(comparatie(2300, 2000), { procent: 15, text: "cu 15% peste media" });
  assert.equal(comparatie(2040, 2000).text, "la nivelul mediei");
});
