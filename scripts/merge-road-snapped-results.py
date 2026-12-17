#!/usr/bin/env python3
"""Merge original road-snapped municipalities with the retry result."""
import json
import sys
from pathlib import Path


def merge(base, retry):
    if base.get("sourceVersion") != retry.get("sourceVersion"):
        raise ValueError("sourceVersion mismatch")
    base_success = {m["id"]: m for m in base.get("municipalities", [])}
    base_unresolved = {m["id"]: m for m in base.get("unresolved", [])}
    if len(base_success) != len(base.get("municipalities", [])):
        raise ValueError("duplicate IDs in base successful municipalities")
    if len(base_unresolved) != len(base.get("unresolved", [])):
        raise ValueError("duplicate IDs in base unresolved municipalities")
    if set(base_success) & set(base_unresolved):
        raise ValueError("base success/unresolved IDs overlap")

    retry_success = {m["id"]: m for m in retry.get("municipalities", [])}
    retry_unresolved = {m["id"]: m for m in retry.get("unresolved", [])}
    if len(retry_success) != len(retry.get("municipalities", [])):
        raise ValueError("duplicate IDs in retry successful municipalities")
    if len(retry_unresolved) != len(retry.get("unresolved", [])):
        raise ValueError("duplicate IDs in retry unresolved municipalities")
    if set(retry_success) & set(retry_unresolved):
        raise ValueError("retry success/unresolved IDs overlap")

    retry_ids = set(retry_success) | set(retry_unresolved)
    if not retry_ids <= set(base_unresolved):
        raise ValueError("retry contains IDs that were not unresolved in base")
    if retry_ids != set(base_unresolved):
        raise ValueError("retry result does not cover every base unresolved municipality")

    merged_success = dict(base_success)
    merged_success.update(retry_success)
    unresolved = list(retry_unresolved.values())
    expected = base.get("municipalityCount")
    if expected is None:
        expected = len(base_success) + len(base_unresolved)
    if len(merged_success) + len(unresolved) != expected:
        raise ValueError("merged municipality total does not match source count")

    result = dict(base)
    result["municipalities"] = list(merged_success.values())
    result["unresolved"] = unresolved
    result["municipalityCount"] = expected
    result["roadSnappedMunicipalityCount"] = len(merged_success)
    result["unresolvedMunicipalityCount"] = len(unresolved)
    result["routingStatus"] = "all_municipalities_road_snapped" if not unresolved else "partial_road_snapping"
    result["warning"] = "道路への吸着結果を統合したものです。全国の訪問順、道路経路形状、フェリー区間はまだ未生成です。"
    return result


def main():
    if len(sys.argv) != 4:
        raise SystemExit("Usage: merge-road-snapped-results.py base.json retry.json output.json")
    base, retry = (json.loads(Path(p).read_text(encoding="utf-8")) for p in sys.argv[1:3])
    result = merge(base, retry)
    output = Path(sys.argv[3])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(json.dumps({
        "municipalityCount": result["municipalityCount"],
        "roadSnappedMunicipalityCount": result["roadSnappedMunicipalityCount"],
        "unresolvedMunicipalityCount": result["unresolvedMunicipalityCount"],
        "routingStatus": result["routingStatus"],
        "unresolved": [{"id": m["id"], "name": m["name"], "prefecture": m["prefecture"]} for m in result["unresolved"]],
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
