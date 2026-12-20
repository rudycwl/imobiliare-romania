import assert from "node:assert/strict";
import { test } from "node:test";
import { abonamentActiv, limitaPentru } from "../src/lib/abonamente";
import { faraSiteulPropriu, verificaText } from "../src/lib/moderare";

const trece = (t: string, site: string | null) => verificaText("Titlu", faraSiteulPropriu(t, site)) === null;

test("site-ul propriu al agenției nu oprește anunțul; orice alt link, da", () => {
  const s = "https://www.vanzarialba.ro/";
  assert.ok(trece("oferte noi pe: 🌐 www.vanzarialba.ro  🏠", s));
  assert.ok(trece("vezi https://www.vanzarialba.ro/teren-1.", "www.vanzarialba.ro"));
  assert.ok(!trece("oferte noi pe www.vanzarialba.ro", null));
  assert.ok(!trece("www.altsite.ro", s));
  assert.ok(!trece("www.vanzarialba.ro și www.altsite.ro", s));
  assert.ok(!trece("https://www.vanzarialba.ro.rau.com/x", s));
  assert.ok(!trece("https://vanzarialba.ro@rau.com/x", s));
  assert.ok(!trece("https://nuvanzarialba.ro", s));
  assert.ok(!trece("www.orice.ro", "ro"));
});

test("abonamentul plătit în perioada gratuită nu micșorează limita înainte să înceapă", () => {
  const acum = new Date("2026-12-20T12:00:00Z");
  const u = { tip: "agentie", gratuitPanaLa: new Date("2027-06-20"), abonament: "pro", abonamentPanaLa: new Date("2027-07-20") };
  assert.equal(abonamentActiv(u, acum)?.cod, "nelimitat");
  assert.equal(limitaPentru({ ...u, gratuitPanaLa: null }), 100);
  assert.equal(abonamentActiv(u, new Date("2027-07-01"))?.cod, "pro");
  assert.equal(abonamentActiv(u, new Date("2027-08-01")), null);
});
