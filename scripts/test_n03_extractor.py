#!/usr/bin/env python3
"""Small integration test for the N03 ZIP extractor."""
import json
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

FIXTURE = """<?xml version="1.0" encoding="UTF-8"?>
<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml"
 xmlns:ksj="https://example.invalid/ksj">
  <gml:featureMember>
    <ksj:AdministrativeBoundary>
      <ksj:N03_001>東京都</ksj:N03_001>
      <ksj:N03_004>千代田区</ksj:N03_004>
      <ksj:N03_007>13101</ksj:N03_007>
    </ksj:AdministrativeBoundary>
  </gml:featureMember>
  <gml:featureMember>
    <ksj:AdministrativeBoundary>
      <ksj:N03_001>大阪府</ksj:N03_001>
      <ksj:N03_003>大阪市</ksj:N03_003>
      <ksj:N03_004>大阪市</ksj:N03_004>
      <ksj:N03_007>27100</ksj:N03_007>
    </ksj:AdministrativeBoundary>
  </gml:featureMember>
  <gml:featureMember>
    <ksj:AdministrativeBoundary>
      <ksj:N03_001>大阪府</ksj:N03_001>
      <ksj:N03_003>大阪市</ksj:N03_003>
      <ksj:N03_004>大阪市</ksj:N03_004>
      <ksj:wardName>中央区</ksj:wardName>
      <ksj:N03_007>27102</ksj:N03_007>
    </ksj:AdministrativeBoundary>
  </gml:featureMember>
  <gml:featureMember>
    <ksj:AdministrativeBoundary>
      <ksj:N03_001>東京都</ksj:N03_001>
      <ksj:N03_004>所属未定地</ksj:N03_004>
      <ksj:N03_007>13000</ksj:N03_007>
    </ksj:AdministrativeBoundary>
  </gml:featureMember>
</gml:FeatureCollection>
"""

def main():
    repo_root = Path(__file__).resolve().parents[1]
    extractor = repo_root / "scripts" / "extract-municipalities-from-n03.py"
    with tempfile.TemporaryDirectory() as temp:
        temp_path = Path(temp)
        archive = temp_path / "fixture.zip"
        output = temp_path / "municipalities.json"
        with zipfile.ZipFile(archive, "w") as zf:
            zf.writestr("fixture.gml", FIXTURE)

        result = subprocess.run(
            [sys.executable, str(extractor), str(archive), str(output)],
            check=True, capture_output=True, text=True
        )
        data = json.loads(output.read_text(encoding="utf-8"))
        ids = [item["id"] for item in data["municipalities"]]
        assert ids == ["13101", "27100"], ids
        assert all(item["name"] != "所属未定地" for item in data["municipalities"])
        assert data["municipalityCount"] == 2
        assert sum(item["name"] == "大阪市" for item in data["municipalities"]) == 1

        # Exercise many sequential GML members so the streaming parser's
        # parent-removal path is covered, not just the tiny two-record fixture.
        large_archive = temp_path / "large-fixture.zip"
        large_output = temp_path / "large-municipalities.json"
        members = []
        for number in range(1, 3001):
            code = f"{10000 + number:05d}"
            members.append(
                "<gml:featureMember><ksj:AdministrativeBoundary>"
                "<ksj:N03_001>東京都</ksj:N03_001>"
                f"<ksj:N03_004>テスト市{number}</ksj:N03_004>"
                f"<ksj:N03_007>{code}</ksj:N03_007>"
                "</ksj:AdministrativeBoundary></gml:featureMember>"
            )
        large_xml = (
            '<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml" '
            'xmlns:ksj="https://example.invalid/ksj">'
            + "".join(members)
            + "</gml:FeatureCollection>"
        )
        with zipfile.ZipFile(large_archive, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            zf.writestr("large.gml", large_xml)
        subprocess.run(
            [sys.executable, str(extractor), str(large_archive), str(large_output)],
            check=True, capture_output=True, text=True
        )
        large_data = json.loads(large_output.read_text(encoding="utf-8"))
        assert large_data["municipalityCount"] == 3000
        assert len({item["id"] for item in large_data["municipalities"]}) == 3000
        assert not large_output.with_suffix(".json.tmp").exists()

        print("N03 extractor fixture test passed (small + 3,000-member stream)")
        print(result.stdout.strip())

if __name__ == "__main__":
    main()
