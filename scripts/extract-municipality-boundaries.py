#!/usr/bin/env python3
"""Extract N03 municipality boundaries, resolving paired GML surface/curve references."""
import codecs
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path


def local_name(tag):
    return tag.rsplit("}", 1)[-1]


def encoding_for(prefix):
    declaration = re.search(
        br"""<\?xml[^>]*encoding\s*=\s*['"]([^'"]+)['"]""",
        prefix,
        re.IGNORECASE,
    )
    return declaration.group(1).decode("ascii") if declaration else "utf-8"


def decoded_reader(stream):
    prefix = stream.read(512)
    stream.seek(0)
    return codecs.getreader(encoding_for(prefix))(stream)


def values_for(feature):
    values = {}
    for node in feature.iter():
        key = local_name(node.tag)
        if key in {"N03_001", "N03_004", "N03_005", "N03_007", "wardName", "prefectureName", "municipalityName", "administrativeAreaCode"}:
            value = (node.text or "").strip()
            if value:
                values.setdefault(key, value)
    # N03_005 or the schema alias wardName marks internal wards of designated cities, not municipalities.
    # Tokyo's special wards are listed in N03_004 and are intentionally retained.
    if values.get("N03_005", "") or values.get("wardName", ""):
        return None
    code = values.get("administrativeAreaCode", "") or values.get("N03_007", "")
    name = values.get("municipalityName", "") or values.get("N03_004", "")
    prefecture = values.get("prefectureName", "") or values.get("N03_001", "")
    if not re.fullmatch(r"\d{5}", code) or not name or not prefecture:
        return None
    # Unassigned territory is not a municipality or visit destination.
    if name == "所属未定地":
        return None
    return code, name, prefecture


def build_id_map(root):
    result = {}
    for node in root.iter():
        for key, value in node.attrib.items():
            if local_name(key) == "id":
                result[value] = node
    return result


def resolve_reference(ref, id_map):
    node = id_map.get(ref)
    if node is None and ref.startswith("_"):
        node = id_map.get(ref[1:])
    return node


def parse_coordinate_text(text, label):
    raw = (text or "").split()
    if not raw:
        return []
    if len(raw) % 2:
        raise ValueError(f"{label} has an odd coordinate count")
    coords = []
    for i in range(0, len(raw), 2):
        lat, lon = float(raw[i]), float(raw[i + 1])
        coords.append([lon, lat])
    return coords


def coordinates_in_curve(curve, id_map, visited=None):
    """Read Curve coordinates, including GML OrientableCurve wrappers."""
    if visited is None:
        visited = set()
    identity = id(curve)
    if identity in visited:
        return []
    visited.add(identity)

    if local_name(curve.tag) == "OrientableCurve":
        base_nodes = [node for node in list(curve) if local_name(node.tag) == "baseCurve"]
        if len(base_nodes) != 1:
            raise ValueError("gml:OrientableCurve must contain exactly one gml:baseCurve")
        base = base_nodes[0]
        href = next((value for key, value in base.attrib.items() if local_name(key) == "href"), "")
        if href:
            if not href.startswith("#"):
                raise ValueError(f"external GML baseCurve reference is not supported: {href}")
            target = resolve_reference(href[1:], id_map)
            if target is None:
                raise ValueError(f"unresolved GML baseCurve reference: {href}")
        else:
            children = list(base)
            if len(children) != 1:
                raise ValueError("inline gml:baseCurve must contain exactly one curve")
            target = children[0]
        coords = coordinates_in_curve(target, id_map, visited)
        orientation = next((value for key, value in curve.attrib.items() if local_name(key) == "orientation"), "+")
        if orientation == "-":
            coords.reverse()
        elif orientation != "+":
            raise ValueError(f"unsupported gml:OrientableCurve orientation: {orientation}")
        return coords

    coords = []
    for node in curve.iter():
        tag = local_name(node.tag)
        if tag == "posList":
            dimension = int(node.attrib.get("srsDimension", node.attrib.get("dimension", "2")))
            if dimension != 2:
                raise ValueError(f"unsupported GML coordinate dimension: {dimension}")
            coords.extend(parse_coordinate_text(node.text, "gml:posList"))
        elif tag == "pos":
            coords.extend(parse_coordinate_text(node.text, "gml:pos"))
    return coords


def parse_ring(ring, id_map):
    curve_members = [
        node for node in ring.iter()
        if local_name(node.tag) == "curveMember"
    ]
    coords = []
    if curve_members:
        for member in curve_members:
            href = next((value for key, value in member.attrib.items() if local_name(key) == "href"), "")
            if not href.startswith("#"):
                raise ValueError("GML curveMember must use a local fragment reference")
            curve = resolve_reference(href[1:], id_map)
            if curve is None:
                raise ValueError(f"unresolved GML curve reference: {href}")
            part = coordinates_in_curve(curve, id_map)
            if coords and part and coords[-1] == part[0]:
                part = part[1:]
            coords.extend(part)
    else:
        coords = coordinates_in_curve(ring, id_map)

    if len(coords) < 4:
        refs = []
        for member in curve_members:
            href = next((value for key, value in member.attrib.items() if local_name(key) == "href"), "")
            curve = resolve_reference(href[1:], id_map) if href.startswith("#") else None
            part = coordinates_in_curve(curve, id_map) if curve is not None else []
            refs.append({"href": href, "coordinateCount": len(part), "curveTag": local_name(curve.tag) if curve is not None else None})
        raise ValueError(
            f"polygon ring has fewer than four coordinates: total={len(coords)}, "
            f"curveMembers={refs}, ringXml={ET.tostring(ring, encoding='unicode')[:3000]}"
        )
    if coords[0] != coords[-1]:
        coords.append(coords[0])
    for lon, lat in coords:
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError(f"coordinate out of range after B,L conversion: {lon},{lat}")
    return coords


def polygon_rings(polygon, id_map):
    rings = []
    for child in list(polygon):
        role = local_name(child.tag)
        if role not in {"exterior", "interior"}:
            continue
        ring_nodes = [n for n in child.iter() if local_name(n.tag) in {"LinearRing", "Ring"}]
        if not ring_nodes:
            raise ValueError("polygon boundary has no LinearRing or Ring")
        coords = parse_ring(ring_nodes[0], id_map)
        if role == "exterior":
            rings.insert(0, coords)
        else:
            rings.append(coords)
    if not rings:
        raise ValueError("polygon has no exterior ring")
    return rings


def polygons_from_node(node, id_map, visited=None):
    if visited is None:
        visited = set()
    identity = id(node)
    if identity in visited:
        return []
    visited.add(identity)
    tag = local_name(node.tag)
    if tag in {"Polygon", "PolygonPatch"}:
        return [polygon_rings(node, id_map)]

    polygons = []
    for child in list(node):
        href = next((value for key, value in child.attrib.items() if local_name(key) == "href"), "")
        if href:
            if not href.startswith("#"):
                raise ValueError(f"external GML reference is not supported: {href}")
            target = resolve_reference(href[1:], id_map)
            if target is None:
                raise ValueError(f"unresolved GML geometry reference: {href}")
            polygons.extend(polygons_from_node(target, id_map, visited))
        else:
            polygons.extend(polygons_from_node(child, id_map, visited))
    return polygons


def extract_features(stream):
    decoded_stream = decoded_reader(stream)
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


def load_geometry_index(archive, member_names):
    """Index referenced geometry from both the main N03 XML and its companion."""
    roots = []
    id_map = {}
    for member_name in dict.fromkeys(name for name in member_names if name):
        if member_name not in archive.namelist():
            continue
        with archive.open(member_name) as stream:
            root = ET.parse(decoded_reader(stream)).getroot()
        current = build_id_map(root)
        # The primary N03 XML may contain geometry definitions itself; the
        # companion file can repeat IDs. Keep the primary definition and use
        # companion definitions only as fallbacks for unresolved references.
        for geometry_id, element in current.items():
            id_map.setdefault(geometry_id, element)
        roots.append(root)
    return roots, id_map


def find_companion(member, member_set):
    # N03 archives may use .gml or .xml and inconsistent filename casing.
    from pathlib import PurePosixPath
    path = PurePosixPath(member)
    candidates = [str(path.with_name(path.stem + "_subprefectures" + suffix)) for suffix in (path.suffix, ".xml", ".gml", ".XML", ".GML")]
    by_casefold = {name.casefold(): name for name in member_set}
    for candidate in candidates:
        actual = by_casefold.get(candidate.casefold())
        if actual:
            return actual
    return None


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
                member_set = set(members)
                print("N03_XML_MEMBERS", json.dumps(members, ensure_ascii=False))
                main_members = [
                    n for n in members
                    if n.startswith("N03-")
                    and not re.search(r"_subprefectures\.(?:xml|gml)$", n, re.IGNORECASE)
                ]
                if not main_members:
                    main_members = members

                for member in main_members:
                    companion = find_companion(member, member_set)
                    geometry_roots, id_map = load_geometry_index(archive, [member, companion])
                    with archive.open(member) as stream:
                        for feature in extract_features(stream):
                            attrs = values_for(feature)
                            if not attrs:
                                continue
                            code, name, prefecture = attrs
                            local_ids = build_id_map(feature)
                            merged_ids = dict(id_map)
                            merged_ids.update(local_ids)
                            try:
                                polygons = polygons_from_node(feature, merged_ids)
                            except ValueError as error:
                                raise ValueError(
                                    f"{member}: {code} ({name}), companion={companion!r}, "
                                    f"geometry_ids={len(id_map)}: {error}"
                                ) from error
                            if not polygons:
                                raise SystemExit(f"{member}: 行政区域 {code} ({name}) にポリゴン形状がありません")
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
                    # Drop the prefecture geometry tree before loading the next one.
                    del geometry_roots, id_map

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
