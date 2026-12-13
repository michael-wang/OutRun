# 極速漫遊 · OutRun

給親友玩的原創 Three.js／TypeScript 街機賽車。每條賽道都經過設計與試駕，讓玩家高速過彎，也有時間看清一路經過的地方。

## 在本機試駕

使用 Node.js 22 和鎖檔執行 `npm ci`，再以 `npm run dev` 啟動。開啟 Vite 顯示的網址，從主選單出發。鍵盤、標準手把與觸控均有操作入口。

| 主選單 | 現行入口與設計 |
| --- | --- |
| 海濱公路（暮潮線） | [海岸路線與場景](docs/route/stage-composition.md) |
| 城際快線（城際線） | [街區與港灣](src/city/drive.mjs) |
| 野脊線（試玩） | [山區與河谷](docs/WILD_RIDGE_STREAMING_DEFAULTS.md) |
| 回帆線（施工中） | [本機試駕與驗收](docs/route/homeward.md) |

回帆線使用 `npm run dev:homeward` 在本機烘焙地理資料並開啟試駕頁。烘焙完成後也可從開發版主選單進入。一般成品保留施工中選項，不含試駕世界。以[選單定義](src/racing-stages.ts)和候選實際入口判斷可玩範圍。

## 開發入口

- 先看[專案憲章](AGENTS.md)。依任務選讀[產品願景](docs/PRODUCT_VISION.md)、[美術原則](docs/ART_TECH_CO_DESIGN_PRINCIPLES.md)、[共用玩法](docs/core-race-mechanics.md)、[架構](docs/CURRENT_ARCHITECTURE.md)或[場景資料](content/README.md)。
- [驗證方式](tests/AGENTS.md)取決於變更影響。`npm run verify:dev` 提供本機整合檢查。素材另見[來源與授權](docs/ASSETS.md)。
- [開發儀表板](https://outrun-dev-dashboard.michael-wang879646.chatgpt.site/)記錄里程碑。日常工作在 dev。[已發布的遊戲](https://michael-wang.github.io/OutRun/)只反映獲准的成品，交付與發布依[手冊](docs/BETA_RELEASE_RUNBOOK.md)。
