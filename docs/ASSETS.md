# 素材來源與使用範圍

## 棒球小巴配樂

v0.13.13 採用 Michael 提供的 Anonyment〈Good Jobs〉及〈Cheerleaders〉。原始下載檔留在本機，僅封裝遊戲用 HWM1。見[來源、授權依據、重建與 SHA-256](releases/baseball-music.md)及[遊戲署名](../public/music-credits.html)。

## 野脊線行車配樂

2026-12-24，v0.12.99 本機開發版。Michael 自行下載並提供下列 OpenTracks 錄音。原始 MP3 由 Michael 本機保留，禁止放進公開庫、建置或試聽下載包。曲目與連結見[遊戲署名頁](../public/music-credits.html)。

| 用途 | 曲目與作者 | 原始長度 | 增益 | 取用至 |
| --- | --- | ---: | ---: | ---: |
| 海燕 62 | [In Pursuit](https://opentracks.com/zh-tw/bgm/detail/23191) ／ Anonyment | 195.014 秒 | −5.4 dB | 192.9 秒 |
| 小橘前段 | [Mountain Roads](https://opentracks.com/zh-tw/bgm/detail/18834) ／ のる | 137.656 秒 | −1.9 dB | 133.9 秒 |
| 小橘後段 | [風とドライブ・ウェイ](https://opentracks.com/zh-tw/bgm/detail/22035) ／ のる | 164.007 秒 | 0 dB | 161.2 秒 |

[遊戲使用規範](https://opentracks.com/help/articles/game_trpg/)及[音源授權](https://opentracks.com/help/articles/license/)允許瀏覽器遊戲背景音樂、遊戲實況與介紹影片，以及為遊戲轉檔、調整音量、裁切、循環和淡入淡出。不得另外散布音源、發行原聲帶或登記為自己的 Content ID。[Anonyment](https://opentracks.com/creator/detail/23) 希望使用者署名，[のる](https://opentracks.com/creator/detail/432) 依平台規則使用。遊戲內請玩家遵守禁止抽取及另用的規定，發現違規應要求停止與移除。

使用 Node 22 與 FFmpeg 執行 `node scripts/wild-ridge/pack-music.mjs "<原始 MP3 資料夾>"`。[封裝器](../scripts/wild-ridge/pack-music.mjs)核對三份原檔 SHA-256，縮短尾端靜音，以 44.1 kHz 立體聲、160 kbps 轉成每車一份 HWM1 遊戲資料。HWM1 是格式轉換，無法保證防止擷取。遊戲程式的授權不涵蓋音源。

| 遊戲資料 | bytes | SHA-256 |
| --- | ---: | --- |
| wild-ridge-music/swallow.hwm | 3,855,036 | `0e6958f77b7cd672c0484e7a0243c31ed103a8f66b446fcac77c3c421b572946` |
| wild-ridge-music/mandarin.hwm | 5,895,772 | `77caef56e4454f226dd56115c5d4311dde71ad6e8fdd24748ca77905e40dc147` |

## 回帆線雙車完賽曲

海燕 62 選用 [OtoLogic〈気分一新〉](https://otologic.jp/free/jing/long1.html) 音軌 1，試聽代號 A「海風搖滾」。依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，保留原音檔，遊戲在過線 55 ms 後播放，音樂設為 50% 時增益 −7.3 dB。[原檔](../src/assets/music/kibun-issin-1.mp3)為 240,950 bytes，SHA-256 為 `8c5ac4ecce4b569e0f5b419de2acc88bcec7dbaec29c691167b1065346ce9a00`。

小橘指定 [のる（Noru）〈明日へのファンファーレ〉](https://opentracks.com/zh-tw/bgm/detail/22159)，音軌 1。沿用 [OpenTracks 遊戲規範](https://opentracks.com/zh-tw/help/articles/game_trpg/)和[原行車配樂](releases/homeward-0.12.54.md)的 HWM1 封裝。官方原始 MP3 留在本機。執行 `node scripts/homeward/pack-fanfare.mjs "<原始 MP3 路徑>"`，以 FFmpeg 和 ffprobe 量測響度、調整音量和首尾，再將遊戲檔寫入 `public/runtime/homeward-music/mandarin-finish.hwm`。沒有有效封裝時使用行車曲淡出。兩車署名與各自授權見[音樂製作](../public/music-credits.html)。

小橘原檔 354,063 bytes，SHA-256 為 `f1a03eb3a980fcc5454aec537770240b07a4e10c86343737b7c29134aa8499f4`。音軌長約 16.33 秒，響度 −11.5 LUFS，封裝前調低 2.7 dB，過線 350 ms 後起播。HWM1 成品 387,861 bytes，SHA-256 為 `acf8829d23ccb8fa1d3c7e6c29ad060abbeb5b2a7bdac68d710ed2f5958b45f6`。

## 四線副駕 R12 · v0.12.59

Michael 驗收 R12，授權整合至本機 dev。沿用 Julia 與團隊的 `art-prototype/character-lab-r6g/SeaBreeze-R6e.blend` 和專案的 Phase 1B 設計。Codex 製作的私人成果、烘焙步驟與來源清單保留在 `art-prototype/kinetics-face-r12/` 的 `Between-Waves.blend`、`README.md`、`manifest.json`。清單 SHA-256 為 `159bef40410494ccba4990598bfb0b5e935e0926c685e09668e0c1a990726e7e`。經核對的 `stage/r12.sea` 是唯一帶入[遊戲的 R12 模型](../content/homeward-d12/README.md)。

MPFB 核心資料採 CC0，外掛採 GPL-3.0-or-later。[Humanoit 工具](https://github.com/azakhary/humanoit/tree/7c9c8984a696cb7cc65d9bc0a5bf421b79cc6da4) 原創程式 © 2026 Avetis Zakharyan and Humanoit contributors，隨建置保留 [MIT 聲明](../content/homeward-d12/HUMANOIT-LICENSE.txt)。上游分項條款見本機 `art-prototype/kinetics-h1/humanoit/LICENSES.md`。原稿、母檔及角色衍生檔保留原有限制，對外發布須另行確認。

## 回帆線彎外路肩 · v0.12.56

更新原創程序地表 `src/homeward/shoulder-zones.ts`、`world.ts` 與 `scripts/homeward/settlement.ts`，梯田石牆依碰撞邊緣退讓。用 `node scripts/homeward/bake.mjs` 重建 `content/homeward-d12/` 中 atlas.json、journey.bin.gz、journey-land.bin.gz，校驗值見 sha256.json。far.bin.gz 維持原檔，無新外部來源。舊套件見 `d9a6416556f87500d5effd2ede94ee99bb549e1d`。地形、包圍盒與試駕證據見本機 `test-results/evidence/shoulder056/`。

## 回帆線路肩 · v0.12.55

路肩為專案原創的程序地表、粒子及 Web Audio 合成，無外來素材。母檔為 `src/homeward/shoulder-*.ts`、`network.ts`、`world.ts`、`sound.ts`。沿用 `node scripts/homeward/bake.mjs` 從同一份道路邊界烘焙，更新 `content/homeward-d12/` 內的 atlas.json、journey.bin.gz、journey-land.bin.gz，SHA-256 見該目錄 sha256.json。far.bin.gz 與行駛模型、音樂維持原檔。舊套件可從 `bab193dd9f3175538ef4f5c478f0656eec28306a` 還原。驗證保留於本機 `test-results/evidence/shoulder055/`。

## 回帆線離島與白燈港 · v0.12.53

專案原創程序模型與水面著色，沿用既有 Kit、山林材質與海面法線。可編輯母檔為 `scripts/homeward/island-life.ts`、`island.ts`、`land.ts`、`world.ts` 以及 `src/homeward/environment.ts`、`world.ts`。無新增外部素材或授權。靜態果菜貨車從本專案 `a2bddc1147545accff7bf25a52a6dadb1cfc8fff` 的 `src/homeward/kit.ts` 恢復至 `scripts/homeward/parked-pickup.ts`，避免新版車流生成器將舊的停放貨車烘成轎車。補回後可重現 v0.12.52 的四份場景檔。

以 `node scripts/homeward/bake.mjs` 產出到 `test-results/evidence/homeward-greybox/data/`。本次只更新 `content/homeward-d12/` 的 `atlas.json`、`journey.bin.gz` 和 `journey-land.bin.gz`，SHA-256 見同目錄 `sha256.json`。遠景 `far.bin.gz` 與原有行駛模型不變。可從 `d65d8a82c2c838acdf078fc51efa551574ad3a7c` 取回整套舊版。對照與驗證保存在本機 `test-results/evidence/island053/`。

取得或製作資產時，記下作者、來源、授權範圍、必要署名、可編輯母檔、匯出關係及雜湊。尊重第三方與私人權利。只有已明確獲准的素材可放進公開 repo 或發布成品。使用範圍或素材有實質改變時才重查相關限制。新素材需有穩定的執行路徑與合理的幾何、材質及記憶體成本，不依賴私人編輯器網址。

| 需要確認 | 查閱位置 |
| --- | --- |
| 車體與輪圈 | [原創 Riviera 62 A/r6](../art/source/vehicles/riviera62/README.md)是已驗收車體。混元 Option B 僅限[本機私人預覽](OPTION_B_G4.md)，原檔、參考圖和私人包不得對外散布。 |
| 乘客 | [造型設計決策](COAST_HEROINE_FINAL_PRODUCTION.md)、[R6d 來源保管](ASSET_SOURCE_CUSTODY.md)、[乘客聲音](../src/assets/passenger-audio.md)。設計核可不擴張來源公開範圍。 |
| 場景 | [海岸原創參考圖](../art/reference/coast/kenting-beach/README.md)、[第二版構圖](../art/reference/coast/kenting-beach-2/README.md)、[回帆線美術及來源](route/homeward.md)。第三方參考照片另計。 |
| 套件與第三方程式 | 以 [lockfile](../package-lock.json) 及隨附授權為準。保留 [Ultra Water](../src/ultra-water/THIRD_PARTY_NOTICES.md)、[發布聲明](../public/licenses/ULTRA-WATER.txt)、[農場素材](../public/assets/coast-farm/LICENSE.md)及 [vendor](../src/vendor/) 的來源與署名。 |

[來源保管](ASSET_SOURCE_CUSTODY.md)與[發布前檢查](BETA_RELEASE_RUNBOOK.md)各有範圍。`npm run assets:check` 與 `npm run assets:test` 驗證清單及相關測試，不能替代權利確認或原生檔還原。
