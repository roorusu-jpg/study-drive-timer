#!/usr/bin/env python3
"""Extract canonical municipality records from the official MLIT N03 GML ZIP.

The N03 schema distinguishes:
- N03_004: municipalities and Tokyo's special wards
- N03_005: administrative wards inside designated cities

We key records by the five-digit N03_007 local-government code and do not
create separate municipality records from N03_005 designated-city wards.

Usage:
  python3 scripts/extract-municipalities-from-n03.py \
    N03-20260101_GML.zip data/municipalities.json
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path


def local_name(tag):
    return tag.rsplit("}", 1)[-1]


def text_of(element):
    return (element.text or "").strip()


def extract_features(stream):
    # GML files use gml:featureMember containers; clear each member after use
    # so the 765MB nationwide source does not need to be loaded into memory.
    for event, element in ET.iterparse(stream, events=("end",)):
        if local_name(element.tag) == "featureMember":
            yield element
            element.clear()


def main():
    if len(sys.argv) != 3:
        raise SystemExit(
            "Usage: python3 scripts/extract-municipalities-from-n03.py "
            "<N03_GML.zip> <output.json>"
        )

    archive_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])
    if not archive_path.is_file():
        raise SystemExit(f"Input ZIP not found: {archive_path}")

    records = {}
    with zipfile.ZipFile(archive_path) as archive:
        candidates = [
            name for name in archive.namelist()
            if name.lower().endswith((".gml", ".xml"))
            and not name.endswith("/")
        ]
        if not candidates:
            raise SystemExit("ZIP内にGML/XMLファイルがありません")

        for member_name in candidates:
            with archive.open(member_name) as stream:
                for feature in extract_features(stream):
                    values = {}
                    for node in feature.iter():
                        key = local_name(node.tag)
                        if key in {"N03_001", "N03_003", "N03_004", "N03_005", "N03_007"}:
                            value = text_of(node)
                            if value:
                                values.setdefault(key, value)

                    code = values.get("N03_007", "")
                    name = values.get("N03_004", "")
                    prefecture = values.get("N03_001", "")
                    if not code or not name or not prefecture:
                        continue
                    if not re.fullmatch(r"\d{5}", code):
                        continue

                    record = {
                        "id": code,
                        "name": name,
                        "prefecture": prefecture,
                        "prefectureCode": code[:2],
                    }
                    if values.get("N03_003"):
                        record["countyOrDesignatedCity"] = values["N03_003"]

                    previous = records.get(code)
                    if previous and (
                        previous["name"] != name
                        or previous["prefecture"] != prefecture
                    ):
                        raise SystemExit(
                            f"同じ行政コードに異なる名称があります: {code}"
                        )
                    records[code] = record

    municipalities = sorted(
        records.values(),
        key=lambda item: (item["prefectureCode"], item["id"])
    )
    if not municipalities:
        raise SystemExit("市区町村レコードを抽出できませんでした")

    output = {
        "sourceVersion": "MLIT-N03-2026-01-01",
        "sourceFile": archive_path.name,
        "municipalityCount": len(municipalities),
        "municipalities": municipalities,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(output, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8"
    )
    print(json.dumps({
        "output": str(output_path),
        "municipalityCount": len(municipalities),
        "sourceVersion": output["sourceVersion"],
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
