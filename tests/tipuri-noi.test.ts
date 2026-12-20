import assert from "node:assert/strict";
import { test } from "node:test";
import { CAMPURI_TIP, DOTARI_TIP } from "../src/lib/caracteristici-liste";
import { TIPURI } from "../src/lib/etichete";
import { potrivire, TIP } from "../src/lib/feed-xml";
import { tipDinTitlu } from "../src/lib/import-masa";

test("hală, casă de vacanță, clădire birouri: recunoscute din titlu și din tipul agenției", () => {
  assert.equal(tipDinTitlu("depozit", "HALĂ DE ÎNCHIRIAT I 170 MP"), "hala");
  assert.equal(tipDinTitlu("spatiu-comercial", "Hale industriale 600 mp"), "hala");
  assert.equal(tipDinTitlu("teren", "Hala si teren"), "teren");
  assert.equal(tipDinTitlu("depozit", "150MP pentru afacerea ta"), "depozit");
  assert.equal(tipDinTitlu("spatiu-comercial", "Spatiu comercial langa hala"), "spatiu-comercial");
  assert.equal(tipDinTitlu("casa", "Cabana in Oarda de Sus"), "casa-vacanta");
  assert.equal(tipDinTitlu("casa", "Casă de vacanță cu piscină"), "casa-vacanta");
  assert.equal(tipDinTitlu("casa", "Casa cu 4 camere"), "casa");
  assert.equal(tipDinTitlu("spatiu-comercial", "Cladire de Birouri I pretabila Pensiune"), "cladire-birouri");
  assert.equal(tipDinTitlu("birouri", "Birou in cladire de birouri"), "birouri");
  const f: [string, string][] = [["Hala", "hala"], ["Cladire birouri", "cladire-birouri"], ["Casa de vacanta", "casa-vacanta"], ["Casa vila", "casa"], ["Teren pentru cabana", "teren"], ["Spatiu birou", "birouri"], ["Depozit", "depozit"]];
  for (const [t, v] of f) assert.equal(potrivire(t, TIP), v, t);
  for (const t of Object.keys(TIPURI)) assert.ok(t in CAMPURI_TIP && t in DOTARI_TIP, t);
});
