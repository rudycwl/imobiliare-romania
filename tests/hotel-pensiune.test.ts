import assert from "node:assert/strict";
import { test } from "node:test";
import { titluSeoAnunt } from "../src/lib/anunt-format";
import { TIPURI } from "../src/lib/etichete";
import { potrivire, TIP } from "../src/lib/feed-xml";

test("hotelurile și pensiunile au tipul lor; celelalte tipuri rămân neschimbate", () => {
  for (const t of ["hotel-pensiune-15-camere", "Pensiune Turistica 3* de vanzare in Alba Iulia", "HOTEL S+P+2E+M", "Motel"]) assert.equal(potrivire(t, TIP), "hotel-pensiune", t);
  assert.equal(potrivire("Apartament lângă Hotel Astoria", TIP), "apartament");
  assert.equal(potrivire("Casă pretabilă pensiune", TIP), "casa");
  assert.equal(potrivire("Teren pentru pensiune", TIP), "teren");
  assert.equal(titluSeoAnunt({ tip: "hotel-pensiune", tranzactie: "vanzare", camere: 9 }, TIPURI["hotel-pensiune"], "Micești", "Alba Iulia"), "Hotel / pensiune de vânzare, Micești, Alba Iulia");
});
