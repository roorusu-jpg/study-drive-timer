# 港座標→道路接続→船便→v2マニフェスト

このパイプラインは安全側に倒す設計。未確認データを自動でプレイ可能にしない。

## 1. 港座標・出典・ライセンス
`terminal-evidence-registry.json` に47港を登録した。verifiedは0件。竹芝だけはOSMのferry_terminalエリア重心を座標候補として記録したが、岸壁・乗船口ではないためneeds_coordinate_reviewのまま。残り46港は座標未登録。港名や運航情報だけでは座標の再利用許諾にならない。国土数値情報C02港湾データ（2014年度版）は港湾位置点とフェリー便有無を含むが、利用条件は非商用で、位置点は乗船口・岸壁を示さず、データも古い。該当港の候補座標を絞る補助資料としてのみ扱い、港アクセス点のverified根拠にはしない。ODPTの東海汽船GTFSは候補だが、consumerKeyとフィード別利用条件の確認が必要。

```sh
node scripts/terminal-route-pipeline.mjs validate-registry
node scripts/terminal-route-pipeline.mjs validate-registry --strict
```

入力成果物は現在、道路スナップ run `50042562395` と距離行列 run `50043038091` を既定値にしている。両アーティファクトは2026-12-31に期限切れになるため、期限後は新しい道路スナップ/行列ワークフローのrun IDを手動実行入力へ渡す。古いschema v1の道路形状checkpointは再利用しない。

## 2. 港までの道路接続
入力JSONは `nodes` と `connectors` を持つ。港ノードは `nodeType:"port"`, `status:"verified"`, `coordinateEvidence` を満たすこと。訪問地点と港の各方向を別コネクタとして登録する。ORS_API_KEYを設定して実行。

```sh
node scripts/terminal-route-pipeline.mjs build-connectors input.json output.json
```

Directionsは現行の https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson を使用し、`avoid_features:["ferries"]` を指定する。旧 api.openrouteservice.org は2026年11月2〜6日に停止予定と公式告知されており、その予定日を過ぎているため使用しない。端点吸着距離を検査し、200リクエストで停止、各成功後にcheckpointを保存する。直線道路フォールバックはない。

ORSの道路区間ごとに、道路グラフ版、結果ライセンス（CC-BY-4.0）、ライセンスURL、APIが返す帰属表示、取得元URL、取得日を保存する。checkpointはprovenance対応schema v2へ更新し、旧schema v1の保存済み道路区間は出典証跡が不足するため再利用を拒否する。初回は古いcheckpointを指定せず新規生成し、以後はschema v2の成果物から再開する。再利用時は「© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors」を表示する。帰属・ライセンス情報が欠ける結果はマニフェスト検証で拒否する。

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

## 東京島しょ部の訪問順・船便接続計画

`island-transfer-plan.json` に、東京の島しょ自治体を重複なく訪問する研究用の順序案を追加した。

- 伊豆北部：大島町 → 利島村 → 新島村（式根島を含む） → 神津島村
- 伊豆南部：三宅村 → 御蔵島村 → 八丈町
- 青ヶ島村：八丈町を接続ハブとして別枝で訪問（八丈町の自治体訪問は重複させない）
- 小笠原村：竹芝〜父島（二見港）の往復。母島は同じ小笠原村内の任意サブ訪問であり、自治体数には重複加算しない。

各グループは竹芝への帰着を必要条件としている。運航日・方向・所要時間は選択日付の事業者時刻表で確定し、固定時刻を恒久データとして埋め込まない。全港座標・道路コネクタ・船便形状は未承認なので、この計画は研究用のまま。

v2マニフェスト生成器は、ひとつの自治体間乗継に複数の船便区間を持てるようになった。これにより、八丈島や竹芝を中継して別の島しょグループへ進むような経路を、訪問自治体を増やさず表現できる。各船便区間には `gameVehicleMode:"ship_mode_not_loaded_aboard"` と `vehicleCarriageUsedByGame:false` が必須で、車両を船に載せる設定は検証器が拒否する。

## 現在の実データ上のブロッカー
- 港47件のverified承認は0件。竹芝はODbLのOSMターミナルエリア重心を候補記録しただけで、岸壁・乗船口・道路アクセス点は未確認。
- 東海汽船ODPT feedは認証と個別利用条件確認が必要。
- 最新の道路スナップ入力はMLIT-N03-2026-01-01の1,724自治体、未スナップは01698・01700・13362の3件。行程順・行列を再監査すると、道路連結成分67、成分内の道路エッジ候補1,657、港/成分間接続を含むORS Directions予定124リクエスト。これは行列から算出した計画値で、実際の道路形状生成結果ではない。過去の1,650道路区間・75未解決区間という下書き数は旧行程の成果物なので、最新ルートには流用しない。
- 利島村(13362)は scripts/insert-toshima-visit.mjs で新島村(13363)と大島町(13361)の間に1回だけ挿入する。道路形状ワークフローにテストと補正ステップを組み込み、次回の手動生成時に national-routed-legs-toshima-draft.json を成果物へ含める。利島への船便2区間は引き続き未解決で、補正後もプレイ可能にはならない。
- 留別村(01698)と蘂取村(01700)は現行の日本側道路網に接続できず、根拠のない道路・船便を作らない。これら2自治体は普通の公道ルートとして到達できないため、1,727自治体すべてを実走訪問とする最終条件は別途解決が必要。
- 道路区間の生成側も、各レッグにORSの道路グラフ版・CC-BY-4.0・帰属表示を保存するよう更新した。過去に生成済みの道路レッグはこの証跡が欠けるため、そのままready化せず再生成または個別監査が必要。
- したがって現時点ではreadyな全国v2マニフェストは作成しない。本番UI/Render/mainは変更しない。
