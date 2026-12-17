#!/usr/bin/env python3
"""Validate the extracted MLIT N03 municipality catalog before route planning."""
import json
import sys
from collections import Counter
from pathlib import Path


EXPECTED_PREFECTURE_CODES = {f"{number:02d}" for number in range(1, 48)}
TOKYO_SPECIAL_WARD_CODES = {f"13{number:03d}" for number in range(101, 124)}


def validate_catalog(data):
    municipalities = data.get("municipalities")
    if not isinstance(municipalities, list) or not municipalities:
        raise ValueError("municipalities が空、または配列ではありません")

    ids = [item.get("id") for item in municipalities]
    if any(not isinstance(code, str) or len(code) != 5 or not code.isdigit() for code in ids):
        raise ValueError("5桁の数字ではない自治体コードがあります")
    if len(ids) != len(set(ids)):
        raise ValueError("自治体コードが重複しています")
    if data.get("municipalityCount") != len(municipalities):
        raise ValueError("municipalityCount と実際の件数が一致しません")
    if data.get("sourceVersion") != "MLIT-N03-2026-01-01":
        raise ValueError("想定外のN03データ版です")
    if data.get("license") != "CC BY 4.0":
        raise ValueError("ライセンス情報がありません")

    for item in municipalities:
        if not item.get("name") or not item.get("prefecture"):
            raise ValueError(f"名称または都道府県が欠けています: {item.get('id')}")
        if item.get("name") == "所属未定地":
            raise ValueError(f"所属未定地は自治体ではありません: {item['id']}")
        if item.get("prefectureCode") != item["id"][:2]:
            raise ValueError(f"都道府県コードと自治体コードが一致しません: {item['id']}")

    found_prefectures = {item["prefectureCode"] for item in municipalities}
    missing_prefectures = sorted(EXPECTED_PREFECTURE_CODES - found_prefectures)
    if missing_prefectures:
        raise ValueError("都道府県コードが不足しています: " + ", ".join(missing_prefectures))

    found_ids = set(ids)
    missing_tokyo_wards = sorted(TOKYO_SPECIAL_WARD_CODES - found_ids)
    if missing_tokyo_wards:
        raise ValueError("東京23区のコードが不足しています: " + ", ".join(missing_tokyo_wards))

    by_prefecture = Counter(item["prefectureCode"] for item in municipalities)
    return {
        "sourceVersion": data["sourceVersion"],
        "municipalityCount": len(municipalities),
        "prefectureCount": len(found_prefectures),
        "tokyoSpecialWardCount": len(TOKYO_SPECIAL_WARD_CODES & found_ids),
        "countsByPrefectureCode": dict(sorted(by_prefecture.items())),
        "first": municipalities[0],
        "last": municipalities[-1],
    }


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/validate-municipality-catalog.py <municipalities.json>")
    path = Path(sys.argv[1])
    data = json.loads(path.read_text(encoding="utf-8"))
    print(json.dumps(validate_catalog(data), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
