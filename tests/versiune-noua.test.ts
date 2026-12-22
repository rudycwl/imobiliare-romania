import assert from "node:assert/strict";
import { eEroareVersiuneVeche, poateReincarca } from "../src/lib/versiune-noua";

assert.ok(eEroareVersiuneVeche({ message: "Cannot read properties of undefined (reading 'call')" }));
assert.ok(eEroareVersiuneVeche({ name: "ChunkLoadError", message: "Loading chunk 123 failed." }));
assert.ok(eEroareVersiuneVeche({ message: "Failed to fetch dynamically imported module: /x.js" }));
assert.ok(!eEroareVersiuneVeche({ message: "Cannot read properties of undefined (reading 'pret')" }));
assert.ok(!eEroareVersiuneVeche(null));
assert.ok(poateReincarca(null, 1000));
assert.ok(!poateReincarca("100000", 130000));
assert.ok(poateReincarca("100000", 200000));
console.log("versiune-noua: ok");
