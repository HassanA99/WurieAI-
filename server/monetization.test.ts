import assert from "node:assert/strict";
import test from "node:test";
import { isAdFreeEntitlementActive } from "./monetization.ts";

test("grandfathered purchasers retain ad-free access", () => {
  assert.equal(isAdFreeEntitlementActive({ legacyAdFree: true }), true);
});

test("users without a grandfathered entitlement receive sponsors", () => {
  assert.equal(isAdFreeEntitlementActive({}), false);
});
