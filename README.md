# Study Drive Timer

勉強した時間に応じて車が日本の道路を進む、PC・スマホ対応の学習タイマーです。

## 技術構成
- React + Vite
- Leaflet / React-Leaflet：地図表示
- OpenStreetMap標準タイル：地図画像
- Valhalla：道路ルート・所要時間検索
- Nominatim：住所・地名・高速道路IC検索（バックエンド経由）
- Overpass API：周辺スポット検索
- Render：フロントエンドとAPIサーバーのホスティング

## 起動方法
```bash
npm install
npm run dev
```

## Render
- New + → Static Site
- GitHub repository: `roorusu-jpg/study-drive-timer`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`

## 現在の仕様
- 日本の主要都市から出発地・目的地を選択
- Valhallaで道路ルートを取得
- 勉強時間に応じて走行距離と車の位置が進む
- タイマー・進捗・走行記録をブラウザに保存
- 走行距離レートは1時間あたり10〜200kmで調整可能
- 地図表示はOpenStreetMap標準タイル（公式URL）を使用
- 住所・地名検索はAPIサーバー経由でNominatimを利用し、PostgreSQLの共有ロックで全APIインスタンス横断のリクエスト間隔（最低1.1秒）を制御し、サーバー内12時間キャッシュとブラウザ側キャッシュを併用
- Valhallaのルート検索・所要時間検索はAPIサーバー経由で実行し、PostgreSQLの共有ロックで全APIインスタンス横断のリクエスト間隔（最低1.1秒）を制御。ルート結果は24時間、所要時間検索結果は6時間PostgreSQLにキャッシュ

## 外部サービスと利用条件
- OpenStreetMap標準タイル：`https://tile.openstreetmap.org`
- Valhalla公開デモ：`https://valhalla1.openstreetmap.de`
- Nominatim：`https://nominatim.openstreetmap.org`
- Overpass API：`https://overpass-api.de`

各公開サービスには利用ポリシー、容量制限、稼働状況の制約があります。無料公開エンドポイントを無制限・SLA付きのサービスとして扱わず、利用者数やリクエスト量が増えた場合は専用ホスティングまたは商用サービスへの移行を検討してください。

地図データの著作権表示を維持してください。OpenStreetMapデータはODbLライセンスに基づき、地図表示ではOpenStreetMap contributorsへの帰属表示が必要です。

## Valhalla usage monitoring

The API stores daily aggregate routing metrics in PostgreSQL table `valhalla_daily_metrics`.
Metrics are grouped by Tokyo calendar date and request kind (`route` or `matrix`):

- `requests`: total successful cache hits and upstream successes, plus recorded proxy errors
- `cache_hits`: requests served from the response cache
- `upstream_calls`: requests sent to the public Valhalla service
- `errors`: proxy/upstream errors recorded by the handler
- `last_request_at`: timestamp of the latest recorded request

Only aggregate counters are stored; route coordinates, addresses, and destinations are not included.
The table can be inspected through the Neon SQL editor or an authorized database connection. Example:

```sql
SELECT metric_date, kind, requests, cache_hits, upstream_calls, errors,
       ROUND(100.0 * cache_hits / NULLIF(requests, 0), 1) AS cache_hit_percent
FROM valhalla_daily_metrics
ORDER BY metric_date DESC, kind;
```
