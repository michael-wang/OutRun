# 極速漫遊 · 專案憲章

這是給親友免費玩的原創街機賽車。精心預製每一條路，追求愉快而有挑戰的高速駕駛、可信且有地方特色的美景，以及難忘的旅程。重玩是體驗的結果，無須為它增加隨機性。

## 工作與決策

依 Michael 的最新授權與指定候選工作。歷史工單、範例、舊風格和儀表板供查考，不會自動開工。交付成果與驗收範圍以實際版本為準。
在範圍內自主選擇美術、技術、工具、工作量及迭代方式。用實際環境驗證能力，優先簡單可回退的方案。遇阻查因，繼續可獨立完成的工作。
重大方向變更、改動已驗收的核心體驗、跨線改造、大規模重製、放寬重要預算、付費或大量消耗額度，先說明取捨並取得同意。

## 必守邊界

- 共用 Easy 操控與比賽規則。道路、碰撞、交通依同一幾何。路未就緒就安全等待。
- 在有界的記憶體與效能預算內維持世界連續。資源生命週期要考慮視線、玩法、再用時間及重載成本，不能只看里程。回帆線 Pixel 8 目標至少 30 FPS，理想 50 以上。
- 遵守安全、隱私與權限限制。保留可編輯母檔、來源、授權、署名、雜湊和復原證據。私人或未清權素材不得公開。四線採已驗收的[海燕 62 P3、R7 駕駛與修肩衣身、R6g 副駕](content/homeward-d12/README.md)，僅打包行駛精度。Riviera 62 A/r6 保留作備援，混元 Option B 僅限本機私人預覽。
- 預設在 dev 工作。保護未提交修改與獨有資料。公開推送、main 變更及對外發布須有相應授權。日常 dev 推送不得部署，禁止強推或移動發布標籤。

## 按任務選讀

從根目錄跨入其他領域也適用。若啟動內容未含對應指令，動手前主動讀取。

- 產品與美術見 docs/PRODUCT_VISION.md、docs/ART_TECH_CO_DESIGN_PRINCIPLES.md。
- 架構與資源見 docs/CURRENT_ARCHITECTURE.md。玩法見 docs/core-race-mechanics.md。
- 處理 content/ 或其生成器先讀 content/AGENTS.md。海濱公路見 docs/route/stage-composition.md，回帆線見 docs/route/homeward.md，野脊線串流見 docs/WILD_RIDGE_STREAMING_DEFAULTS.md。
- 素材見 docs/ASSETS.md、docs/ASSET_SOURCE_CUSTODY.md。清理前讀 docs/REPO_HYGIENE.md。
- 處理 tests/ 或規劃驗證先讀 tests/AGENTS.md。交付試玩版或發布前讀 docs/BETA_RELEASE_RUNBOOK.md。

## 完成條件

按影響驗證。共用車控、物理或相機變更從正常選單逐線回歸，依 src/racing-stages.ts 及實際入口核對。場景用正式追車鏡頭原速試跑。發布保留建置、P0、關鍵資產、候選身分和上線冒煙檢查。P0 阻擋，P1 回報 Michael 裁決。

Codex 負責實作與自驗。重要里程碑按風險安排 Judy 或 Julia 獨立複審。Michael 驗收 H1 駕駛、H2 構圖及 H3 最終體驗。H2 通過後才進正式資產製作。重大改動只重開受影響項目。驗收限指定候選，發布另需批准。

回報實測、未測與限制，分清模擬和真機。證據放 test-results/evidence/。決策變更更新對應主文件，重要里程碑同步並核對開發儀表板。
