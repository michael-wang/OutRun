# 《極速漫遊》封測發布手冊

每次更新都照這份清單執行。**驗收遊戲、授權散布、實際部署是三個不同的決定。** 受邀者限定的封測仍會把瀏覽器可下載的素材交給第三方，不能拿私人預覽包當封測包。

## 本輪基準：v0.11.2（`564f8e6`）

- **已知通過：** Michael 已驗收兩條賽道的玩法／場景，此候選版納入兩條路線的手機前車提示及連續滑動油煞。這不等於最新候選已完成兩支手機全程實測。
- **待補證據：** 用實際擬發布的成品，記錄 Pixel 8、Xperia 10 VI、兩條賽道的冷載入、起跑卡頓與全程效能；逐項記錄 PWA。暮潮線先前有兩次明顯卡頓，應特別重跑泥石路／水窪，但尚不能認定為原因。已知候選基準的無私有旗標建置會觸發車模授權阻擋；任何對外頁面／包／標籤不得視為已發布。
- **遠端狀態不是候選狀態：** 發布前重新比對本地候選、`origin/dev`、`origin/main` 與現行站台；不要從本地版本號推論 GitHub 或封測站已更新。

## 1. 凍結候選與版號

- [ ] 確認目標是本機私人驗收、受邀外部封測，還是公開 Pages；確認公開範圍及執行發布的授權。若需要真正的受邀門禁，先確認服務能拒絕未受邀者；不公開網址不能代替權限控管。
- [ ] 記錄分支、完整 SHA、擬發布網址及上一個可用的部署／標籤。乾淨工作樹只包含預期提交，不含測試設定、私有模型、截圖或憑證。
- [ ] 每次遊戲更新進版號：修正用 patch、較大的功能／封測里程碑用 minor，例 `npm version patch --no-git-tag-version` 或 `npm version minor --no-git-tag-version`；已正確進版的候選不用再進一次。確認 `package.json` 與 `package-lock.json` 的兩處版號一致，執行 `npm run version:check -- <上一版有效的Git參照>`。確認 `vX.Y.Z` 未被不同提交使用，不移動舊標籤。

## 2. 授權與兩賽道車體

- [ ] 比對資產清單、來源、授權、territory、允許的散布方式與署名。先確認實際會進包的遊戲車、角色、音樂、貼圖／圖示，以及發布用截圖，留存可審核的依據。內部美術驗收不等於清權。
- [ ] Option B 是兩賽道核可的**外觀**，私人預覽以忽略的 `.local/option-b.glb` 及核准雜湊做完整性驗證（見 [Option B 私人預覽](OPTION_B_G4.md)）。啟動兩賽道確認同款車、兩個排氣噴火位置正常、不出現選車入口或回退警示。不用取消授權檢查、覆寫檔名／雜湊或把旗標加入發布流程。
- [ ] 若向外散布的車模權利未清楚，停在這裡。取得足以覆蓋實際受邀者／地區／下載與快取方式的書面權利，或請 Michael 核可可合法散布的替代車模，先讓它在**兩條賽道**一致再複驗。不能偷偷改用舊車，也不能傳私人 `dist`、GLB、來源檔或含未清權資產的宣傳照。車模外觀替換不得改動 Easy 操控或碰撞。

## 3. 本機與候選成品檢查

- [ ] 以 Node 22 與鎖檔安裝 `npm ci`。執行 `npm run verify:dev`、`npm run test:p0`、`npm run test:p1`、`npm run assets:check`、`npm run assets:test`，有素材變更時補 `npm run assets:source:audit` 並追蹤出處缺漏；跑 `npm run test:e2e` 記錄結果。P0、建置與關鍵資產失敗不得放行；P1 在 CI 只告警，但任何警告都交由 Michael 看過並記錄決定。
- [ ] 若只做獲授權的本機私人預覽，另開 PowerShell 程序設定 `OUTRUN_PRIVATE_PREVIEW=1`，依私人預覽文件建置，與對外成品隔離。對外候選**移除**該環境變數，以實際部署 base（GitHub Pages 是 `OUTRUN_SITE_BASE=/<repo>/`）執行 `npm run build`，並確認 `dist` 不含未清權資產或原始素材。正式無旗標建置成功才可繼續外部分發。
- [ ] 從正式成品的安全來源（HTTPS，或經查證的真機安全測試來源）從主選單測試，不用開發捷徑當驗收。每台手機／每條路線記錄系統、瀏覽器／安裝模式、build SHA、網路／裝置狀態、首次到可開始的時間、暖載入時間、開始後及全程 FPS；記下卡頓發生時間與賽道位置。冷載入慢到影響入場、起跑或同位置有明顯可重現卡住、FPS 長期低於 30 是暫緩。60 FPS 是優化目標，不把短暫掉幀寫成全程穩定，也不以模擬器代替真機。
- [ ] **兩條路線共用回歸：** 同一 Easy 手感、無 3/2/1 起跑倒數；觸控方向與右手不抬起即可在油門／煞車互滑、按壓顏色夠明顯、放手／取消不黏鍵且不影響左手。驗證前車黃綠框可辨識、鏡頭左右感與實體搖桿規格無重大落差。試跑甩尾／急煞、對手、checkpoint 音效與加秒、暫停仍顯示時間／距離，以及終點、成績、重開。若改任何共用駕駛或 UI，兩條賽道都要重驗。
- [ ] **暮潮線：** 夜色／夕陽、進入泥石路前濕柏油、泥石路與終點前後積水；照玩家動線確認倒影、水花與路感，重跑卡頓點並比對前後數據。
- [ ] **城際線：** 舊城區、球場／港灣段、車流密集路段與終點嘉年華。確認遠景無明顯穿模、終點流程無阻。兩線各自完成美術缺漏檢查；仍屬 placeholder、穿模或有權利疑慮的物件，記下里程、截圖與是否阻擋發布。
- [ ] **PWA（兩線）：** 冷開站、安裝後從主畫面開啟、首次完整下載後離線重啟與遊玩、舊版頁面開著時部署新版本再重開、快取遺失後重新連線，逐項確認無白畫面／缺資產、標示新版正確、不混發舊 JS／新資產。新安裝和既有安裝都測；若測 iOS，分開記錄，不假設與 Android 相同。

## 4. 部署、公告與復原

- [ ] 發布者拿到核准的 SHA、版本、授權證據、真機／PWA 紀錄、已知問題和回復點，才依核准範圍操作。普通 `dev` push 不會部署；`dev-checks.yml` 只可手動觸發。公開 Pages 路徑是經核准推入 `main` 後由 `r90-validate.yml` 建置、跑 P0、部署、最後標上不可變的 `vX.Y.Z`；不要藉推 `main` 來「試」授權檢查。受邀封測若採其他設施，另記門禁、部署流程及復原操作；不要誤用公開 Pages。
- [ ] 等部署工作成功，確認實際 URL、版本／SHA、標籤對應，持實機做「主選單→兩條賽道皆可開始」及舊版 PWA 更新冒煙測試，再交付封測公告。宣傳照用遊戲實拍與可公開素材，兩線各三張；不要在未確認可玩的時候發連結。公告紀錄已知限制與回報管道。
- [ ] 開不了賽道、長時間低於 30、快取白屏或素材誤散布時，暫停公告／撤掉邀請入口，保留 CI 日誌、版本與裝置紀錄。受邀服務在支援且有核准時，可切回已驗證合法的上一套成品；公開 Pages 可用新提交回復至最後已知良好且合法的內容（revert 或修正），**進新的 patch** 再走正式部署，不能強推、重標舊版或重包私人預覽。若是授權事故，先停存取並處理 CDN／快取及通報，不能保證已下載副本可收回。復原後以既有 PWA 與乾淨安裝各驗一次，確認兩線與版本後再通知。

## 本輪準備紀錄：v0.11.3

- 清理候選在本地 Git 分支 `prep/beta-0.11.3`，以已驗收的 `564f8e6` 為父版本。原版本保持可回退；未發布、未推送 `main` 或 `dev`，未建立正式標籤。
- 移除舊版濱海公路的三套實驗路線、舊圖測試資料、操控比較入口及 Classic／Flow 舊操控分支。現用暮潮線與城際線的賽道資料、新跑車、Easy 數值與路面特效不變。仍用於重建成品的素材留在 `art/source`，不會進遊戲包；回歸程式保留現版路線與雙賽道操控測試。共用生成器、未排進此版的專案資料與 Git 歷史未做破壞性刪除。
- 私有候選通過 scenic 檢查、TypeScript／Vite 建置、714 項單元測試、P0 47 項、P1 50 項、資產清單驗證和版號檢查。資產清單驗證只代表結構與檔案正確，不代表授權或原始檔保管驗收。未授權的對外建置會照預期停止。
- GitHub：[漁港 Macro／Composition #72](https://github.com/michael-wang/OutRun/issues/72) 已關閉；[手機效能 #32](https://github.com/michael-wang/OutRun/issues/32#issuecomment-7258527477) 與 [車體外部使用 #68](https://github.com/michael-wang/OutRun/issues/68#issuecomment-7258527690) 已更新並保留開啟。[精細資產 #67](https://github.com/michael-wang/OutRun/issues/67) 和 [髮型原始檔保管 #70](https://github.com/michael-wang/OutRun/issues/70) 各有未完成證據，不視為通過。
- 下次先核對目標分支與候選差異，再依序處理兩個主要關卡：**外部分發與宣傳用圖的權利依據**、**最終同一版候選的手機實跑與 PWA 更新／回退**。待邀請範圍、發行地點與兩個關卡有明確結論，再完成部署和封測公告。

## GitHub 放行紀錄

先提交待測的完整候選程式，再執行 `node scripts/check-beta-evidence.mjs fingerprint`。建立 `docs/releases/beta-evidence.json`，**下一個提交只放該檔案**；驗證以已提交的 HEAD 樹雜湊排除該檔案。若候選有任何其他變動，重新驗證和更新紀錄。連結應指向已審閱的證據，禁止放邀請密碼、權利文件原件、私人檔案或個資。本檢查只驗證紀錄欄位與來源一致，不替代人工授權或 QA。

紀錄欄位：`version`、`channel`（`closed` 或 `open`）、`sourceDigest`、`ownerApproval`、`rights`、`rollback`（後三者為 HTTPS 證據連結）。封測另填 `accessControl`（HTTPS）。`runs` 下為 `pixel8`、`xperia10vi`，各含 `coast`、`city`，每筆填 `load`、`start`、`fps`、`pwa`（皆為 `pass`）及 HTTPS `evidence`。本機先跑 `node scripts/check-beta-evidence.mjs closed` 或 `open`。封測可在候選分支手動跑證據工作（不部署）；公開 Pages 在具備該工作流程的候選進入 main 後才執行公開放行檢查。
GitHub 手動工作須先存在於預設分支才可觸發；在此之前，封測以本機指令輸出及人工覆核為準。

## Git consistency gate (closed and open beta)

- [ ] Inventory local and remote heads and all linked worktrees, including staged, unstaged, untracked and private/ignored files. Record the accepted baseline SHA and local/remote tips. Fetch current heads and tags; distinguish branch count from worktree count.
- [ ] Compare the candidate's source with accepted changes and verify squash/cherry-pick by patch equivalence, path comparison and behavior, not solely by commit ancestry. Check both stages and shared gameplay regressions; unrelated experiments, old tracks, private assets and proof files must not appear in the result.
- [ ] Verify `git rev-parse dev`, `git rev-parse origin/dev`, live GitHub `dev`, and the exact candidate source commit all agree. From that clean commit, confirm the version files and running build agree, and run the version check against the last delivered build. Give the owner branch, full SHA, version and the actual PC/LAN entry links. Require a fresh verification if the tree changes.
- [ ] After confirmed integration, remove the corresponding temporary branches and clean worktrees using normal safe Git commands. Verify remote tips before any deletion. Preserve unique work and any dirty, unclear, or in-use worktree; record exceptions. Do not force-push or move release tags.
- [ ] Keep `main` and external deployments untouched until the owner separately approves publication of this exact candidate.
