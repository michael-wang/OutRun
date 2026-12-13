# 場景資料

保護已驗收的走線、視線與駕駛體驗。先確認所改賽道的原始資料、單位和生成方向。視覺、物理與 Worker 對同一位置的解讀必須一致。生成結果從來源重建。

資源是否保留要看可見性、遊戲需求、再用時間與重載成本。維持道路可用、世界連續與記憶體有界。依 [ADR-009](../docs/ADR_009_BOUNDED_STAGES_SCENE_PIPELINE.md) 評估受影響場景。

## 僅適用海濱公路

- [資料對照](README.md)列出站號、原始檔與投影。修改 scenic-layout 或 packages 後執行 `npm run scenic:build`，推送前跑 `npm run scenic:check` 和 `npm run scenic:test`。勿手改產生的座標。
- 保留道路取樣、地形貼合、碰撞和資源釋放契約。移動套件時另查岸線、道路安全和非套件物件。
- 效果參數與手機上限見 `stages/coast/effects.json` 和 `src/content/coast-effects.ts`。維持已驗收的行動陰影設定、海面 FFT 與植被預算。區分共享風場、海浪激發與作物視覺波速。
