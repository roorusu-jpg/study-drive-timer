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
import codecs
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
    # Decode XML incrementally because Expat's byte parser rejects some
    # multi-byte encodings used by geospatial GML files.
    prefix = stream.read(512)
    stream.seek(0)
    declaration = re.search(
        br"<\?xml[^>]*encoding\s*=\s*['\"]([^'\"]+)['\"]",
        prefix,
        re.IGNORECASE,
    )
    encoding = declaration.group(1).decode("ascii") if declaration else "utf-8"
    stream = codecs.getreader(encoding)(stream)
    # Keep only the current featureMember subtree. Clearing an element alone
    # leaves empty children attached to the root, which can still accumulate
    # across a nationwide GML file. Remove each completed member from its
    # parent as well, so memory use stays bounded by the current feature.
    stack = []
    for event, element in ET.iterparse(stream, events=("start", "end")):
        if event == "start":
            stack.append(element)
            continue

        if local_name(element.tag) == "AdministrativeBoundary":
            yield element
            if len(stack) >= 2:
                stack[-2].remove(element)
            element.clear()

        stack.pop()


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
                        if key in {"N03_001", "N03_003", "N03_004", "N03_005", "N03_007", "prefectureName", "districtName", "municipalityName", "wardName", "administrativeAreaCode"}:
                            value = text_of(node)
                            if value:
                                values.setdefault(key, value)

                    if values.get("N03_004") == "札幌市":
                        print("N03_DEBUG_SAPPORO", [
                            (local_name(node.tag), text_of(node), dict(node.attrib))
                            for node in feature.iter()
                            if "N03" in local_name(node.tag)
                        ])

                    # N03_005 identifies an administrative ward inside a designated city.
                    # Those wards are not separate municipalities; Tokyo special wards
                    # are represented in N03_004 and remain included.
                    if values.get("N03_005", ""):
                        continue

                    code = values.get("administrativeAreaCode", "") or values.get("N03_007", "")
                    name = values.get("municipalityName", "") or values.get("N03_004", "")
                    prefecture = values.get("prefectureName", "") or values.get("N03_001", "")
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
                    if values.get("districtName") or values.get("N03_003"):
                        record["countyOrDesignatedCity"] = values.get("districtName") or values["N03_003"]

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
        "sourceAttribution": "出典：国土交通省 国土数値情報（行政区域データ、2026年1月1日時点）",
        "license": "CC BY 4.0",
        "municipalityCount": len(municipalities),
        "municipalities": municipalities,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    # Write atomically: an interrupted extraction must not leave a truncated
    # municipalities.json that a later route build could mistake as complete.
    temporary_path = output_path.with_suffix(output_path.suffix + ".tmp")
    temporary_path.write_text(
        json.dumps(output, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8"
    )
    temporary_path.replace(output_path)
    print(json.dumps({
        "output": str(output_path),
        "municipalityCount": len(municipalities),
        "sourceVersion": output["sourceVersion"],
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
