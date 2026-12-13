# 工作範圍與交付

日常任務依[專案憲章](../AGENTS.md)。先辨明目標、保留項目、限制與如何驗證。授權範圍明確即可自行安排工作。交付說明實際改動、候選、驗證和未解風險。若有跨人交接，再補足必要的來源、依賴和重現方式。無須另建表單。

## 舊車體試驗工具

[範例](../asset-pipeline/riviera62-task.example.json)及 [P0-4 規格原文](https://github.com/michael-wang/OutRun/blob/462e964f2c3957f48b55a94f77741888c4940693/docs/TASK_CONTRACTS.md)保留重現能力。只有重現該試驗才需要原有格式、角色欄位及修正次數。工具不授予製作、發布或使用素材的權利。

- `node scripts/check-task-contract.mjs asset-pipeline/riviera62-task.example.json` 檢查範例與來源一致性。`--production` 與 `--correction` 分別驗證當時的製作和更正資料。
- `node --test scripts/test-task-contract.mjs` 重跑工具本身的測試。紀錄格式與檔案校驗不能證明真人驗收、母檔可編輯、授權或裝置效能。
