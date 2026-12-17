import { test } from "node:test";
import assert from "node:assert/strict";
import { ziRomania } from "@/lib/zi-romania";

test("ziRomania: ora României, nu UTC", () => {
  // 22:30 UTC pe 31.12 = 00:30 pe 01.01 la București (iarna, UTC+2)
  assert.equal(ziRomania(new Date("2026-12-31T22:30:00Z")).toISOString(), "2027-01-01T00:00:00.000Z");
  assert.equal(ziRomania(new Date("2026-12-17T10:00:00Z")).toISOString(), "2026-12-17T00:00:00.000Z");
  // vara, UTC+3: 21:30 UTC pe 30.06 = 00:30 pe 01.07
  assert.equal(ziRomania(new Date("2026-06-30T21:30:00Z")).toISOString(), "2026-07-01T00:00:00.000Z");
});
