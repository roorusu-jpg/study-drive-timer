# 港座標→道路接続→船便→v2マニフェスト

このパイプラインは安全側に倒す設計。未確認データを自動でプレイ可能にしない。

## 1. 港座標・出典・ライセンス
`terminal-evidence-registry.json` に48港を登録した。verifiedは0件。竹芝だけはOSMのferry_terminalエリア重心を座標候補として記録したが、岸壁・乗船口ではないためneeds_coordinate_reviewのまま。残り47港は座標未登録。港名や運航情報だけでは座標の再利用許諾にならない。国土数値情報C02港湾データ（2014年度版）は港湾位置点とフェリー便有無を含むが、利用条件は非商用で、位置点は乗船口・岸壁を示さず、データも古い。該当港の候補座標を絞る補助資料としてのみ扱い、港アクセス点のverified根拠にはしない。ODPTの東海汽船GTFSは候補だが、consumerKeyとフィード別利用条件の確認が必要。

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
status=ready、全1,724自治体（01698・01700・13362を明示除外）、連続した道路・船舶区間、港の根拠とライセンス、未解決ゼロが揃わない限り出力しない。v2再生エンジンもresearch_onlyを拒否する。

## 東京島しょ部の訪問順・船便接続計画

`island-transfer-plan.json` に、東京の島しょ自治体を重複なく訪問する研究用の順序案を追加した。

- 伊豆北部：大島町 → 新島村（式根島を含む） → 神津島村。利島村（13362）は訪問対象外。選択した船便が利島港に寄港する場合も、船内通過のみで自治体訪問として記録しない。
- 伊豆南部：三宅村 → 御蔵島村 → 八丈町
- 青ヶ島村：八丈町を接続ハブとして別枝で訪問（八丈町の自治体訪問は重複させない）
- 小笠原村：竹芝〜父島（二見港）の往復。母島は同じ小笠原村内の任意サブ訪問であり、自治体数には重複加算しない。

各グループは竹芝への帰着を必要条件としている。運航日・方向・所要時間は選択日付の事業者時刻表で確定し、固定時刻を恒久データとして埋め込まない。全港座標・道路コネクタ・船便形状は未承認なので、この計画は研究用のまま。

v2マニフェスト生成器は、ひとつの自治体間乗継に複数の船便区間を持てるようになった。これにより、八丈島や竹芝を中継して別の島しょグループへ進むような経路を、訪問自治体を増やさず表現できる。各船便区間には `gameVehicleMode:"ship_mode_not_loaded_aboard"` と `vehicleCarriageUsedByGame:false` が必須で、車両を船に載せる設定は検証器が拒否する。

## 現在の実データ上のブロッカー
- 港48件のverified承認は0件。竹芝はODbLのOSMターミナルエリア重心を候補記録しただけで、岸壁・乗船口・道路アクセス点は未確認。
- 東海汽船ODPT feedは認証と個別利用条件確認が必要。
- 旧workflow run #37の生成物は、東京駅を起点とする1,725自治体の訪問順、1,651道路区間、75未解決の船便・乗継候補を含む旧版であり、利島村(13362)を訪問対象に含んでいるため現行方針では使用しない。閉ループの最終区間も完成しておらず、readyマニフェストではない。
- 現行の除外処理は留別村(01698)、蘂取村(01700)、利島村(13362)を訪問順・道路未解決自治体から除外し、対象1,724自治体として再構成する。Run #37の未補正データにこの除外を適用した場合の集計は、1,724自治体、1,651道路区間、74未解決乗継、未解決自治体0件。これはデータ変換の検算値であり、新しいGitHub Actions成果物を生成・承認したという意味ではない。
- 利島の船便・港接続資料は研究用として保持する。選択した船便が利島港に寄港する場合は船内通過のみとし、利島村を自治体訪問として記録しない。新島村(13363)→大島町(13361)の接続は引き続き未解決で、直接道路・フェリーを仮定しない。
- 道路区間の生成側も、各レッグにORSの道路グラフ版・CC-BY-4.0・帰属表示を保存するよう更新した。過去に生成済みの道路レッグはこの証跡が欠けるため、そのままready化せず再生成または個別監査が必要。
- したがって現時点ではreadyな全国v2マニフェストは作成しない。本番UI/Render/mainは変更しない。
