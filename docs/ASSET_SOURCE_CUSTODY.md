# 可編輯素材的保管與復原

Michael 核准可合法公開的小型母檔直接由公開 OutRun repo 的 dev 版本管理。超大、私人或權利未清的檔案保留在受控位置。是否另用 LFS 或其他儲存取決於檔案和授權，無固定第二套備份要求。公開範圍逐項確認，詳見[素材指南](ASSETS.md)。

## 重要來源的交付證據

- 保存設計或原生工程、依賴、匯出方法、遊戲成品、權利紀錄與 SHA-256。[保管清單](../asset-pipeline/source-custody.json)只涵蓋列明項目。匯出用 GLB 不能替代可編輯母檔。
- 獲准公開時只提交已核實的檔案。需遠端保管的項目在獲授權推送後，核對實際遠端提交和二進位內容。保留原件，不能用本機路徑或指標檔作為完成證據。
- 從版本化來源還原到獨立位置，用原生工具開啟、核對內容並做最小編輯與重開測試。另記上游依賴與重新匯出結果。`npm run assets:source:audit`、`npm run assets:source:test` 和 `npm run assets:source:check` 可查驗清單、檔案與 Git 身分，不能證明可編輯性或授權。

## R6d 髮型

| 項目 | 已知事實 |
| --- | --- |
| 原生檔 | [r6d-cover-locks.blend](../art/source/characters/r6d-cover-locks.blend) 已由 [f475a12](https://github.com/michael-wang/OutRun/commit/f475a128388d8057949a689fc1db2904e176c77a) 入庫。Michael 的公開許可限此母檔。保留 `art-prototype/output/r6d-cover-locks.blend` 工作原件。 |
| 內容 | 234,292 bytes，SHA-256 為 `5f45360a12be38a7a02777b5b9599964d051a05370f4ab5dd974e56c8017f261`。 |
| 成品與上游 | [遊戲髮型](../public/assets/characters/coast-blonde-r6d.glb)、[匯出腳本](../scripts/blender/export_r6d_locks.py)、R6b core 與 upper GLB、[製作紀錄](art-review/r6d/README.md)。 |
| 驗證範圍 | [Issue #70 交付紀錄](https://github.com/michael-wang/OutRun/issues/70#issuecomment-7062382244)記載遠端下載、Git 還原、Blender 開啟及修改副本後重開。未驗證重匯出逐位元一致。清單仍保留 `PENDING_GIT_CHECKIN`，依該案約定待 Julia 獨立複核後才能改為 `GIT_TRACKED_VERIFIED` 並結案。 |

[早期儲存研究](ASSET_STORAGE_AND_RETENTION.md)保留當時試驗與限制。角色外觀驗收、原始檔保管與散布許可是不同決定。
