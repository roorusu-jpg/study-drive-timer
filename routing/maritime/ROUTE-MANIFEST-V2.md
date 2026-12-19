# Nationwide route manifest v2 — terminal-based multimodal plan

Status: implemented playback contract / research-only route data. This document does not activate the national route, approve any ferry crossing, or change production data.

## Why v2 is needed

The current v1 manifest assumes exactly one transport leg between consecutive municipality IDs. That is insufficient for a municipality whose visit point is inland while its ferry terminal is elsewhere in the municipality. A valid island transfer often needs three distinct legs:

1. Road: municipality visit point to the verified departure terminal.
2. Ship: verified departure terminal to verified arrival terminal.
3. Road: arrival terminal to the next municipality visit point.

The route must therefore be an ordered graph of **route nodes** and **legs**, while municipality visits remain a separate ordered list. Port nodes are not municipality visits and must not increase the municipality count.

## Top-level v2 shape

```json
{
  "schemaVersion": 2,
  "routeVersion": "japan-national-draft-YYYY-MM-DD",
  "status": "research_only",
  "startLocation": {
    "id": "TOKYO_STATION",
    "name": "東京駅",
    "lat": 35.6812,
    "lon": 139.7671
  },
  "municipalities": [
    {
      "id": "13101",
      "name": "千代田区",
      "visitNodeId": "visit:13101"
    }
  ],
  "routeNodes": [
    {
      "id": "TOKYO_STATION",
      "nodeType": "start",
      "lat": 35.6812,
      "lon": 139.7671
    },
    {
      "id": "visit:13101",
      "nodeType": "municipality_visit",
      "municipalityId": "13101",
      "lat": 35.6812,
      "lon": 139.7671
    },
    {
      "id": "port:operator-terminal-id",
      "nodeType": "port",
      "name": "verified terminal name",
      "municipalityId": "municipality-code",
      "lat": 0,
      "lon": 0,
      "coordinateEvidence": {
        "sourceUrl": "https://official.example.jp/",
        "accessedOn": "YYYY-MM-DD",
        "license": "license identifier or terms reference"
      }
    }
  ],
  "legs": [
    {
      "id": "leg-000001",
      "fromNodeId": "visit:13101",
      "toNodeId": "port:operator-terminal-id",
      "transport": "road",
      "distanceMeters": 1000,
      "geometryPolyline6": "polyline6-from-real-road-router",
      "source": {
        "provider": "Valhalla",
        "roadDatasetVersion": "Geofabrik Japan YYYY-MM-DD"
      }
    },
    {
      "id": "leg-000002",
      "fromNodeId": "port:operator-terminal-id",
      "toNodeId": "port:destination-terminal-id",
      "transport": "ship",
      "shipRouteId": "operator-route-id",
      "geometryType": "schematic_port_chord",
      "distanceMeters": 10000,
      "geometryPolyline6": "polyline6-of-two-verified-port-coordinates",
      "scheduledDurationSeconds": 3600,
      "evidence": "Official operator timetable and route page checked for the applicable service period.",
      "sourceUrl": "https://official-operator.example.jp/",
      "service": {
        "operator": "operator name",
        "direction": "departure-to-arrival",
        "validFrom": "YYYY-MM-DD",
        "validThrough": "YYYY-MM-DD",
        "timetableLabel": "official timetable period"
      },
      "geometrySource": {
        "provider": "verified terminal coordinates",
        "license": "license identifier or terms reference",
        "accessedOn": "YYYY-MM-DD"
      }
    }
  ],
  "visitOrder": ["13101"],
  "limitations": ["Research-only example; placeholder values are not a real route."]
}
```

All values in the example other than the Tokyo Station start anchor are illustrative placeholders. They must never be copied into a live route.

## Node rules

- `municipality_visit`: one canonical visit point for one municipality. Every municipality in the national catalog appears exactly once in `municipalities` and has exactly one visit node.
- `port`: a verified operator terminal/berth node. It is an intermediate transport node, not a municipality visit.
- A port node must identify the municipality containing the terminal and record coordinate provenance, access date, and reuse license/terms.
- Do not substitute municipality centroids, island centroids, town-hall coordinates, or a similarly named port for a verified terminal.
- Port names and municipality IDs must be checked against the official operator's stop sequence. Municipality polygon proximity is a screening aid, not proof of the terminal identity.

## Leg rules

### Road

- `transport: "road"` requires actual automobile road geometry from the selected road graph/router.
- Road geometry must not include ferry links. The ORS Directions builder uses `options.avoid_features: ["ferries"]`; the same no-ferry policy must be retained by any replacement road router.
- No straight-line road fallback is permitted.
- Validate both endpoint snaps, geometry bounds, and measured polyline distance. Reject a missing route rather than converting it to a ship leg.

### Ship

A ship leg is accepted only when the exact ordered departure and arrival terminals, direction, current service period, operator evidence, and official duration are verified.

Required fields:
- `transport: "ship"`
- `shipRouteId`
- `fromNodeId` and `toNodeId` that both reference `port` nodes
- `distanceMeters` measured from the accepted geometry
- `evidence` and HTTPS `sourceUrl`
- `service.operator`, `service.direction`, and effective timetable dates
- geometry provenance and license

For an actual reusable route line, use the verified line and set `geometryType: "navigated_route"`. Do not claim an OSM-mapped line is an AIS track or the vessel's exact path.

For the user-approved schematic fallback, use exactly two verified terminal coordinates and set `geometryType: "schematic_port_chord"`. Store the official published duration in `scheduledDurationSeconds`. Playback time is controlled by that timetable duration; the chord length is only an approximate map distance. The existing game rule of 1 km = 1 point may be applied to this measured chord only if the UI clearly identifies it as approximate. Never infer a timetable duration from the chord distance.

If an operator publishes seasonal or direction-specific schedules, record the selected direction and valid dates. If exact terminals, active service, direction, official duration, or reusable coordinate provenance cannot be verified, keep the transfer unresolved.

A single municipality-to-municipality transfer may contain multiple consecutive ship legs through intermediate verified ports. The generator accepts `shipLegs:[...]` (and retains the single-`shipLeg` form for simple transfers). The first ship leg must start at the declared departure port, each following leg must start at the preceding leg's arrival port, and the final ship leg must end at the declared arrival port. Every intermediate port must be a separately verified port node. This supports transfers such as island → Hachijojima → Takeshiba → Futami without adding duplicate municipality visits.

Every ship leg must explicitly include `gameVehicleMode:"ship_mode_not_loaded_aboard"` and `vehicleCarriageUsedByGame:false`. The v2 generator and validator reject ship legs that omit this declaration or claim that the player's car is carried aboard.

## Vehicle and ship mode transitions

- The player's car remains at the departure terminal; it is not represented as cargo aboard the vessel.
- On entering a ship leg, the active transport mode becomes `ship`; the map marker follows the ship geometry/chord.
- On completing the ship leg, the ship mode ends at the arrival terminal and the next road leg resumes in `car` mode.
- A road leg may not start from a port unless its origin is the same verified port node.
- Rest/pause state is independent of transport mode. The existing 180-minute rest reset behavior must remain unchanged when v2 is integrated.

## Route sequence and acceptance checks

- `visitOrder` must contain every official municipality ID exactly once.
- `municipalities` and `visitOrder` must have identical ID sets and identical order.
- The ordered `legs` must form one continuous chain from Tokyo Station to the first visit node, through every municipality visit node in order, and back to Tokyo Station.
- Intermediate port nodes may appear between municipality visits without changing visit order.
- Every leg endpoint must exist in `routeNodes`; consecutive legs must connect exactly.
- Each encoded geometry must begin and end within 1,500 m of its declared graph nodes; tighter limits can be applied to ship terminals after source-specific review.
- Every road leg must pass the road-only geometry and endpoint checks.
- Every ship leg must pass the operator/terminal/timetable/geometry/license checks above.
- A disconnected edge is an unresolved transfer, not a guessed ferry. The route remains disabled until there are no unresolved transfers and all 1,724 included municipalities (01698, 01700, and 13362 explicitly excluded) are visited.
- The final route must return to Tokyo Station.
- The manifest must retain source versions, build date, attribution, and a validation report.

## Migration boundary

The older `src/nationalRoute/engine.js` validator remains v1-shaped and expects one leg per adjacent municipality pair. Do not feed this v2 structure into it. The v2 validator (`manifest-v2.js`), playback engine (`engine-v2.js`), session/timer layer (`session-v2.js`), strict loader, UI adapter, and `src/App.jsx` integration are implemented. V2 playback walks route nodes and transport legs while counting municipality visits independently. The UI accepts only a complete `status: ready` manifest with 1,724 included municipality visits (01698, 01700, and 13362 explicitly excluded) and zero unresolved transfers. No such manifest exists yet, so the nationwide route remains disabled until the data acceptance checks pass.

## Current research state

The current road-only draft contains 1,650 road legs, 75 unresolved transfers, and 3 unresolved municipality snaps. Those 75 gaps are not automatically ferry candidates. This document defines how verified terminal transfers will be represented; it does not mark any of them resolved.
