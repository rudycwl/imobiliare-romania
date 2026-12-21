import assert from "node:assert/strict";
import { test } from "node:test";
import { chiriePlauzibila, mediana, tabelPeTip } from "../src/lib/statistici-tip";

test("mediana nu e trasă în sus de un preț uriaș", () => {
  assert.equal(mediana([500, 600, 700, 129000]), 650);
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([]), null);
});

test("chirie imposibilă la locuință (vânzare trecută greșit), plauzibilă la hală", () => {
  assert.equal(chiriePlauzibila("apartament", 129000), false);
  assert.equal(chiriePlauzibila("apartament", 1800), true);
  assert.equal(chiriePlauzibila("hala", 40000), true);
});

test("tabelul pe tipuri: chirii separate pe tip, fără chiriile imposibile, „–” sub 3 anunțuri", () => {
  const r = (tip: string, tranzactie: string, pret: number, suprafata: number | null = 50) => ({ tip, tranzactie, pret, suprafata });
  const t = tabelPeTip([
    r("apartament", "inchiriere", 500), r("apartament", "inchiriere", 600), r("apartament", "inchiriere", 700), r("apartament", "inchiriere", 129000),
    r("depozit", "inchiriere", 9000, 2000), r("depozit", "inchiriere", 12000, 3000),
    r("apartament", "vanzare", 100000, 50), r("apartament", "vanzare", 150000, 60), r("apartament", "vanzare", 90000, 45),
  ]);
  const ap = t.find((l) => l.tip === "apartament")!;
  assert.equal(ap.inchiriere, 3);
  assert.equal(ap.chirie, 600);
  assert.equal(ap.pretMp, 2000);
  const dep = t.find((l) => l.tip === "depozit")!;
  assert.equal(dep.chirie, null);
  assert.equal(t.some((l) => l.tip === "teren"), false);
});
