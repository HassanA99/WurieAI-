# Database changes

The application does not run schema migrations at startup. Before deploying a
release that changes `src/db/schema.ts`, apply the corresponding SQL migration
to the production database using the approved database administration process.

For the monetization entitlement change, apply
`0000_wuuri_monetization_entitlements.sql` once before deploying the application.
Back up the database first and verify the resulting columns and grandfathered
accounts before routing production traffic to the new release.
