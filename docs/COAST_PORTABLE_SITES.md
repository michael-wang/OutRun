# 海濱公路 · 靜態景點配置

[資料對照](../content/README.md)說明來源與生成方向。這套工具只處理靜態 GLB 和景點站號。

1. [catalog](../content/prefabs/catalog.json)登記可重用模型。[packages](../content/scenery/packages.json)按模型 ID 組合成局部套件，成員以 `forwardM`、`rightM`、`yaw`、`scale` 及 `heightOffset` 表示偏移、旋轉和大小。
2. [scenic-layout](../content/stages/coast/scenic-layout.json)設定套件落點與方向。`heroAnchors` 依 ID 連到 direction 的景點，站號須彼此不同，限 `road.startDistance` 到終點前。編譯器會旋轉偏移，轉成道路站號與向右偏移，依里程排序。
3. 編輯後依 [content 指引](../content/AGENTS.md)重新生成、比對並執行移動測試。應能移動景點而保持模型路徑、ID 與套件成員不變。保留 `replaces` 所指定的舊物件抑制關係，避免移動後產生重複物件。

實際移動前核對[現役路線](route/stage-composition.md)。地形、海岸水線、直接由程式製作的造景、碰撞、事故與 AI 並不跟著靜態套件改變。移動後以追車畫面檢查視線、貼地、岸線及彎道可讀性。
