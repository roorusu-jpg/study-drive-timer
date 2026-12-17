#!/usr/bin/env python3
"""Validate operator-provided maritime GTFS shapes without importing geometry.

Research acceptance gate only: emits summary metadata, never route coordinates,
and never modifies application route manifests.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import math
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

REQUIRED_SHAPE_COLUMNS = {"shape_id", "shape_pt_lat", "shape_pt_lon", "shape_pt_sequence"}
JAPAN_BOUNDS = {"min_lat": 20.0, "max_lat": 50.0, "min_lon": 120.0, "max_lon": 155.0}
MAX_TERMINAL_OFFSET_KM = 0.5


def read_csv_from_zip(archive: zipfile.ZipFile, filename: str):
    matches = [name for name in archive.namelist() if name.rsplit("/", 1)[-1] == filename]
    if len(matches) != 1:
        raise ValueError(f"expected exactly one {filename}, found {len(matches)}")
    with archive.open(matches[0]) as raw:
        text = io.TextIOWrapper(raw, encoding="utf-8-sig", newline="")
        return list(csv.DictReader(text))


def haversine_km(a, b):
    radius = 6371.0088
    lat1, lon1 = map(math.radians, a)
    lat2, lon2 = map(math.radians, b)
    dlat, dlon = lat2 - lat1, lon2 - lon1
    h = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * radius * math.asin(min(1.0, math.sqrt(h)))


def validate_rows(shape_rows, trip_rows, bounds=None, stop_rows=None, stop_time_rows=None):
    bounds = bounds or JAPAN_BOUNDS
    errors = []
    if not shape_rows:
        return {"valid": False, "errors": ["shapes.txt contains no rows"], "summary": {}}

    fields = set(shape_rows[0])
    missing = sorted(REQUIRED_SHAPE_COLUMNS - fields)
    if missing:
        return {"valid": False, "errors": [f"shapes.txt missing columns: {', '.join(missing)}"], "summary": {}}

    grouped = defaultdict(list)
    for row_number, row in enumerate(shape_rows, start=2):
        try:
            shape_id = row["shape_id"].strip()
            lat = float(row["shape_pt_lat"])
            lon = float(row["shape_pt_lon"])
            sequence = int(row["shape_pt_sequence"])
            if not shape_id:
                raise ValueError("empty shape_id")
            if not (bounds["min_lat"] <= lat <= bounds["max_lat"] and
                    bounds["min_lon"] <= lon <= bounds["max_lon"]):
                errors.append(f"row {row_number}: coordinate outside configured Japan bounds")
            grouped[shape_id].append((sequence, lat, lon))
        except (TypeError, ValueError) as exc:
            errors.append(f"row {row_number}: invalid shape row ({exc})")

    total_distance_km = 0.0
    point_count = 0
    for shape_id, points in grouped.items():
        points.sort(key=lambda item: item[0])
        if len(points) < 2:
            errors.append(f"shape {shape_id}: fewer than two points")
            continue
        sequences = [p[0] for p in points]
        if len(sequences) != len(set(sequences)):
            errors.append(f"shape {shape_id}: duplicate sequence values")
        if any(b <= a for a, b in zip(sequences, sequences[1:])):
            errors.append(f"shape {shape_id}: sequence is not strictly increasing")
        for left, right in zip(points, points[1:]):
            total_distance_km += haversine_km((left[1], left[2]), (right[1], right[2]))
        point_count += len(points)

    trip_fields = set(trip_rows[0]) if trip_rows else set()
    if not trip_rows:
        errors.append("trips.txt contains no rows")
    elif "shape_id" not in trip_fields:
        errors.append("trips.txt missing shape_id column")
    else:
        shape_ids = set(grouped)
        referenced = {row.get("shape_id", "").strip() for row in trip_rows}
        missing_refs = sorted(value for value in referenced if value and value not in shape_ids)
        if missing_refs:
            errors.append(f"trips.txt references {len(missing_refs)} shape_id values absent from shapes.txt")

    endpoint_checks = 0
    if (stop_rows is None) != (stop_time_rows is None):
        errors.append("endpoint validation requires both stops.txt and stop_times.txt")
    elif stop_rows is not None:
        stops = {}
        for row in stop_rows:
            try:
                stops[row["stop_id"].strip()] = (float(row["stop_lat"]), float(row["stop_lon"]))
            except (KeyError, TypeError, ValueError):
                errors.append("stops.txt contains a stop without valid stop_id/stop_lat/stop_lon")
        times_by_trip = defaultdict(list)
        for row in stop_time_rows:
            try:
                times_by_trip[row["trip_id"].strip()].append(
                    (int(row["stop_sequence"]), row["stop_id"].strip())
                )
            except (KeyError, TypeError, ValueError):
                errors.append("stop_times.txt contains an invalid trip_id/stop_sequence/stop_id row")

        for trip in trip_rows:
            trip_id = trip.get("trip_id", "").strip()
            shape_id = trip.get("shape_id", "").strip()
            if not shape_id:
                continue
            points = grouped.get(shape_id, [])
            trip_stops = sorted(times_by_trip.get(trip_id, []))
            if len(points) < 2 or len(trip_stops) < 2:
                errors.append(f"trip {trip_id}: cannot verify shape endpoints against at least two stops")
                continue
            first_stop_id, last_stop_id = trip_stops[0][1], trip_stops[-1][1]
            if first_stop_id not in stops or last_stop_id not in stops:
                errors.append(f"trip {trip_id}: terminal stop coordinates are missing")
                continue
            ordered_points = sorted(points, key=lambda item: item[0])
            start_gap = haversine_km((ordered_points[0][1], ordered_points[0][2]), stops[first_stop_id])
            end_gap = haversine_km((ordered_points[-1][1], ordered_points[-1][2]), stops[last_stop_id])
            endpoint_checks += 1
            if start_gap > MAX_TERMINAL_OFFSET_KM:
                errors.append(f"trip {trip_id}: shape start is {start_gap:.3f} km from origin stop")
            if end_gap > MAX_TERMINAL_OFFSET_KM:
                errors.append(f"trip {trip_id}: shape end is {end_gap:.3f} km from destination stop")

    return {
        "valid": not errors,
        "errors": errors,
        "summary": {
            "shapeCount": len(grouped),
            "shapePointCount": point_count,
            "tripCount": len(trip_rows),
            "geometryLengthKm": round(total_distance_km, 3),
            "endpointChecks": endpoint_checks,
            "maximumTerminalOffsetKm": MAX_TERMINAL_OFFSET_KM,
            "coordinateBounds": bounds,
            "coordinatesIncludedInReport": False,
        },
    }


def validate_archive(path: Path):
    with zipfile.ZipFile(path) as archive:
        shapes = read_csv_from_zip(archive, "shapes.txt")
        trips = read_csv_from_zip(archive, "trips.txt")
        stops = read_csv_from_zip(archive, "stops.txt")
        stop_times = read_csv_from_zip(archive, "stop_times.txt")
    return validate_rows(shapes, trips, stop_rows=stops, stop_time_rows=stop_times)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("gtfs_zip", type=Path)
    args = parser.parse_args(argv)
    try:
        result = validate_archive(args.gtfs_zip)
    except (OSError, zipfile.BadZipFile, ValueError) as exc:
        result = {"valid": False, "errors": [str(exc)], "summary": {}}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    sys.exit(main())
