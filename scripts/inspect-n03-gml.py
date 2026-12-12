#!/usr/bin/env python3
"""Inspect official N03 GML geometry encoding for one municipality without extracting the full dataset."""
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
                for event, elem in ET.iterparse(reader, events=("end",)):
                    if local(elem.tag) != "AdministrativeBoundary":
                        continue
                    values = {}
                    for node in elem.iter():
                        name = local(node.tag)
                        if name in {"administrativeAreaCode", "N03_007", "cityName", "N03_004", "prefectureName", "N03_001"}:
                            values.setdefault(name, (node.text or "").strip())
                    code = values.get("administrativeAreaCode") or values.get("N03_007")
                    if code != target:
                        elem.clear()
                        continue
                    print("MEMBER", member)
                    print("ATTRIBUTES", values)
                    for node in elem.iter():
                        name = local(node.tag)
                        attrs = {local(k): v for k, v in node.attrib.items()}
                        if name in {"bounds", "Surface", "Polygon", "PolygonPatch", "MultiSurface", "CompositeSurface", "surfaceMember", "patches", "exterior", "interior", "LinearRing", "posList", "pos"} or any("href" in local(k).lower() or local(k).endswith("id") for k in node.attrib):
                            sample = " ".join((node.text or "").split())[:180]
                            print("NODE", name, attrs, "TEXT", sample)
                    print("XML_START", ET.tostring(elem, encoding="unicode")[:12000])
                    return
    raise SystemExit(f"target municipality {target} not found")


if __name__ == "__main__":
    main()
