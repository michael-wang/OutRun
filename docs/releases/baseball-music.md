# 棒球小巴配樂 · v0.13.13 本機驗收

Michael 和 Julia 選曲，Michael 下載並提供兩份 48 kHz 立體聲 MP3。檔名、時長及演出者符合下表，兩個檔案都標示 Anonyment，作曲欄為平吉賢治。檔案沒有曲名或音軌編號欄位，網站曲目 ID 與曲名採用 Michael 的選曲資料。未另外取得音源。

| 情境 | OpenTracks 曲目 | 原檔 | 原長 | 原始響度 | 轉檔增益 |
| --- | --- | --- | ---: | ---: | ---: |
| 少棒接送 | [Good Jobs](https://opentracks.com/zh-tw/bgm/detail/19142) ／ Anonyment | `Good_Jobs.mp3` | 156.652 秒 | −8.7 LUFS | −7.3 dB |
| 球場 | [Cheerleaders](https://opentracks.com/zh-tw/bgm/detail/19346) ／ Anonyment | `Cheerleaders.mp3` | 30.144 秒 | −7.2 LUFS | −8.8 dB |

沿用[專案 OpenTracks 管理方式](../ASSETS.md#野脊線行車配樂)、[遊戲使用規範](https://opentracks.com/zh-tw/help/articles/game_trpg/)及[音源授權](https://opentracks.com/zh-tw/help/articles/license/)。[遊戲署名頁](../../public/music-credits.html)列出來源、作者與禁止抽取、另用及散布的條款。原始下載檔由 Michael 私下保留。遊戲格式只供遊戲中播放，音樂不隨程式授權，禁止另行散布試聽檔或原聲帶。

## 遊戲剪輯

- 〈Good Jobs〉採用提供的長版。長度與預定的音軌 2 循環版不同。保留開頭，依 115 BPM 的實際重複段落，首遍約 100.707 秒後回到 5.750 秒，每圈 182 拍，約 94.957 秒。解碼後將接點前 125 ms 的兩段對齊混合，用 Web Audio 直接循環，避開 MP3 首尾空白。封裝取到 101.1 秒，保留解碼邊界。
- 〈Cheerleaders〉長度符合預期完整曲，27.21 秒後音量低於 −48 dB，取至 27.6 秒。停妥進入下車演出才做 1.6 秒等功率交叉淡化。按當次停靠位置計算走位與收尾，最遲在演出結束前 0.55 秒或錄音尾端前 0.25 秒完成淡出。只播一次，接球與環境聲繼續。
- [小巴播放器](../../src/homeward/practice-music.ts)於第一次踩油門起步時準備行車曲，解碼完成後以 0.25 秒淡入。校門停車、球員上車和關門時保持連播。進到街區 1,400 m 後再準備球場曲。兩首解碼的立體聲 PCM 合計約 31.5 MiB，交叉淡化結束便釋放行車曲。暫停選單、背景音訊和音量設定沿用回帆線機制。已在車上的分段起跑直接進入行車曲。
- 語音、消音嗶聲和撞擊短叫聲共用一個增益，降低 12 dB，進入 110 ms、保持 520 ms、恢復 780 ms。一般語音預留 135 ms 提前量，連續發聲只延續保持時間。音效靜音時不觸發。另見[球隊配音與遊戲檔](baseball-audio.md)。

## 重建與查核

將兩份原檔複製至專案外的暫存資料夾，以 Node 22 與 FFmpeg 執行 `node scripts/homeward/pack-baseball.mjs "<私人暫存資料夾>"`。[封裝腳本](../../scripts/homeward/pack-baseball.mjs)先核對兩份來源，移除封面與標籤，轉為 32 kHz 立體聲、160 kbps，輸出至 `public/runtime/homeward-music/`。封測前須另行驗收與放行。

| 檔案 | bytes | SHA-256 |
| --- | ---: | --- |
| Good_Jobs.mp3 | 6,524,792 | `a11c5f6dd07ef71c9b69c8fa1a2d8f0275e3130eff521bf7b2c4b908d07292e8` |
| Cheerleaders.mp3 | 1,464,632 | `3d43f217643cbdb8fd6668ea2b3f5a43dc25ed1803b52d5e8faa29de6014b4f6` |
| baseball-drive.hwm | 2,020,288 | `6d02d1d067ec741f5bdbb50a01ca8ea154ec1d46620df49d881804a5efa6b050` |
| baseball-field.hwm | 552,638 | `f785ab5f40269573dc8c9cf54de80486fb3f5320208bfe9f279efa8eb656cd01` |
