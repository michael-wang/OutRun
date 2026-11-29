# 極速漫遊（OutRun）

原創 Three.js／TypeScript 街機賽車。現行開發版有兩條手工賽道：**暮潮線**的夕陽海岸與濕泥石路，以及**城際線**的舊城、港灣和終點嘉年華。兩條賽道共用 Easy 駕駛、對手／民車與手機雙手操作；支援鍵盤、搖桿及觸控。

[目前公開版](https://michael-wang.github.io/OutRun/)不等於最新開發版。日常開發在 `dev`；`main` 僅供經批准的對外發布。

## 本機開發

```powershell
npm ci
npm run dev
```

打開 Vite 印出的本機網址，從主選單選擇賽道。無私有 Option B 車體時會顯示回退提示；只有獲授權的本機預覽可以依 [Option B 規則](docs/OPTION_B_G4.md) 使用該車模。不得散布私人預覽、未清權車模或來源檔。

- `npm run verify:dev`：場景資料、建置及單元測試；私人候選依 Option B 文件配置。
- `npm run test:p0`：路面、載入與可玩性放行項目。P0 失敗不得發布。
- `npm run test:p1`：嚴重賽事問題，須報告並由專案擁有者決定。
- 自動測試產生的截圖、影片和量測輸出放到忽略的 `test-results/evidence/`，不可當成正式驗收。

## 文件與發布

- [架構](docs/CURRENT_ARCHITECTURE.md)、[有限舞台資源與串流](docs/ADR_009_BOUNDED_STAGES_SCENE_PIPELINE.md)
- [製作流程](docs/PRODUCTION_PIPELINE_TRACKER.md)、[研究與製作任務契約](docs/TASK_CONTRACTS.md)
- [工作樹與證據整理](docs/REPO_HYGIENE.md)、[封測／公測／正式發布手冊](docs/BETA_RELEASE_RUNBOOK.md)、[協作規則](AGENTS.md)

普通 `dev` 推送不會部署；需要額外驗證時可使用手動 Dev checks。私人試玩與內容整合都不構成發布批准。只有專案擁有者另行批准同一候選後，才可走 `main` 的對外發布流程。
