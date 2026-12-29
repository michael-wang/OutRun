# 工具實測與取捨 · 2026-12-29

以 v0.12.103 的原始素材評估。這輪工具僅在本機處理資料，遊戲和一般建置沒有新增套件。重現輸入可從 `022b57990f0a2e429e8fd758cfcf7983da27f6e0` 取得。本機腳本、工具鎖檔及輸出在 `test-results/evidence/dev-maint-1229/`。

## 值得沿用

### 城際線圖集烘焙後做一次無損壓縮

[jSquash 的 OxiPNG](https://github.com/jamsinclair/jSquash/tree/main/packages/oxipng) 2.3.0 在三張城際線圖集都有效。原始產生器保留在 [art/source/city](../art/source/city/)。重烘後可以在專案外安裝固定版本，使用 PNG 位元組作為輸入，先寫出到暫存目錄。設定 `level: 3`、`interlace: false`、`optimiseAlpha: false`。不要丟棄透明像素的顏色或色彩描述檔。這次兩張全不透明圖省略了 alpha 通道，四通道解碼結果相同。

| 圖集 | 原始 bytes | OxiPNG | 無損 WebP |
| --- | ---: | ---: | ---: |
| street-kit | 2,225,643 | 1,145,665 | 1,036,026 |
| neighbourhood | 451,271 | 209,766 | 187,532 |
| tower-atlas | 50,981 | 19,577 | 16,400 |
| coast-meadow | 555,758 | 532,950 | 466,498 |

前三張採 PNG，合計減少 1,352,887 bytes。先經 ImageMagick 核對完整 RGBA 雜湊，再用 Chrome 的 Image 與 ImageBitmap 各自繪入畫布逐值比較，差異都是 0。草地僅省 22,808 bytes，這次保持原檔。另用 [ImageMagick 的無損 WebP](https://imagemagick.org/script/webp.php) 搭配 exact 設定做比較。城際線若再換格式只多省 135,050 bytes，維持原本載入方式。壓縮不會縮小解碼後的貼圖尺寸。這輪用的 jSquash 包裝套件標示 Apache-2.0，[上游 OxiPNG](https://github.com/oxipng/oxipng) 為 MIT，未隨遊戲散布。

### 角色與車殼換版時跑模型檢查

[Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator) 2.0.0-dev.3.10 的本機命令 `gltf_validator --stdout 模型.glb` 會輸出 JSON。海燕 62、小橘均為零錯誤、零警告。R8 有 6,029 筆同一類型的警告。匯出時先量化權重，再將不參與變形的關節索引清零。逐位元組核對，變動只在零權重對應的 JOINTS_0 位置。重驗零錯誤、零警告。檢查器只看檔案，手掌與方向盤的接觸仍須在遊戲中檢查。

## 限定用途

- [Knip](https://knip.dev/reference/cli) 6.59.0 用 JSON 報告輔助追查，關閉自動修正。此次有四個疑似未使用檔案。[對手車讀取器](../src/rival-mesh-reader.ts) 由[打包工具](../scripts/rival-mesh-pack.ts)動態加入，另外三個是保留的上游植被程式。四個都保留。檢查清單須涵蓋主要選單、獨立賽道、Worker、測試與製作工具。這輪未把它設為合併門檻。
- [meshoptimizer](https://github.com/zeux/meshoptimizer/blob/master/js/README.md) 0.22.0 用 R12 共 52 個動作樣本做可逆試驗。把位置與法線排成 12-byte 頂點後編碼，再用 gzip。7,707,930 bytes 的原檔單用 gzip 得 2,647,591 bytes，兩者合用得 2,197,442 bytes。兩種都逐位元組還原。Node 22 單機暖機後各 11 次中位數為 15.24 和 25.49 ms，後者多用 9,808,656 bytes 暫存。只測了解碼與還原，未包含網路、WebGL 或手機。維持現有素材格式。將來若量到副駕傳輸確實阻塞起跑，優先試伺服器壓縮與離線修復，不先增加新的執行期解碼器。
