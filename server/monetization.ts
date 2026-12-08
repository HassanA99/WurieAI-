export function isAdFreeEntitlementActive(entitlement: {
  legacyAdFree?: boolean | null;
}): boolean {
  return entitlement.legacyAdFree === true;
}
