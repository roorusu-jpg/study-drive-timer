# 港座標→道路接続→船便→v2マニフェスト

このパイプラインは安全側に倒す設計。未確認データを自動でプレイ可能にしない。

## 1. 港座標・出典・ライセンス
`terminal-evidence-registry.json` に45港の候補を登録した。現時点では全件 candidate、座標はnull。港名や運航情報だけでは座標の再利用許諾にならない。ODPTの東海汽船GTFSは候補だが、consumerKeyとフィード別利用条件の確認が必要。

```sh
node scripts/terminal-route-pipeline.mjs validate-registry
node scripts/terminal-route-pipeline.mjs validate-registry --strict
```

## 2. 港までの道路接続
入力JSONは `nodes` と `connectors` を持つ。港ノードは `nodeType:"port"`, `status:"verified"`, `coordinateEvidence` を満たすこと。訪問地点と港の各方向を別コネクタとして登録する。ORS_API_KEYを設定して実行。

```sh
node scripts/terminal-route-pipeline.mjs build-connectors input.json output.json
```

Directionsは `avoid_features:["ferries"]` を指定し、端点吸着距離を検査する。200リクエストで停止し、各成功後にcheckpointを保存。直線道路フォールバックはない。

## 3. フェリーGTFS取り込み
```sh
python3 scripts/import-ferry-gtfs.py feed.zip feed-review.json license-review.json
```
license-reviewにはfeedSourceUrl、licenseUrl、operator、license、attribution、accessedOn、specificTermsReviewed、coordinateReuseApproved、stop_idごとのterminalApprovalsを記録する。港は個別stop_idを承認するまでcandidate。GTFS shapesも船のAIS実航跡とは限らない。

## 4. v2完成ゲート
完全なグラフを用意した後に実行する。

```sh
node scripts/terminal-route-pipeline.mjs build-ready complete-manifest.json data/national-route/manifest-v2.json
```
status=ready、全1,727自治体、連続した道路・船舶区間、港の根拠とライセンス、未解決ゼロが揃わない限り出力しない。v2再生エンジンもresearch_onlyを拒否する。

## 現在の実データ上のブロッカー
- 港候補45件、座標・再利用ライセンスの承認はまだ0件。
- 東海汽船ODPT feedは認証と個別利用条件確認が必要。
- 道路下書きは1,650道路区間、75未解決区間。港アクセス道路は別途生成が必要。
- ルート順から利島村(13362)が抜けており、1回だけ追加する必要がある。
- 留別村(01698)と蘂取村(01700)は現行の日本側道路網に接続できず、根拠のない道路・船便を作らない。
- したがって本更新ではreadyな全国v2マニフェストは作成しない。本番UI/Render/mainは変更しない。
