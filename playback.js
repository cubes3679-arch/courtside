'use strict';

const soundtrack = (() => {
  const preferenceKey = 'courtside.audio.v1';
  let enabled = true;
  let volume = .28;
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    if (saved) {
      enabled = saved.enabled !== false;
      if (Number.isFinite(saved.volume)) volume = Math.max(0, Math.min(1, saved.volume));
    }
  } catch {}
  const audio = new Audio();
  audio.preload = 'none';
  audio.loop = true;
  audio.volume = volume;
  let activated = false;
  let track = '';
  let match = false;
  let request = 0;
  let attempting = false;
  const control = document.querySelector('#sound');
  function savePreferences() {
    try { localStorage.setItem(preferenceKey, JSON.stringify({enabled,volume})); } catch {}
  }
  function label() {
    const on = !audio.paused && enabled;
    control.setAttribute('aria-pressed', String(on));
    control.setAttribute('aria-label', on ? 'BGMをオフ' : 'BGMをオン');
    control.textContent = on ? '♫ BGM' : '♪ BGM';
  }
  function update() {
    if (!enabled || !activated || document.hidden) {
      request++;
      attempting = false;
      audio.pause();
      label();
      return;
    }
    const wanted = match ? 'game' : 'practice';
    if (wanted === track && (attempting || !audio.paused)) return;
    if (wanted !== track) {
      track = wanted;
      audio.src = 'music/' + track + '.mp3';
    }
    const token = ++request;
    attempting = true;
    audio.play().catch(() => {
      if (token === request) {
        activated = false;
        toast('音楽を開始するには「♪ BGM」をタップしてください');
      }
    }).finally(() => {
      if (token === request) { attempting = false; label(); }
    });
  }
  function activate(event) {
    if (event.target.closest('#sound') || activated || !enabled) return;
    activated = true;
    update();
  }
  document.addEventListener('click', activate, true);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => audio.pause());
  window.addEventListener('pageshow', update);
  audio.addEventListener('playing', label);
  audio.addEventListener('pause', label);
  control.onclick = () => {
    enabled = !(enabled && activated && (attempting || !audio.paused));
    activated = true;
    savePreferences(); update();
  };
  label();
  return {
    scene(isMatch) {if (match !== isMatch) {match = isMatch; update();}},
    settings() {
      return '<label>BGM音量 <input aria-label="BGM音量" type="range" min="0" max="100" value="'+Math.round(volume*100)+'" oninput="soundtrack.volume(this.value)"></label>';
    },
    volume(value) { volume = Number(value)/100; audio.volume = volume; savePreferences(); }
  };
})();

function fullElement() { return document.fullscreenElement || document.webkitFullscreenElement; }
function refreshFullControl() {
  const active = Boolean(fullElement());
  const button = document.querySelector('#full');
  button.textContent = active ? '⛶ 解除' : '⛶ 全画面';
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', active ? '全画面を終了' : '全画面表示');
  fitScreen();
}
async function fullscreen() {
  if (document.querySelector('#dialog').open) closeDialog();
  try {
    if (fullElement()) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      if (root.requestFullscreen) await root.requestFullscreen({navigationUI:'hide'});
      else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
      else throw new Error('Unavailable');
      try { await screen.orientation?.lock?.('landscape'); } catch {}
    }
  } catch {
    dialog('全画面表示','<p>この画面では全画面に切り替えられませんでした。AndroidではゲームのリンクをChromeで直接開き、上部の「全画面」をタップしてください。Chromeのメニューからホーム画面に追加して起動する方法もあります。</p>');
  }
  refreshFullControl();
}
document.querySelector('#full').onclick = fullscreen;
document.addEventListener('fullscreenchange', refreshFullControl);
document.addEventListener('webkitfullscreenchange', refreshFullControl);
