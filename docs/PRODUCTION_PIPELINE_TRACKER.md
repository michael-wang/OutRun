# 製作紀錄索引

## v0.13.14 · 棒球小巴 · 山腳路與球場停靠

[少棒接送](route/Homeward-Town-R1.md#v01314-山腳路與球場停靠)修正山腳路與附近街廓四座大樓離地，沿途加入紅瓦三合院、透天厝、樟樹和稻田。球場與校門共用街機停靠標籤與黃框。待 Michael 本機試駕，未發布。

## v0.13.13 · 棒球小巴 · 本機配樂候選

[回帆線少棒接送](route/Homeward-Town-R1.md#v01313-棒球小巴)上車漸入〈Good Jobs〉，球場停妥轉入〈Cheerleaders〉。配音與消音嗶聲共用一次降音，保留雙層 V 形指標。[音源與混音紀錄](releases/baseball-music.md)列出 Michael 提供的長版剪輯和重建方法。待 Michael 試駕，未發布。

## v0.13.11 · 棒球小巴 · 封測候選

[回帆線少棒接送](route/Homeward-Town-R1.md#v01311-棒球小巴)進入主選單。校門新增上車旗標，球員背包帶球棒，球場補上接球換手與跨步傳球。四段遊戲混音已獲准封測使用。待 Michael 驗收及放行，現有封測未變更。

## v0.13.9 · 少棒隊的敬禮 · 本機候選

[R1 接送演出](route/Homeward-Town-R1.md#v0139-少棒隊的敬禮)涵蓋上下車、街坊、球場集合與傳接球，另備[球場進站](http://127.0.0.1:4430/src/homeward/?town=practice&stop=park)及[試駕紀錄](http://127.0.0.1:4430/test-results/evidence/town-salute/)。待 Michael 看構圖與實際體驗，未發布。

## v0.13.8 · 海風號與機車追逐 · 本機候選

Michael 肯定阿北事件的喜劇效果。[R1 海風號](route/Homeward-Town-R1.md#v0138-海風號)改用橘白復古九人座。接送沿途的機車騎士均可追車，一次一位。第二次碰撞保留原摔車，不打斷對話。未發布。

## v0.13.7 · 海風少棒九人座 · 本機候選

[R1 薄荷號](route/Homeward-Town-R1.md#v0137-薄荷號)接替一般接送和阿北事件的小巴。教練與 8 位小球員共 9 人。保留 Easy 手感，車身、輪胎、接觸範圍與駕駛窗採用新尺寸。待 Michael 試駕，未發布。

## v0.13.6 · 少棒接送故事事件 · 本機候選

[《阿北，你的機車咧？》](route/Homeward-Town-R1.md#v0136-故事事件試駕)提供文具店街起點、後視鏡和可追上小巴的騎士。阿北與教練為本機試配，小球員暫用繁中字幕。待 Michael 親自試撞，未發布。

## v0.13.5 · 回帆線少棒接送 R1 · 本機 H1 候選

Michael 試過 v0.13.4 後肯定小巴手感。[R1 少棒接送](route/Homeward-Town-R1.md)加入街區混合車流，住宅街三線、山腳路四線，進球場前收回三線。待 Michael 試駕超車、併線和下車站視野。僅限本機，親友封測維持原版。

## v0.12.112 · 四線親友封測 · 2026-12-30

[封測範圍與回復點](releases/driving-0.12.112.md)。整合回帆線必要資產重試、回帆與城際暖機、野脊線一般模式的霧中尾燈與車窗。保留 .111 的對向車避讓與四線遠近銜接。後續微調野脊線高速彎路肩與鄰接地形。實測紀錄在本機 `test-results/evidence/beta112/`。

## v0.12.111 · 野脊線對向車 · 2026-12-30

本機 dev。海燕計時賽與小橘漫遊共用[近距離閃避](route/wild-ridge-race.md#實作和回退)。PC 模擬手把從果園出發，對向第一輛車開始閃避的車頭淨距分別由 170、167 公尺降到 49、34 公尺。詳見本機 `test-results/evidence/scope-1230/README.md`。避開宿敵實驗用過的版號，未併入對話模式，未發布。

## v0.12.108 · 場景遠近銜接 · 2026-12-30

本機 dev。處理回帆線樹林和岸岩、城際線港灣大橋對岸樓群、暮潮線椰林和岸石、野脊線溪床石塊的突然變化。沿用原視距和批次。[逐線檢查位置](route/README.md#場景遠近銜接)與 PC、Pixel 8 的本機量測見 `test-results/evidence/scenery-lod-1230/README.md`。

## v0.12.107 · RIVAL 遠近銜接 · 2026-12-29

本機 dev。暮潮線、城際線對齊手機遠近車身的材質，平順處理對手入鏡。兩線與野脊線的車名牌分別漸顯。回帆線維持原設計。[四線機制](route/README.md#rival-遠近銜接)與本機對照紀錄 `test-results/evidence/rival-lod-1229/README.md`。

## v0.12.106 · 城際線遠車入鏡 · 2026-12-29

本機 dev。核對[四線民車銜接](route/README.md#民車遠近銜接)，只有城際線需要調整遠車入鏡。沿用原本 610 m 上限，距離縮到 510 m 時恢復原材質。港灣大橋定點對照與 PC、Pixel 8 短程量測見本機 `test-results/evidence/traffic-lod-1229/README.md`。

## v0.12.105 · 回帆線民車遠近銜接 · 2026-12-29

本機 dev。[公車、廂型車與機車](route/homeward.md)維持遠景繪製預算。三輛公車同鏡位比較，遠近模型的像素差異降低 60–66%。1.20–1.70 km 自動試跑各版兩趟，桌機平均皆為 60 FPS，Pixel 8 真機由 56.4 到 56.7 FPS。短段對照與量測限制見本機 `test-results/evidence/fleet-lod-1229/README.md`。

## v0.12.104 · 更新流量、起跑與素材整理 · 2026-12-29

本機 dev。合併兩套行駛素材包裝清單，修復換版時舊分頁讀錯模型的問題，回帆線四份地圖可驗證後沿用。[架構與驗證方式](CURRENT_ARCHITECTURE.md#共用分包與離線更新--dev)記錄更新條件。模擬只換版號時，50 份 JS 中異動數由 31 降至 0。[工具實測](DEVELOPMENT_TOOL_TRIALS.md)記錄三張城際線圖集無損減少 1,352,887 bytes 和 R8 零權重索引修復。

PC Chrome 各開三次新瀏覽器，野脊線首次踩油門後約 3.8 秒內，最長幀間隔中位數從 340 降到 89.5 ms。載入時間中位數為 3.58 與 3.62 秒。四線兩車測到起步和轉向，未跑完全程。手機僅模擬視窗，待 Pixel 8 驗證。詳見本機 `test-results/evidence/dev-maint-1229/README.md`。未發布。

## v0.12.103 · 駕駛手部 R8 · 2026-12-29

Michael 同意 R8 併入 dev，並要求修順手腕。兩台車共用新握姿，分開校正左臂靠門的位置。[衣身與動作來源、重建和回退](../content/homeward-d12/README.md)記錄這次的腕部修正。保留 R7 頭部和 R12 副駕。PC 已從四線選單各跑兩車起步與轉向。髮絲風動仍是獨立本機試驗，未併入 dev。未發布。

## 野脊線 A5 退役與測試整理 · 2026-12-28

Michael 確定採用 12 km 野脊線。[落石與鹿群](route/wild-ridge-race.md#舊線退役與事件重用)已在新版道路做模擬，可供之後選址。已移除舊地圖與分區載入。Julia 複核了[測試取捨原則](../tests/AGENTS.md)，保留賽事、操作、道路安全、恢復與發行隔離。此次為本機維護，未改變既有試駕驗收結論，未發布。

## 野脊線 v0.12.102 路肩與霧燈複驗

本機 dev 試駕，待 Michael 複驗。上版路肩與霧中對向燈光未通過試駕。[九處高速彎外側換面、逐輪聲光回饋、擦欄回打與杉林對向車燈](route/wild-ridge-race.md)已調整。[共用路肩規則](core-race-mechanics.md#共用路肩)適用所有賽道。

**v0.12.60 本機候選**　[回帆線雨天濺水](route/homeward.md)依輪胎接地位置、轉向與積水量排水，高速通過深水時偶有鏡頭水滴。已用 Pixel 8 分段實測並由 Judy 複審，影片與畫面比較見本機 `test-results/evidence/rain060/`。待 Michael 試玩，親友封測維持 v0.12.54。

**v0.12.59 本機 dev**　Michael 驗收[女主角 R12](../content/homeward-d12/README.md)，四線副駕行駛模型由 R6g 升級為 R12。Pixel 8 已從選單實跑四線起跑，另分段驗證回帆線上橋撥髮和進港回望。測試範圍與原始紀錄見本機 `test-results/evidence/r12-059/`。親友封測維持 v0.12.54。

**v0.12.58 本機候選**　Michael 回傳試聽設定，四線共用的[暫停音量](core-race-mechanics.md)改為玩家音樂音量的 60%。其餘參數不變，親友封測維持 v0.12.54。

**v0.12.57 本機候選**　[四線暫停混音](CURRENT_ARCHITECTURE.md) 與開發用音樂調教。Judy 獨立複審，修正按鈕攔截、失焦競態及重跑舊曲尾音。測試證據見 `test-results/evidence/music057/`。待 Michael 試聽，親友封測維持 v0.12.54。

**v0.12.56 本機候選**　[回帆線路肩](route/homeward.md) 區分彎外救車及探索草地。碎石、泥地、乾草及沙地依照滑出位置調整。一般選單隱藏路肩驗收工具，保留原調教數值及傾斜設定。證據見 `test-results/evidence/shoulder056/`。未推送或發布，親友封測維持 v0.12.54。

**v0.12.55 本機候選**　[回帆線路肩](route/homeward.md) 新增草地等六處可駛入路肩，重做黃土、落葉與材質音效，提供 15 個試駕點、調教及診斷。Codex 已完成四線原速回歸與 Pixel 8 分段測試，Judy 複審後已修正外彎里程與落葉音量。證據見 `test-results/evidence/shoulder055/`。待 Michael 試駕及回傳設定，v0.12.54 仍為親友封測版。

**v0.12.53 本機候選**　[回帆線後五段](route/homeward.md) 接續車站與大橋成果，完成風口庄、風車嶺、石門灣及浪切彎、飛鳶灘與白燈港的場景收尾。已保留 [來源及烘焙紀錄](ASSETS.md)。本機自驗見 `test-results/evidence/island053/`，待 Michael 最終試駕，未推送或發布。

現行工作以 [專案憲章](../AGENTS.md) 及 Michael 當次授權為準。各項驗收記在對應文件。舊派工、排程、能力評級、修正上限與角色接力規則已停止適用。

| 查詢 | 紀錄與適用範圍 |
| --- | --- |
| [v0.12.44 四線手機追車鏡頭](route/homeward.md#v01244手機遠距辨識採用) | Michael 通過回帆線 v0.12.43 三項改善，手機版預設全開。前三線只沿用手機鏡頭，待試駕。dev 未發布。見 `test-results/evidence/chase044/`。 |
| [v0.12.43 回帆線行車燈與燈塔](route/homeward.md#v01243行車燈與燈塔試駕) | dev 本機手機試駕，強化民車與隼 GT 常亮燈、危險反光，校正燈塔光暈。Michael 已通過三項改善，未發布。見 `test-results/evidence/lamps043/`。 |
| [v0.12.42 回帆線手機遠距辨識](route/homeward.md#v01242手機遠距辨識試駕) | dev 本機比較版，車輛視覺、手機追車鏡頭、危險感知可獨立切換。待 Michael 試駕，未發布。見 `test-results/evidence/sight041/`。 |
| [v0.12.40 傾斜操控復訊](core-race-mechanics.md#手機傾斜調校) | 本機 dev 試玩。換線沿用傾斜與校正值，油門按住時可恢復轉向。依 Michael 指示先驗回帆線，未發布。見 `test-results/evidence/tilt040/README.md`。 |
| [v0.12.39 傾斜轉向與雙手踏板](core-race-mechanics.md#手機傾斜調校) | 本機 dev 試玩，保留 T1 與 75% 補償。四線加入自動感測、左右分踩與雙手橫握提示，待 Michael 試駕，未發布。驗證見 `test-results/evidence/dual039/README.md`。 |
| [v0.12.38 畫面水平補償](core-race-mechanics.md#手機傾斜調校) | 本機 dev 試玩，沿用 T1，四線共用 0–100% 補償與截圖總覽。初值 100%，待 Michael 真機試駕決定，未發布。驗證見 `test-results/evidence/level038/README.md`。 |
| [v0.12.37 手機傾斜調校](core-race-mechanics.md#手機傾斜調校) | 本機 dev 試玩，四線共用 T1 曲線、正中校正與單頁截圖總覽。節點與平滑初值待 Michael 試駕，尚未定案或發布。驗證範圍見 `test-results/evidence/tilt037/README.md`。 |
| 賽道 | [回帆線](route/homeward.md)本機灰模與全線美術 07 已通過。其他路線見[賽道索引](route/README.md)。 |
| 發布 | [v0.12.0 候選證據](releases/beta-evidence.json)只適用該版本。另見[交付與發布](BETA_RELEASE_RUNBOOK.md)。 |
| 車輛 | 原創 [Riviera 62 A/r6](../art/source/vehicles/riviera62/README.md) 通過驗收。保留 [Option B](OPTION_B_G4.md) 的本機限制。 |
| 角色與素材 | [設計紀錄](COAST_HEROINE_FINAL_PRODUCTION.md)、[資產保管](ASSET_SOURCE_CUSTODY.md)、[來源與權利](ASSETS.md)分開查證。設計認可、可還原性與公開許可是不同決定。 |

## 沿革

[2026 年 11 月製作記錄原文](https://github.com/michael-wang/OutRun/blob/462e964f2c3957f48b55a94f77741888c4940693/docs/PRODUCTION_PIPELINE_TRACKER.md)保留 P0、車體與墾丁試作的選擇、失敗原因、驗收和 Issue 連結。當時的[任務模板](TASK_CONTRACTS.md)僅供理解舊試驗。
