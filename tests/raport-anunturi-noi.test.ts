import { test } from "node:test";
import assert from "node:assert/strict";
import { raportAnunturiNoi, ziRo, ziInainte } from "@/lib/raport-anunturi-noi";

test("ziRo folosește ora României (după 22:00 UTC iarna e deja ziua următoare)", () => {
  assert.equal(ziRo(new Date("2026-12-13T21:59:00Z")), "2026-12-13");
  assert.equal(ziRo(new Date("2026-12-13T22:01:00Z")), "2026-12-14");
});

test("ziInainte trece corect peste începutul lunii", () => {
  assert.equal(ziInainte("2026-12-01", 1), "2026-11-30");
  assert.equal(ziInainte("2026-12-14", 29), "2026-11-15");
});

test("raportAnunturiNoi împarte în azi, ieri, 7 și 30 de zile, pe tip de cont și import", () => {
  const acum = new Date("2026-12-14T08:00:00Z");
  const r = raportAnunturiNoi([
    { zi: "2026-12-14", tip: "persoana-fizica", importat: false, n: 1, active: 1 },
    { zi: "2026-12-13", tip: "agentie", importat: true, n: 5, active: 4 },
    { zi: "2026-12-13", tip: "persoana-fizica", importat: false, n: 2, active: 1 },
    { zi: "2026-12-08", tip: "agentie", importat: true, n: 10, active: 10 }, // a 7-a zi, inclusă
    { zi: "2026-12-07", tip: "agentie", importat: false, n: 3, active: 3 },  // doar în 30 de zile
    { zi: "2026-11-15", tip: "agentie", importat: true, n: 4, active: 0 },   // prima din cele 30
    { zi: "2026-11-14", tip: "agentie", importat: true, n: 99, active: 99 }, // în afara celor 30
  ], acum);
  assert.deepEqual(r.azi, { total: 1, active: 1, importate: 0, peTip: { "persoana-fizica": 1 } });
  assert.deepEqual(r.ieri, { total: 7, active: 5, importate: 5, peTip: { agentie: 5, "persoana-fizica": 2 } });
  assert.equal(r.z7.total, 18);
  assert.equal(r.z30.total, 25);
  assert.equal(r.z30.importate, 19);
  assert.equal(r.zile.length, 30);
  assert.equal(r.zile[0].zi, "2026-11-15");
  assert.equal(r.zile[29].zi, "2026-12-14");
  assert.equal(r.zile.find((z) => z.zi === "2026-12-10")?.total, 0);
});
