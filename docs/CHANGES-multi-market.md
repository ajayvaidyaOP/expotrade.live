# Multi-market, vessel schedule & admin-managed FX — change log

## What was added

### Admin panel
| Screen | Route | What the admin manages |
|---|---|---|
| Vessel Schedule | `/admin/vessels` | Vessel, shipping line, voyage, loading/discharge port, cargo cut-off, ETD, ETA / transit days, status (Scheduled, Boarding, Sailed, Arrived, Cancelled), hide/show |
| Markets & FX | `/admin/markets` | Destination countries, currency, default import VAT %, default commission %, add cities; **daily exchange-rate publishing** (history kept) |
| Market Rates | `/admin/rates` | Now country-driven: pick the country, currency fills automatically |
| Ports & Routes | `/admin/ports` | CHA is a port charge with category **Customs clearance (CHA)**, direction Origin or Destination |

### Exporter side
* **Live Market Rates**: every destination country, country filter chips, each price in its own currency.
* **Calculator** (3 steps):
  1. Shipment: product, boxes, **rate per box**.
  2. Market & vessel: selling country (sets currency + admin FX + VAT/commission defaults), loading/discharge port, **vessel picker with ETD/ETA/cut-off**, selling price.
  3. Charges: **CHA India** and **CHA destination** (admin rate or own rate), **VAT** and **commission** toggles, then the detailed cost list.
  Result: **Landed cost in the destination country** (total, per box, per kg), profit and margin.
* Saved sheets and PDF quotations carry the destination currency, vessel name/voyage/ETD/ETA, VAT and commission.

### Backend
* `V7__vessels_markets_fx.sql` (additive): `vessels` table, country tax/market columns, seeded FX starters, snapshot columns on `calculations`.
* New API: `GET /api/v1/vessels`, `GET|POST|PUT /api/v1/vessels/admin|…`, `GET|POST /api/v1/fx`, `GET /api/v1/fx/history`, `POST|PUT /api/v1/ports/countries`, `POST /api/v1/ports/cities`.
* `MarketRateService`: no longer Dubai-only; rejects Indian domestic prices and a currency that does not match the configured country.
* `CalculationService`: destination currency, vessel snapshot, rejects cost lines in the wrong currency.

## Calculation rules worth knowing
* **CIF value** = goods + origin charges + freight + insurance. Import **VAT is charged on CIF**; destination charges and commission are not part of it.
* Commission can be on sale value (default), goods value or CIF.
* Lines in a foreign currency (e.g. USD freight) convert with the admin's rate. With **no rate, the line counts as 0 and is flagged** (previously a USD amount was silently treated as rupees).
* Field names ending in `Aed` now mean "destination currency"; they are kept to avoid breaking the saved-sheet API.

## Before going live
1. Replace the **seeded FX rates** (marked "Seed") from Admin → Markets & FX.
2. Verify the **seeded VAT/commission defaults** per country and product (HS code).
3. Enter real **CHA charges** per port (category Customs clearance (CHA)) and the **vessel schedule**.
4. Run `./gradlew test` and `npm test` — these could not be run in the authoring environment (no network).

## How the frontend and backend are connected
* Frontend calls `/api/v1/*` (`frontend/src/lib/api.ts`). In development Vite proxies `/api` to `http://localhost:8080`; in Docker nginx proxies `/api` to `backend:8080`. CORS origins come from `CORS_ALLOWED_ORIGINS`.
* Flyway runs `V7__vessels_markets_fx.sql` automatically the first time the new backend starts.
* Plan rules are enforced **on the server**: live rates need `dubaiRatesAccess`; the calculator, vessel schedule (`GET /vessels`) and FX rates (`GET /fx`) need `calculatorAccess`; all writes are ADMIN only. Admins always have access.
* A script check matched all 51 frontend API calls to a backend route with no gaps.

Run both together: start PostgreSQL, then `cd backend && ./gradlew bootRun`, then `cd frontend && npm install && npm run dev` and open http://localhost:5173 (see README, Part 1).
