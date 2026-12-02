# Study Drive Timer

勉強した時間に応じて車が日本の道路を進む、PC・スマホ対応の学習タイマーです。

## 技術構成
- React + Vite
- Leaflet / React-Leaflet：地図表示
- OpenStreetMap標準タイル / CARTO Voyagerタイル：地図画像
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
- 地図表示はOpenStreetMap標準タイルとCARTO Voyagerを切り替え可能
- 住所・地名検索はAPIサーバー経由でNominatimを利用し、サーバー内でリクエストを直列化（最低1.1秒間隔）・12時間キャッシュ

## 外部サービスと利用条件
- OpenStreetMap標準タイル：`https://tile.openstreetmap.org`
- CARTO Voyagerタイル：`https://basemaps.cartocdn.com`
- Valhalla公開デモ：`https://valhalla1.openstreetmap.de`
- Nominatim：`https://nominatim.openstreetmap.org`
- Overpass API：`https://overpass-api.de`

各公開サービスには利用ポリシー、容量制限、稼働状況の制約があります。無料公開エンドポイントを無制限・SLA付きのサービスとして扱わず、利用者数やリクエスト量が増えた場合は専用ホスティングまたは商用サービスへの移行を検討してください。

地図データの著作権表示を維持してください。OpenStreetMapデータはODbLライセンスに基づき、地図表示ではOpenStreetMap contributorsへの帰属表示が必要です。CARTOタイルを使う場合も、OpenStreetMapおよびCARTOの帰属表示を表示します。
