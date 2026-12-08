ALTER TABLE "users"
  ADD COLUMN "legacy_ad_free" boolean DEFAULT false NOT NULL;

UPDATE "users"
SET "legacy_ad_free" = true
WHERE EXISTS (
  SELECT 1
  FROM "payment_orders"
  WHERE "payment_orders"."user_uid" = "users"."uid"
    AND "payment_orders"."status" = 'paid'
);

UPDATE "monetization_config"
SET
  "adsense_enabled" = false,
  "adsense_client_id" = '',
  "adsense_slot_id" = '';

UPDATE "sponsor_campaigns"
SET "active" = false
WHERE "id" IN ('spn-wurie-partner-01', 'spn-token-factory-02');
