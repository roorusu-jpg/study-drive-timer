#!/usr/bin/env python3
"""Fixture tests for the nationwide municipality catalog validator."""
import importlib.util
from pathlib import Path


SCRIPT = Path(__file__).with_name("validate-municipality-catalog.py")
SPEC = importlib.util.spec_from_file_location("municipality_validator", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def fixture():
    municipalities = []
    for number in range(1, 48):
        code = f"{number:02d}001"
        municipalities.append({
            "id": code,
            "name": f"テスト自治体{number}",
            "prefecture": f"都道府県{number}",
            "prefectureCode": f"{number:02d}",
        })
    for number in range(101, 124):
        code = f"13{number:03d}"
        municipalities.append({
            "id": code,
            "name": f"東京都特別区{number - 100}",
            "prefecture": "東京都",
            "prefectureCode": "13",
        })
    return {
        "sourceVersion": "MLIT-N03-2026-01-01",
        "license": "CC BY 4.0",
        "municipalityCount": len(municipalities),
        "municipalities": municipalities,
    }


def main():
    data = fixture()
    report = MODULE.validate_catalog(data)
    assert report["prefectureCount"] == 47
    assert report["tokyoSpecialWardCount"] == 23
    assert report["municipalityCount"] == 70

    broken = fixture()
    broken["municipalities"] = [
        item for item in broken["municipalities"] if item["id"] != "13123"
    ]
    broken["municipalityCount"] = len(broken["municipalities"])
    try:
        MODULE.validate_catalog(broken)
    except ValueError as error:
        assert "東京23区" in str(error)
    else:
        raise AssertionError("東京23区の欠落を検出できませんでした")

    broken = fixture()
    broken["municipalities"][0]["name"] = "所属未定地"
    try:
        MODULE.validate_catalog(broken)
    except ValueError as error:
        assert "所属未定地" in str(error)
    else:
        raise AssertionError("所属未定地を検出できませんでした")

    broken = fixture()
    broken["municipalities"].append(broken["municipalities"][0])
    broken["municipalityCount"] += 1
    try:
        MODULE.validate_catalog(broken)
    except ValueError as error:
        assert "重複" in str(error)
    else:
        raise AssertionError("重複コードを検出できませんでした")

    print("Municipality catalog validator fixture tests passed")


if __name__ == "__main__":
    main()
