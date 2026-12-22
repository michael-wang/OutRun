# 極速漫遊 v0.12.71 親友封測

2026-12-22，製作人驗收 [v0.12.70](https://github.com/michael-wang/OutRun/commit/733a621db7ed8bf8cbd02dc64c523fdfef9fb63d)，指定把五視角與行車介面合併至正式版並發布封測，確認沿用[可公開存取的 GitHub Pages 站台](https://michael-wang.github.io/OutRun/)。未另發邀請。

## 從試玩到正式建置

四條賽道和兩款車都啟用[五種駕駛視角](../DRIVING_VIEWS_TRIAL.md)。回帆線在鍵盤焦點留於主選單頁時也能接收選鏡與環視按鍵。起跑前可切換視角、全螢幕及暫停，按「繼續」回到等候狀態。正式建置保留試玩版的視角曲線與車控，排除試驗專用的起點捷徑。

發布檢查時另修正回帆線的鍵盤焦點。起跑前按「繼續」會立即釋放暫停選單的焦點，避免在下一幀之前按下油門鍵，只開始計時卻沒有加速。

相對 v0.12.54，這次也包含已整合的回帆線路肩、四輪濺水與鏡頭雨滴、暫停時的音樂調整、傾斜轉向提示、Easy 高速動態回正及 R12 副駕。海燕 62 與小橘共用[行駛精度角色](../../content/homeward-d12/README.md)。隨遊戲附上 [Humanoit MIT](../../content/homeward-d12/HUMANOIT-LICENSE.txt)、Three.js 及 meshoptimizer 聲明。沿用[資產使用範圍](../ASSETS.md)與[遊戲內配樂條款](homeward-0.12.54.md)。近景母檔、未清權預覽及音樂原始檔不納入成品。

## 驗收範圍與復原

驗收版以桌機與手機模擬檢查四線兩車，另以 Pixel 8 Chrome 離線驗證海燕 62 四線起跑、暫停、繼續與切換全螢幕。回帆線初入時曾短暫顯示傾斜訊號中斷，重進未重現。未據此推定所有裝置全程幀率或 iOS 安裝體驗。

回復基準為 [v0.12.54](https://github.com/michael-wang/OutRun/commit/bab193dd9f3175538ef4f5c478f0656eec28306a)。如需回復，以新修補版重建並走相同發布流程，保留既有標籤。
