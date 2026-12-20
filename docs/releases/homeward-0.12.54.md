# 回帆線 0.12.54 配樂與資產

2026-12-20，製作人試玩回帆線雙車配樂，驗收離島進場與白燈港資產，指定沿用兩曲並更新既有親友封測。範圍是現有公開可讀取的 GitHub Pages 遊戲。場景來自 [0.12.53](https://github.com/michael-wang/OutRun/commit/e5a7af96302872b09feb8b20ccd107ba9cfbeb28)，車輛和角色仍適用[行駛成品紀錄](../../content/homeward-d12/README.md)。

| 模式 | 2026-12-20 取得的 OpenTracks 音軌 1 | 遊戲剪輯（秒） | 音量調整 |
| --- | --- | --- | --- |
| 海燕 62 | Anonyment [Two Five Waves](https://opentracks.com/zh-tw/bgm/detail/14219) | 0.10–254.18 | −9 dB |
| 小橘 | のる（Noru）[夏の海風](https://opentracks.com/zh-tw/bgm/detail/23692) | 0–184.15 | 0 dB |

依[音源授權](https://opentracks.com/zh-tw/help/articles/license/)和[遊戲使用規範](https://opentracks.com/zh-tw/help/articles/game_trpg/)供遊戲內背景播放。遊戲不轉授音樂素材使用權，禁止抽取、另用或散布。選單 Credit 連到[音樂製作與條款](../../public/music-credits.html)。查證違規時要求停止使用與移除。遊戲格式能降低直接取用的便利性，無法保證防拷。

原始 MP3 留在本機。FFmpeg 剪輯後淡入 15 ms、淡出 320 ms，轉為 192 kbps，依車輛分別封裝為 HWM1。試玩與發行用同一份剪輯。兩份成品隨遊戲快取，行駛只開啟所選車輛的音源。踩油門起播，暫停可分開調整音樂和音效，重開回曲首，過終點淡出 1.4 秒。

| 檔案 | SHA-256 |
| --- | --- |
| 14219 原始下載 | `90de3b7802aa6fe73cd99471faac30b18d0cdaf9b07769d7bd710cb02edc9920` |
| 23692 原始下載 | `c5aa7132be93a63d31d165c5e072aa9e8c900fa3db8390678d5dbfde95823ea5` |
| swallow.hwm | `0cc598acc724978b293b3e3785566705ad778241fdadb146d20d8a0ebe8a3bdd` |
| mandarin.hwm | `b274032aa7c72e51466d04e3754d96988c557b05ecefc3fc5895507930c1c284` |
