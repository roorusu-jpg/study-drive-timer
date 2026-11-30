# Study Drive Timer

勉強した時間に応じて車が日本の道路を進む、PC・スマホ対応の学習タイマーです。

## 開発
- React + Vite
- Leaflet / OpenStreetMap
- OSRM demo routing service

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
- OSRMで道路ルートを取得
- 勉強時間に応じて走行距離と車の位置が進む
- タイマー・進捗・走行記録をブラウザに保存
- 走行距離レートは1時間あたり10〜200kmで調整可能

地図データは OpenStreetMap、道路ルートは OSRM demo server を利用しています。外部サービスの利用条件・稼働状況に依存します。
