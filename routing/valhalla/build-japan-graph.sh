#!/usr/bin/env bash
set -Eeuo pipefail

# Reproducible Japan road-graph bootstrap.
# Usage: bash routing/valhalla/build-japan-graph.sh [YYYYMMDD]
SNAPSHOT="${1:-261209}"
if [[ ! "$SNAPSHOT" =~ ^[0-9]{6}$ ]]; then
  echo "Usage: $0 [YYMMDD] (example: 261209)" >&2
  exit 2
fi

# Fail fast before downloading the multi-gigabyte extract.
for command_name in curl md5sum docker; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "必要なコマンドがありません: $command_name" >&2
    exit 1
  fi
done
if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose v2 が必要です。" >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "Dockerデーモンに接続できません。Docker Desktop/Engineを起動してください。" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DATA_DIR="$ROOT_DIR/routing/valhalla/data"
BASE_URL="https://download.geofabrik.de/asia"
PBF="japan-$SNAPSHOT.osm.pbf"
mkdir -p "$DATA_DIR"
cd "$DATA_DIR"

existing_pbf=( *.osm.pbf )
if [[ -e "${existing_pbf[0]}" && "${existing_pbf[0]}" != "$PBF" ]]; then
  echo "別の日付のPBFがあります: ${existing_pbf[*]}" >&2
  echo "混在を避けるため中断しました。必要なデータを退避してから再実行してください。" >&2
  exit 1
fi

# Download to temporary files and rename only after a successful transfer.
# This prevents an interrupted multi-gigabyte download from looking complete
# on the next run.
PBF_TMP="$PBF.tmp"
MD5_TMP="$PBF.md5.tmp"
trap 'rm -f "$PBF_TMP" "$MD5_TMP"' EXIT
rm -f "$PBF_TMP" "$MD5_TMP"

if [[ ! -s "$PBF" ]]; then
  echo "Geofabrik Japan snapshot をダウンロードします: $PBF"
  curl --fail --location --retry 5 --retry-delay 3 --output "$PBF_TMP" "$BASE_URL/$PBF"
  test -s "$PBF_TMP"
  mv "$PBF_TMP" "$PBF"
fi

if [[ ! -s "$PBF.md5" ]]; then
  curl --fail --location --retry 5 --retry-delay 3 --output "$MD5_TMP" "$BASE_URL/$PBF.md5"
  test -s "$MD5_TMP"
  mv "$MD5_TMP" "$PBF.md5"
fi

echo "MD5チェックを実行します"
md5sum --check "$PBF.md5"

cd "$ROOT_DIR/routing/valhalla"
echo "Valhalla道路グラフを構築・起動します（初回は長時間かかる場合があります）"
docker compose up -d

echo "Valhallaの起動・グラフ生成完了を待っています"
for attempt in $(seq 1 120); do
  if curl --silent --fail http://127.0.0.1:8002/status >/dev/null; then
    echo "Valhalla status endpoint is responding."
    echo "Graph input: $PBF"
    echo "次は visit-points.json を用意し、build-routed-legs.mjs を実行してください。"
    exit 0
  fi
  sleep 30
done

echo "60分以内にValhalla statusを確認できませんでした。" >&2
echo "ログ確認: cd routing/valhalla && docker compose logs --tail=200 valhalla" >&2
exit 1
