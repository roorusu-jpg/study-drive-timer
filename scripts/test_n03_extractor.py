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
    <ksj:N03>
      <ksj:N03_001>東京都</ksj:N03_001>
      <ksj:N03_004>千代田区</ksj:N03_004>
      <ksj:N03_007>13101</ksj:N03_007>
    </ksj:N03>
  </gml:featureMember>
  <gml:featureMember>
    <ksj:N03>
      <ksj:N03_001>大阪府</ksj:N03_001>
      <ksj:N03_003>大阪市</ksj:N03_003>
      <ksj:N03_004>大阪市</ksj:N03_004>
      <ksj:N03_005>北区</ksj:N03_005>
      <ksj:N03_007>27100</ksj:N03_007>
    </ksj:N03>
  </gml:featureMember>
  <gml:featureMember>
    <ksj:N03>
      <ksj:N03_001>大阪府</ksj:N03_001>
      <ksj:N03_003>大阪市</ksj:N03_003>
      <ksj:N03_004>大阪市</ksj:N03_004>
      <ksj:N03_005>中央区</ksj:N03_005>
      <ksj:N03_007>27100</ksj:N03_007>
    </ksj:N03>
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
        assert data["municipalityCount"] == 2
        assert sum(item["name"] == "大阪市" for item in data["municipalities"]) == 1
        print("N03 extractor fixture test passed")
        print(result.stdout.strip())

if __name__ == "__main__":
    main()
