# 回帆線 D12 封測素材

本目錄收錄 D12 地圖、海燕 62 行駛車殼與四線共用行駛人物。打包時依 sha256.json 驗證檔案，從壓縮原件還原地形。v0.12.1 的 4F-R1 合併座艙已退役，原版本與雜湊可由該標籤追溯。

模型為《極速漫遊》專案原創，使用 Blender 製作。保留附隨的 Three.js 與 meshoptimizer MIT 聲明。未收錄原始參考照片、建模母檔、近景試驗模型、私人封存及試玩證據；遊戲發布不代表授權散布這些未納入資料。

## 四線駕駛手部 R8 · v0.12.104 封裝更新

本版 `r8-grip.glb` 的 SHA-256 是 `739613c388c7405c8c2b3834ae206ed2b106953df4028b2169b13b35c8b3312c`。沿用下方 R8 的製作來源、操作方式與授權。封裝器在量化權重後將未使用的關節索引清零。和 0.12.103 相比只有 6,029 個零權重欄位改變，全部非零權重、網格、骨架與動畫都一致。可用 `022b579` 復原前版封裝器、模型、來源雜湊與載入清單。兩版本的比較與驗證紀錄見本機 `test-results/evidence/dev-maint-1229/`。

## 四線駕駛手部 R8 · v0.12.103 本機 dev

Michael 同意採用 R8。海燕 62 和小橘沿用 R7 頭部、修肩衣身和 R12 副駕。衣身行駛版改為 `r8-grip.glb`，714,272 bytes，12,532 頂點，23,782 三角形，SHA-256 `05d2eeb0cdd95f15fe40808cc7bde2f3d5fb3eb96fc7284fdf0e8965d28ebcce`。車款識別仍為 R7，動作版號在 `breezeReview().actor.poseVersion`。細髮試驗未納入。

原創手部沿用實車握點和手錶尺寸，補足掌根至袖口的厚度。每手 15 個製作用指節，匯出時固定指姿。[行駛解算](../../src/homeward/d12/driver-arms.js)由方向盤角度、身體動作和兩車不同的門沿位置帶動肩、肘和前臂，沒有回寫車控或新增遊戲骨骼。沿用 R7 既有來源與署名，無新增第三方模型。

從專案根目錄以 Blender 4.5.13 和 Node 22 依序執行下列指令。[手部母檔程式](../../scripts/blender/r8-hands.py)和[打包程式](../../scripts/blender/pack-r8.mjs)從保留的 `r7-jacket.glb` 重建。輸出在 `test-results/r8-rebuild/`，已有的 Blender 母檔請另存後再重建。用 sha256.json 核對成品。可編輯雙手、比對圖及驗證見本機 `test-results/evidence/r8-wind-1229/`。

```powershell
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/blender/r8-hands.py
node scripts/blender/pack-r8.mjs
```

回復時以 `1befe039691c46c631a5b5c89163b45fad0552cb` 為基準，一起還原 D12 的載入與動作程式、打包清單和野脊線試玩腳本。原衣身和雜湊保留供重建，正式打包只含 R8 衣身。Riviera 62 A/r6 載入失敗備援不變。

## 四線副駕 R12 · v0.12.59 本機 dev

Michael 已驗收 R12。四線的海燕 62 與小橘共用 R7 駕駛、修肩衣身及 R12 副駕。只打包行駛用的 `r12.sea`，共 7,707,930 bytes、15,719 頂點、29,746 三角形和 52 組動作樣本。SHA-256 為 `a6f8f184b65be7f9661b58bb530d3327acb3f80141fe71667ca2483fbf5f3228`。

行駛版更新頭臉、眉根與頸部，沿用乘坐姿勢、手勢、風動與動畫時序。近景四組表情、細髮與 Blender 母檔保留在本機。[來源與授權](../../docs/ASSETS.md)及 [Humanoit MIT 聲明](HUMANOIT-LICENSE.txt)隨版記錄。保留 `r6g.sea` 和原雜湊供回退，未加入遊戲建置。要回到上版需一併還原副駕載入器、資料規格與打包清單，基準提交為 `2893400d3f020ec974197a054f36be56a624b838`。遊戲內的載入失敗備援仍為 Riviera 62 A/r6。

## 四線觀光車 · v0.12.7 本機候選

Michael 通過小橘 SUN-062 造型。只帶入 `Mandarin-SUN-062-road.glb`，1,279,612 bytes、64,824 三角形，SHA-256 為 `5e4338277207e21a9133d7c55cbc3a3734dcdf2532e4fcbf2a1a7d025888faa6`。沿用 R7、修肩衣身及 R6g。私人母檔、建模腳本與來源說明保存於 `art-prototype/output/mandarin-r1/`，復原包與來源雜湊在 `test-results/evidence/mandarin-r1/`。本機試玩證據見 `test-results/evidence/mandarin-drive/`。對外發布另議。

## 四線預設車 · v0.12.6 開發版

Michael 已驗收 v0.12.5 本機候選的海燕 62 Riviera 尾管版。四線預設打包 `Swallow62-Riviera-road.glb`，搭配 R7、修肩衣身及 R6g。行駛車殼 1,221,604 bytes，SHA-256 為 `7a161232bcb54129f639265730b69d2072e47190629dc66a78a71bc166d2c4e2`。P3 保留供追溯，不隨遊戲打包。載入失敗時仍使用另一款 Riviera 62 A/r6 備援。驗收與對外發布分開。

## 0.12.2 公開封測

2026-12-17 Michael 同意四線共用海燕 62 P3 行駛車殼、R7 駕駛、修肩衣身與 R6g 副駕。新版取代成品內的 4F-R1 座艙。只收行駛精度輸出。角色由 Michael 指導、Julia 設計，使用 MPFB 核心資料（CC0）。保留 Three.js 與 meshoptimizer 的 MIT 聲明。核准用於既有公開封測，母檔、近景、參考圖與私人封存不隨附。
