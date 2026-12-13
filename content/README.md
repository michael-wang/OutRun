# 賽道資料對照

各線入口見[架構](../docs/CURRENT_ARCHITECTURE.md)。下列欄位及工具專屬海濱公路，其他線可選用不同的資料格式。

## 海濱公路（coast）

現役路線的長度與起點讀自 [road.json](stages/coast/road.json)。目前起點站號 350 m，全長 9,800 m，終點站號 10,150 m。玩家里程從起點算起。舊資料中標為「absolute HUD metres」的座標使用絕對站號，勿與畫面公里、場景局部距離或世界弧長混用。

| 原始資料 | 責任 |
| --- | --- |
| [stage](stages/coast/stage.json)、[road](stages/coast/road.json) | 身分、種子、起始條件，以及彎道、高程、橫坡和車道 |
| [onboarding](stages/coast/onboarding.json) | 交通引入、教學與事故區間 |
| [catalog](prefabs/catalog.json)、[packages](scenery/packages.json) | 可重用模型與局部擺放。模型本身不綁路線里程 |
| [scenic-layout](stages/coast/scenic-layout.json) | 景點位置、朝向與偏移。偏航相對道路、單位為弧度 |
| [effects](stages/coast/effects.json) | 海況、植被、花草、風、日照、霧和陰影預算 |

[場景編譯器](../scripts/build-scenic-layout.mjs)產生 [scene](stages/coast/scene.json) 靜態擺放與 [direction](stages/coast/direction.json) 的景點站號。其餘章節與描述仍由 direction 維護。見[套件契約](../docs/COAST_PORTABLE_SITES.md)與[編輯指引](AGENTS.md)。移動套件不會自動移動海岸、地形、碰撞或另行實作的造景。

## 效果與地形

[效果驗證器](../src/content/coast-effects.ts)限制海面 FFT、花草密度與數量、陰影尺寸及手機預設。移動裝置保留投射陰影替代方案，調高成本前須有真機證據。診斷開關不改寫場景設定。

[共享風場](../src/coast-wind.ts)提供世界 XZ 方向、風速與陣風，作物材質及粒子應一致。`ocean.windSpeed` 控制海浪，`heroWaves` 控制作物視覺波形，兩者均不改變真實風速。改動後確認起跑煙霧層次、不同車輛的煙流與行進中可辨的田野波動。
