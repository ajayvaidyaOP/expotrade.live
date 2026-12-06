# Multi-market and vessel API notes

This document records the multi-market feature behavior in the existing ExpoTrade Live app. It is historical feature documentation; consult the current services and migration scripts for implementation details.

## Existing features

- Admin-managed vessel schedule with origin/destination ports, cut-off, ETD, ETA, transit and status.
- Destination markets and currencies, market-rate entries, FX rates and historical values.
- Export costing with shipment inputs, cost lines, destination currency, VAT, commission, freight, CHA and a detailed estimate.
- Saved calculations and PDF quotations preserve inputs and rate snapshots.

## API compatibility

Frontend requests use the existing `/api/v1` prefix and `frontend/src/lib/api.ts`. The calculator calls `vesselsService.listBookable()` which requests `GET /api/v1/vessels`, with optional origin/destination port IDs. The Spring controller returns upcoming vessel records and applies calculator entitlements. Admin endpoints remain unchanged. No API route or calculation formula is changed by the rebrand/build fixes.

## Data cautions

FX starter values and admin-managed market information must be reviewed before commercial use. A missing conversion rate is flagged rather than interpreted as rupees. Apply only sequential Flyway migrations to the isolated `expotrade_live` MySQL 8 schema. Never target the unrelated `expotrade` database or import the bundled backup without authorization.

## Verification

Frontend build/tests can be run from `frontend/`. Backend tests require JDK 21 and MySQL migration validation requires MySQL 8. Record actual outcomes before production release.
