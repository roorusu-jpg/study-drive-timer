# MOTION National Road Route Rebuild

## Goal
Replace only the driving/route engine while preserving the existing MOTION features and player data.

## Features to preserve
- Manual study-time reports
- Study analytics and charts
- Car catalog/equipped car, aura, nameplate
- Exchange shop and collection
- Rankings
- How-to guide
- Community audio
- Car speed setting

## New driving rules
- One fixed nationwide route, shared by all players.
- Start at Tokyo Station.
- Visit every municipality in Japan in a deterministic order.
- Return to Tokyo Station and repeat.
- Use routable road geometry for every land leg; never animate along a straight chord as a road.
- Use an explicitly identified ferry/sea leg only for disconnected islands; label it separately.
- Award 1 point per 1 km actually travelled on the route. Persist fractional distance so sub-kilometre progress carries forward.
- Vehicle speed controls travel speed, not distance earned per elapsed study minute.

## Architecture principles
1. Keep the current production `main` branch untouched during the rebuild.
2. Build the replacement in a separate route module and integrate behind a feature flag only after validation.
3. Preserve existing localStorage keys, Neon tables, user/session IDs, and existing records. No reset, destructive migration, or overwrite of player data.
4. Use a canonical municipality dataset with stable IDs and a versioned route manifest.
5. Precompute/validate route legs in batches. Do not make ~1,700 sequential live public routing requests in a browser session.
6. Each road leg must contain a decoded road polyline and distance; reject missing/invalid geometry.
7. Keep route progress as (route version, leg index, distance along leg), allowing safe resume and future route-version migration.
8. Award points idempotently from newly completed route distance; avoid duplicate rewards after reload/retry.

## Validation gates
- Municipality manifest has no duplicate or missing municipality IDs.
- Each land leg has valid road geometry and plausible distance.
- Island/ferry legs are explicitly classified, not inferred solely from a long straight-line distance.
- Simulated vehicle position stays on the decoded polyline.
- Fractional kilometre remainder survives pause/reload.
- Existing feature/data smoke tests pass before enabling the new engine.
- Production deployment only after user-visible test confirmation.

## Current implementation notes
The current frontend is a large React component in `src/App.jsx`; API routing is in `server/server.js`. The current Valhalla proxy globally rate-limits requests to at least 1.1 seconds and caches results. This makes live sequential routing of the full nationwide itinerary unsuitable; a precomputed, validated route manifest or a dedicated routing data pipeline is required.

## Verified source research (2026-12-11)
- Municipality boundaries: MLIT National Land Numerical Information, 2026 administrative-area dataset. The official page states the reference date is 2026-01-01 and the nationwide download is about 765.94 MB. A processed GeoJSON mirror exists with 1,905 records, based on MLIT data; validate municipality identity/count against official codes before use.
- Road graph source: Geofabrik Japan OpenStreetMap PBF. The current Japan extract is about 2.4 GB. This is raw road/map data, not a ready-to-query routing service.
- Routing deployment implication: the existing public Valhalla proxy throttles upstream requests globally to one per 1.1 seconds. Sequentially generating every municipality leg through this endpoint would take too long and would overload a public demo. A dedicated, appropriately sized routing backend or a validated precomputed manifest is needed.
- Candidate routing tiles research: Queria publishes Japan routing PMTiles (~2.1 GB), but its published description focuses on isochrone/reachability calculations. Do not assume it supplies turn-by-turn route geometry until its spec/API is verified.
- Attribution: preserve OpenStreetMap contributors attribution and comply with ODbL; preserve the MLIT source attribution and its dataset terms.
