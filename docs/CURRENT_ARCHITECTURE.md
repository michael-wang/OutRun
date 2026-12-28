# 遊戲架構與修改入口

## 暮潮線與對手車資料

[主程式](../src/main.ts)負責每局的生命週期與更新順序。[畫面和手把選單](../src/coast-screen.ts)、[駕駛報告](../src/coast-report.ts)、[車輪接地](../src/coast-wheel-grounding.ts)與[場景查詢](../src/coast-scene-queries.ts)分開維護。重開一局時要讀取當下的駕駛狀態，避免使用上局的資料。

暮潮線與城際線共用的對手車仍以原始模型資料為準。[建置工具](../scripts/rival-mesh-pack.ts)按原有三角形次序將座標和法線存成 Float32，逐件壓縮後留在原分包。[讀取程式](../src/rival-mesh-reader.ts)還原成兩個陣列視圖，不新增網路請求。開發伺服器直接使用原始資料，調整模型時也要在建置版核對。

## 起跑音效與幀率 · v0.12.73

四線從選單進入時，由[短期 Worker](../src/arcade/prepare-tire-roll.ts)依當局 AudioContext 的取樣率合成柏油、水泥、碎石與接縫聲，和場景載入並行。樣本只交給同一個音訊環境一次，寫入播放緩衝區後釋放暫存。中止、失敗或逾時會終止 Worker。若沒有可用的背景樣本，建立聲部時沿用同一套合成器。

回帆線在通知外層就緒前接好音效，暮潮線在開放起跑前完成，城際線和野脊線沿用原本的起跑前準備時機。音樂和賽事仍等玩家起跑。載入不等待瀏覽器授權播放，程式自動聚焦不占用輸入時的重試機會。

右下角的 [FPS](../src/runtime-readout.ts) 由外層頁面統一計算。載入狀態或頁面可見性切換時清空未滿的區間，約 850 毫秒後顯示新讀值。起跑時保留慢幀與原有警示。分析第一腳油門仍需核對逐幀間隔與主執行緒長工作。

## 暫停混音 · v0.12.57

四線共用 [PauseAudio](../src/arcade/pause-audio.ts)。每局沿用賽道的 AudioContext，回帆線以單一媒體元素串流，另三線沿用 raceScore 的循環音源。玩家音量與曲目平衡在前，暫停增益和低通在後。低通開至取樣率一半即全通，濾波不可用時保留音量過渡。獨立的駕駛音效增益在淡出後才清理聲部。

暫停選單保留播放時鐘。失焦、背景、pagehide 及音訊中斷優先取消試聽並停止播放。返回前景只恢復暫停混音，車輛等待玩家操作。試聽面板限 Vite 開發模式或明確帶 `VITE_PAUSE_MUSIC_LAB=1` 的本機驗收建置，獨立使用 `outrun.pauseMusic.v1`，一般建置忽略此存檔。

遊戲由 TypeScript、JavaScript 與 Three.js 組成。從[賽道清單](../src/racing-stages.ts)追到實際入口。開發版試駕、正式建置與發布批准是三件獨立的事。

| 需求 | 從這裡追到實作 |
| --- | --- |
| 操作、車輛、比賽、恢復 | [共用玩法契約](core-race-mechanics.md)、[車輛](../src/car.ts)、[比賽恢復](../src/race-recovery.ts)、[交通](../src/race-traffic-world.ts) |
| 海濱公路 | [主程式](../src/main.ts)與[場景資料](../content/README.md)。[共用道路取樣](../src/content/coast-worker-road.ts)提供主執行緒及 [Worker](../src/road-worker.ts)一致的走線。[串流](../src/streamed-scene.ts)負責場景就緒與切換。 |
| 城際快線 | [駕駛入口](../src/city/drive.mjs)、[路線](../src/city/route.mjs)、[街區](../src/city/districts.mjs) |
| 野脊線 | 選單 ID 為 `canyon`。[駕駛入口](../src/wild-ridge-h1/race.ts)、[12 公里賽事](route/wild-ridge-race.md)與[預設載入方式](WILD_RIDGE_STREAMING_DEFAULTS.md)。[落石與鹿群](route/wild-ridge-race.md#舊線退役與事件重用)供選址使用，賽事預設未載入。 |
| 回帆線 | [選單入口](../src/racing-stages.ts)由[主頁](../src/homeward/host.ts)嵌入同源試駕頁。主頁持有全螢幕、橫向鎖定、載入畫面和版本讀值，試駕頁保有獨立的 WebGL 生命週期。離開時卸載試駕頁，重試只重建該頁。[D12 地圖](../content/homeward-d12/README.md)和四線共用人車由 [Vite](../vite.config.ts)校驗。地圖依發行版號載入，成品包含回帆線入口和離線快取。 |

## 四線人車與離線復原

[海燕 62 P3 與 R7、R12 行駛模型](../content/homeward-d12/README.md)安裝在共用底盤。車對車碰撞使用車殼尺寸，海濱路邊接觸使用安裝外觀前的整車包圍盒。[車身與輪軸測試](../tests/option-b-car.unit.ts)分別固定這兩組數值。

[載入器](../src/homeward/d12/load.js)校驗失敗會以相同版本、`plain=1` 與 `cache: reload` 重試一次。[Service Worker](../public/sw.js) 依建置清單辨認這四份模型，強制重試時略過快取，長度與 SHA-256 都正確才回填原鍵。一般命中仍直接回傳。離線或重試失敗時，Riviera 62 A/r6 車殼與輪圈保留在預快取，底盤內建的乘員仍可用。四個舊版獨立乘客與髮型檔不再預抓。

## 已退役的入口與素材（2026-12-17）

早期單線入口用橫、直兩張啟動圖等待海岸道路就緒，再按「開始駕駛」。四線版改用街機標題、選線、各線載入圖和油門起跑。原有道路失敗保護與版本顯示由入口測試驗證。舊啟動圖、過渡版載入圖和 4F-R1 座艙可查 v0.12.1，不再打包。舊車殼與對應乘員仍供模型載入失敗時復原。

## 邊界

賽道決定地形、線形、路面、場景和事件。遊戲層負責操作、賽事和車流。引擎提供幾何、渲染、碰撞和資源管理能力。修改單一場景時先找其原始資料，避免把賽道特例塞進共用車控。跨線共用的能力可以從具體需求提取，無需為尚未決定的玩法預設框架。

## 改動前要知道的事

- [ADR-009](ADR_009_BOUNDED_STAGES_SCENE_PIPELINE.md)規定道路安全、世界連續性及資源邊界。可依各線空間關係選擇方法。回帆線現有 400 m 空間網格是其中一種實作。
- [ADR-010](ADR_010_STAGE_DATA_FORMATS.md)分開創作資料和執行格式。先量測代表性密度下的成本，再決定是否改格式。
- 改變入口時同步檢查建置、離線快取、退出與重開、[測試範圍](../tests/AGENTS.md)及[發布手冊](BETA_RELEASE_RUNBOOK.md)。發布包只包含已獲准內容。
