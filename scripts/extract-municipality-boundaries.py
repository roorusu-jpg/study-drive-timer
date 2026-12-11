#!/usr/bin/env python3
"""Stream N03 municipality boundary polygons into GeoJSON.

N03 uses JGD2011/(B,L), i.e. latitude then longitude. GeoJSON coordinates
are longitude then latitude. Each source administrative feature is preserved
as a GeoJSON feature; a municipality may therefore have multiple features
with the same five-digit code (for separate polygon parts).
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


def values_for(feature):
    values = {}
    for node in feature.iter():
        key = local_name(node.tag)
        if key in {"N03_001", "N03_004", "N03_007", "prefectureName", "municipalityName", "administrativeAreaCode"}:
            value = (node.text or "").strip()
            if value:
                values.setdefault(key, value)
    code = values.get("administrativeAreaCode", "") or values.get("N03_007", "")
    name = values.get("municipalityName", "") or values.get("N03_004", "")
    prefecture = values.get("prefectureName", "") or values.get("N03_001", "")
    if not re.fullmatch(r"\d{5}", code) or not name or not prefecture:
        return None
    return code, name, prefecture


def parse_ring(ring):
    coords = []
    for node in ring.iter():
        tag = local_name(node.tag)
        if tag == "posList":
            raw = (node.text or "").split()
            if len(raw) % 2:
                raise ValueError("gml:posList has an odd coordinate count")
            for i in range(0, len(raw), 2):
                lat, lon = float(raw[i]), float(raw[i + 1])
                coords.append([lon, lat])
        elif tag == "pos":
            raw = (node.text or "").split()
            if len(raw) != 2:
                raise ValueError("gml:pos must contain exactly two ordinates")
            lat, lon = float(raw[0]), float(raw[1])
            coords.append([lon, lat])
    if len(coords) < 4:
        raise ValueError("polygon ring has fewer than four coordinates")
    if coords[0] != coords[-1]:
        coords.append(coords[0])
    for lon, lat in coords:
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError(f"coordinate out of range after B,L conversion: {lon},{lat}")
    return coords


def polygon_rings(polygon):
    rings = []
    for child in list(polygon):
        role = local_name(child.tag)
        if role not in {"exterior", "interior"}:
            continue
        ring_nodes = [n for n in child.iter() if local_name(n.tag) in {"LinearRing", "Ring"}]
        if not ring_nodes:
            raise ValueError("polygon boundary has no LinearRing")
        coords = parse_ring(ring_nodes[0])
        if role == "exterior":
            rings.insert(0, coords)
        else:
            rings.append(coords)
    if not rings:
        raise ValueError("polygon has no exterior ring")
    return rings


def extract_features(stream):
    # ElementTree's Expat byte parser does not support every multibyte XML
    # encoding found in the nationwide N03 archive. Detect the declaration
    # and incrementally decode to text, matching the catalog extractor.
    prefix = stream.read(512)
    stream.seek(0)
    declaration = re.search(
        br"<\\?xml[^>]*encoding\\s*=\\s*['\\"]([^'\\"]+)['\\"]",
        prefix,
        re.IGNORECASE,
    )
    encoding = declaration.group(1).decode("ascii") if declaration else "utf-8"
    decoded_stream = codecs.getreader(encoding)(stream)
    stack = []
    for event, element in ET.iterparse(decoded_stream, events=("start", "end")):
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
        raise SystemExit("Usage: extract-municipality-boundaries.py <N03_GML.zip> <output.geojson>")
    archive_path, output_path = Path(sys.argv[1]), Path(sys.argv[2])
    if not archive_path.is_file():
        raise SystemExit(f"Input ZIP not found: {archive_path}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    temp = output_path.with_suffix(output_path.suffix + ".tmp")
    seen = {}
    feature_count = 0
    first = True
    metadata = {
        "type": "FeatureCollection",
        "name": "MLIT N03 municipality boundary parts",
        "sourceVersion": "MLIT-N03-2026-01-01",
        "sourceAttribution": "出典：国土交通省 国土数値情報（行政区域データ、2026年1月1日時点）",
        "license": "CC BY 4.0",
        "coordinateReferenceSystem": "OGC:CRS84 (GeoJSON longitude, latitude); source JGD2011/(B,L)",
    }
    try:
        with temp.open("w", encoding="utf-8") as output:
            output.write(json.dumps(metadata, ensure_ascii=False, separators=(",", ":"))[:-1])
            output.write(',"features":[')
            with zipfile.ZipFile(archive_path) as archive:
                members = [n for n in archive.namelist() if n.lower().endswith((".gml", ".xml")) and not n.endswith("/")]
                if not members:
                    raise SystemExit("ZIP内にGML/XMLファイルがありません")
                for member in members:
                    with archive.open(member) as stream:
                        for feature in extract_features(stream):
                            attrs = values_for(feature)
                            if not attrs:
                                continue
                            code, name, prefecture = attrs
                            polygons = []
                            for node in feature.iter():
                                if local_name(node.tag) in {"Polygon", "PolygonPatch"}:
                                    polygons.append(polygon_rings(node))
                            if not polygons:
                                raise SystemExit(f"行政区域 {code} ({name}) にポリゴン形状がありません")
                            previous = seen.get(code)
                            if previous and previous != (name, prefecture):
                                raise SystemExit(f"行政コード {code} の名称が一致しません")
                            seen[code] = (name, prefecture)
                            item = {
                                "type": "Feature",
                                "properties": {"id": code, "name": name, "prefecture": prefecture},
                                "geometry": {"type": "MultiPolygon", "coordinates": polygons},
                            }
                            if not first:
                                output.write(",")
                            output.write(json.dumps(item, ensure_ascii=False, separators=(",", ":")))
                            first = False
                            feature_count += 1
            if not seen:
                raise SystemExit("市区町村境界を抽出できませんでした")
            output.write('],"municipalityCount":')
            output.write(str(len(seen)))
            output.write(',"featureCount":')
            output.write(str(feature_count))
            output.write("}")
        temp.replace(output_path)
    except Exception:
        temp.unlink(missing_ok=True)
        raise

    print(json.dumps({
        "output": str(output_path),
        "municipalityCount": len(seen),
        "featureCount": feature_count,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
