#!/usr/bin/env python3
"""Inspect N03 geometry references and the referenced GML object."""
import codecs
import re
import sys
import zipfile
import xml.etree.ElementTree as ET


def local(tag):
    return tag.rsplit("}", 1)[-1]


def encoding_for(stream):
    prefix = stream.read(512)
    stream.seek(0)
    match = re.search(br"""<\?xml[^>]*encoding\s*=\s*['"]([^'"]+)['"]""", prefix, re.I)
    return match.group(1).decode("ascii") if match else "utf-8"


def main():
    if len(sys.argv) != 3:
        raise SystemExit("usage: inspect-n03-gml.py <zip> <municipality-code>")
    archive_path, target = sys.argv[1:]
    with zipfile.ZipFile(archive_path) as archive:
        for member in archive.namelist():
            if not member.lower().endswith((".gml", ".xml")) or member.endswith("/"):
                continue
            with archive.open(member) as stream:
                reader = codecs.getreader(encoding_for(stream))(stream)
                root = ET.parse(reader).getroot()
            target_feature = None
            for elem in root.iter():
                if local(elem.tag) != "AdministrativeBoundary":
                    continue
                values = {}
                for node in elem.iter():
                    name = local(node.tag)
                    if name in {"administrativeAreaCode", "N03_007", "municipalityName", "N03_004", "wardName", "prefectureName", "N03_001"}:
                        values.setdefault(name, (node.text or "").strip())
                if (values.get("administrativeAreaCode") or values.get("N03_007")) == target:
                    target_feature = elem
                    print("MEMBER", member)
                    print("ATTRIBUTES", values)
                    break
            if target_feature is None:
                continue
            hrefs = []
            for node in target_feature.iter():
                for key, value in node.attrib.items():
                    if local(key) == "href" and value.startswith("#"):
                        hrefs.append(value[1:])
            print("REFERENCES", hrefs)
            by_id = {}
            for node in root.iter():
                for key, value in node.attrib.items():
                    if local(key) == "id":
                        by_id[value] = node
            for ref in hrefs:
                node = by_id.get(ref)
                print("REF_TARGET", ref, "FOUND", node is not None,
                      "TAG", local(node.tag) if node is not None else None)
                if node is not None:
                    print("REF_XML", ET.tostring(node, encoding="unicode")[:30000])
                    for sub in node.iter():
                        name = local(sub.tag)
                        attrs = {local(k): v for k, v in sub.attrib.items()}
                        if name in {"Surface", "Polygon", "PolygonPatch", "MultiSurface", "CompositeSurface", "surfaceMember", "patches", "exterior", "interior", "LinearRing", "posList", "pos", "Ring", "curveMember", "LineStringSegment"} or attrs:
                            sample = " ".join((sub.text or "").split())[:180]
                            print("GEOM_NODE", name, attrs, "TEXT", sample)
            return
    raise SystemExit(f"target municipality {target} not found")


if __name__ == "__main__":
    main()
