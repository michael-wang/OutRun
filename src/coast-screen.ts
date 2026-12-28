import { raceHudFullscreenIcon, raceHudPauseIcon } from './arcade/race-hud-actions';
import { steeringFace, pedalIcon } from './driving-control-faces';
import { raceResultMarkup } from './arcade/race-result';
import { CAR_COLORS, CAR_PAINT_PRESETS } from './car-appearance';
import type { PadAction } from './gamepad';

export function mountCoastScreen(version: string) {
  document.querySelector('#app')!.innerHTML = `
<div id="view"></div>
<span id="drive-distance" hidden></span>
<div id="rear-rival-tags" aria-hidden="true" hidden></div>
${raceResultMarkup}
<aside id="race-director" hidden><div id="race-cameras"></div><output id="race-data"></output></aside><div class="vignette"></div>
<div id="drive-hud" hidden>0:00 · — FPS</div><div id="route-name" hidden><span id="route-title"></span><small id="release-version">${version}</small></div>

<header><span class="wordmark">FIRST DRIVE <small>ARCADE VELOCITY / 03</small></span><nav class="race-hud-actions"><button id="coast-full-run" class="race-hud-action" type="button" aria-label="全螢幕">${raceHudFullscreenIcon}</button><button id="pause" class="race-hud-action" aria-label="暫停">${raceHudPauseIcon}</button></nav></header><aside class="stage-segment-hud" id="coast-segment-hud" aria-label="目前區段" hidden><strong id="race-segment"></strong></aside>
<div id="immersive-note" role="status" hidden></div><aside id="coast-timer" hidden></aside>
<aside id="speed" class="driver-dial" aria-label="Speedometer"><canvas class="coast-arcade-dial" id="coast-dial" aria-hidden="true"></canvas><div class="speed-reading"><strong>000</strong><small>km/h</small></div><b id="gear" class="dial-gear"></b></aside>
<div id="qa-tools" aria-label="測試工具列"><button id="photo-button" aria-label="截圖" data-key-hint="F8" data-pad-hint="TOUCHPAD" hidden>📷 截圖</button></div><button type="button" id="unlock-audio" hidden>點一下或按鍵開啟音效</button><div id="photo-status" role="status" hidden>Photo saved locally</div><div id="ready-countdown" role="status" hidden>READY</div>
<section id="menu" class="panel"><div class="eyebrow">A LITTLE SUN. A LONG WAY HOME.</div><h1>Take the<br>coast road.</h1><p>Steer through the bends. Lift or brake to find your line.</p><button id="drive" class="primary">Play <span>↗</span></button><p class="keys">A / D steer &nbsp; Space accelerate<br>Enter brake &nbsp; P / Esc pause &nbsp; R restart</p><small>SCENIC JOURNEY · LOCAL PLAYTEST · v0.8</small></section>
<section id="paused" class="panel" hidden><div class="eyebrow">TAKE A BREATHER</div><h1>Coast is clear.</h1><button id="resume" class="primary">Play / resume ↗</button><div class="menu-actions"><button id="restart">Restart</button><button id="sound" aria-pressed="true">Sound on</button><button id="settings">Settings</button><button id="fullscreen">Fullscreen</button><button id="free-export">Export feedback</button></div><p id="iphone-fullscreen-hint" role="status" hidden>On iPhone, open this site in Safari. Tap Share → Add to Home Screen, then launch the icon to hide Safari browser bars. Rotate the phone to landscape to drive.</p></section>
<section id="preferences" class="panel" hidden><div class="eyebrow">遊戲設定</div><h2>操作設定</h2><label class="setting"><input id="swap" type="checkbox"> 左右操作對調</label><label id="car-paint-setting" for="car-paint"><span>車身顏色</span><select id="car-paint" aria-label="車身顏色">${CAR_COLORS.map((color) => `<option value="${color}">${CAR_PAINT_PRESETS[color].label}</option>`).join('')}</select></label><div id="car-paint-list" role="listbox" aria-label="車身顏色" hidden>${CAR_COLORS.map((color) => `<button type="button" role="option" data-paint="${color}" aria-selected="false">${CAR_PAINT_PRESETS[color].label}</button>`).join('')}</div><p>傾斜時對調油門與煞車，觸控時對調方向條與踏板。</p><p>Gamepad button check: <span id="gamepad-diagnostic">No connected gamepad.</span></p><button id="close-settings" class="primary">完成</button></section>
<div id="touch">
 <div id="steering-strip" class="steering" role="slider" tabindex="0" aria-label="方向盤" aria-keyshortcuts="A D" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">
  ${steeringFace}
  <i class="steer-cursor" aria-hidden="true"></i>
 </div>
 <div class="pedals" data-touch-pedals>
  <button id="race-start" data-control="gas" aria-label="油門" data-pad-hint="R2" data-key-hint="空白" aria-keyshortcuts="Space">
   ${pedalIcon}
  </button>
  <button data-control="brake" aria-label="煞車" data-pad-hint="L2" data-key-hint="ENTER" aria-keyshortcuts="Enter">
   ${pedalIcon}
  </button>
 </div>
</div>
<div id="rotate">
 <hgroup class="portrait-brand"><h1>極速漫遊</h1><p>海濱公路</p></hgroup>
 <div id="rotate-launch-status"></div>
</div>
<section id="player-start" aria-label="Start driving" hidden>
  <div id="player-title" class="player-title">極速漫遊</div>
  <p id="player-subtitle">公路冒險</p>
  <dl id="player-finish-stats" aria-label="本次旅程數據" hidden>
   <div><dt>時間</dt><dd id="finish-time">—</dd></div>
   <div><dt>平均速度</dt><dd id="finish-average">—</dd></div>
   <div><dt>最高速度</dt><dd id="finish-max">—</dd></div>
   <div><dt>碰撞</dt><dd id="finish-collisions">—</dd></div>
  </dl>
  <button id="player-play" class="primary">開始駕駛</button>
  <p id="player-loading" role="status">道路準備中…</p><button id="player-retry" hidden>重試載入</button>
  <div class="player-secondary"><button id="player-restart" hidden>重新開始</button><button id="race-watch" hidden>觀看對手</button><button id="results-menu" hidden>回到主選單</button><button id="player-options">操作設定</button><button id="player-sound">音效開</button><button id="player-install-guide" hidden>更多畫面空間</button></div>
  <p id="player-install-help" role="status" hidden>iPhone Safari：分享 → 加入主畫面，再從主畫面開啟遊戲，即可減少瀏覽器工具列。</p>
</section>`;
  document.getElementById('startup-fallback')!.hidden = true;
}

export function navigateCoastResults(action: PadAction) {
  const actions = [document.getElementById('result-replay')!, document.getElementById('result-menu')!];
  const selected = actions.indexOf(document.activeElement as HTMLElement);
  if (action === 'confirm') {
    actions[Math.max(0, selected)].click();
    return;
  }
  if (action === 'back') {
    actions[1].click();
    return;
  }
  if (action === 'left' || action === 'right' || action === 'up' || action === 'down') {
    const delta = action === 'left' || action === 'up' ? -1 : 1;
    // On touch there may be no focused button until the controller moves.
    actions[((selected < 0 ? 0 : selected) + delta + actions.length) % actions.length].focus({
      preventScroll: true,
    });
  }
}

export function navigateCoastMenu(scope: HTMLElement, action: PadAction) {
  const active = document.activeElement;
  if (
    (action === 'left' || action === 'right') &&
    active instanceof HTMLInputElement &&
    active.type === 'range' &&
    scope.contains(active)
  ) {
    if (action === 'right') active.stepUp();
    else active.stepDown();
    active.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const items = Array.from(scope.querySelectorAll<HTMLElement>('button,a,input,select')).filter(
    (x) => x.offsetParent !== null && !x.hasAttribute('disabled')
  );
  // Scene QA remains available via its explicit button/Y shortcut, outside menu navigation.
  if (action === 'confirm') {
    const active = document.activeElement as HTMLElement;
    if (items.includes(active)) active.click();
    else items[0]?.click();
    return;
  }
  const index = items.indexOf(document.activeElement as HTMLElement),
    delta = action === 'up' || action === 'left' ? -1 : 1;
  items[index < 0 ? 0 : (index + delta + items.length) % items.length]?.focus();
}
