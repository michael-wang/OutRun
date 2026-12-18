# 回帆線 D12 封測素材

本目錄收錄 D12 地圖、海燕 62 行駛車殼與四線共用行駛人物。打包時依 sha256.json 驗證檔案，從壓縮原件還原地形。v0.12.1 的 4F-R1 合併座艙已退役，原版本與雜湊可由該標籤追溯。

模型為《極速漫遊》專案原創，使用 Blender 製作。保留附隨的 Three.js 與 meshoptimizer MIT 聲明。未收錄原始參考照片、建模母檔、近景試驗模型、私人封存及試玩證據；遊戲發布不代表授權散布這些未納入資料。

## 四線觀光車 · v0.12.7 本機候選

Michael 通過小橘 SUN-062 造型。只帶入 `Mandarin-SUN-062-road.glb`，1,279,612 bytes、64,824 三角形，SHA-256 為 `5e4338277207e21a9133d7c55cbc3a3734dcdf2532e4fcbf2a1a7d025888faa6`。沿用 R7、修肩衣身及 R6g。私人母檔、建模腳本與來源說明保存於 `art-prototype/output/mandarin-r1/`，復原包與來源雜湊在 `test-results/evidence/mandarin-r1/`。本機試玩證據見 `test-results/evidence/mandarin-drive/`。對外發布另議。

## 四線預設車 · v0.12.6 開發版

Michael 已驗收 v0.12.5 本機候選的海燕 62 Riviera 尾管版。四線預設打包 `Swallow62-Riviera-road.glb`，搭配 R7、修肩衣身及 R6g。行駛車殼 1,221,604 bytes，SHA-256 為 `7a161232bcb54129f639265730b69d2072e47190629dc66a78a71bc166d2c4e2`。P3 保留供追溯，不隨遊戲打包。載入失敗時仍使用另一款 Riviera 62 A/r6 備援。驗收與對外發布分開。

## 0.12.2 公開封測

2026-12-17 Michael 同意四線共用海燕 62 P3 行駛車殼、R7 駕駛、修肩衣身與 R6g 副駕。新版取代成品內的 4F-R1 座艙。只收行駛精度輸出。角色由 Michael 指導、Julia 設計，使用 MPFB 核心資料（CC0）。保留 Three.js 與 meshoptimizer 的 MIT 聲明。核准用於既有公開封測，母檔、近景、參考圖與私人封存不隨附。
