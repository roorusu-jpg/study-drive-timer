#!/usr/bin/env python3
"""Inspect N03 geometry references across all XML members in a prefecture ZIP."""
import re
import sys
import zipfile
import xml.etree.ElementTree as ET


def local(tag):
    return tag.rsplit("}", 1)[-1]


def parse_xml(data):
    match = re.search(br"""<\?xml[^>]*encoding\s*=\s*['"]([^'"]+)['"]""", data[:512], re.I)
    encoding = match.group(1).decode("ascii") if match else "utf-8"
    decoded = data.decode(encoding)
    decoded = re.sub(r"^\ufeff?\s*<\?xml[^?]*\?>", "", decoded, count=1, flags=re.I)
    return ET.fromstring(decoded)


def main():
    if len(sys.argv) != 3:
        raise SystemExit("usage: inspect-n03-gml.py <zip> <municipality-code>")
    archive_path, target = sys.argv[1:]
    with zipfile.ZipFile(archive_path) as archive:
        xml_members = [n for n in archive.namelist() if n.lower().endswith((".gml", ".xml")) and not n.endswith("/")]
        print("ARCHIVE_MEMBERS", xml_members)
        roots = {}
        by_id = {}
        for member in xml_members:
            with archive.open(member) as stream:
                root = parse_xml(stream.read())
            roots[member] = root
            for node in root.iter():
                for key, value in node.attrib.items():
                    if local(key) == "id":
                        by_id[value] = (member, node)
        for member, root in roots.items():
            for feature in root.iter():
                if local(feature.tag) != "AdministrativeBoundary":
                    continue
                values = {}
                for node in feature.iter():
                    name = local(node.tag)
                    if name in {"administrativeAreaCode", "municipalityName", "wardName", "prefectureName"}:
                        values.setdefault(name, (node.text or "").strip())
                if values.get("administrativeAreaCode") != target:
                    continue
                print("FEATURE_MEMBER", member, "ATTRIBUTES", values)
                queue = []
                for node in feature.iter():
                    for key, value in node.attrib.items():
                        if local(key) == "href" and value.startswith("#"):
                            queue.append(value[1:])
                visited = set()
                while queue:
                    ref = queue.pop(0)
                    if ref in visited:
                        continue
                    visited.add(ref)
                    found = by_id.get(ref)
                    print("REF", ref, "FOUND", found is not None, "MEMBER", found[0] if found else None, "TAG", local(found[1].tag) if found else None)
                    if found is None:
                        continue
                    source_member, node = found
                    print("OBJECT_XML", ET.tostring(node, encoding="unicode")[:20000])
                    for sub in node.iter():
                        name = local(sub.tag)
                        attrs = {local(k): v for k, v in sub.attrib.items()}
                        sample = " ".join((sub.text or "").split())[:300]
                        if name in {"posList", "pos", "coordinates", "LineStringSegment", "ArcString", "LinearRing", "Ring", "curveMember", "segments"} or sample:
                            print("NODE", name, attrs, "TEXT", sample)
                        for key, value in sub.attrib.items():
                            if local(key) == "href" and value.startswith("#") and value[1:] not in visited:
                                queue.append(value[1:])
                return
    raise SystemExit(f"target municipality {target} not found")


if __name__ == "__main__":
    main()
