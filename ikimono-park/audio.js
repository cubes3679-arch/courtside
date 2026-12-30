/* いきものパーク経営記 - WebAudio生成BGM/SE */
(function (root) {
  'use strict';
  var ctx = null, master = null, bgmGain = null, timer = null, step = 0;
  var muted = false, volume = 0.7;
  // 穏やかなペンタトニック進行 (C - Am - F - G)
  var CHORDS = [
    [261.63, 329.63, 392.00, 523.25],
    [220.00, 261.63, 329.63, 440.00],
    [174.61, 220.00, 261.63, 349.23],
    [196.00, 246.94, 293.66, 392.00]
  ];
  var MELODY = [0, 2, 1, 3, 2, 1, 2, 0, 0, 2, 3, 2, 1, 2, 1, 0];

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
    bgmGain = ctx.createGain(); bgmGain.gain.value = 0.16; bgmGain.connect(master);
    return true;
  }
  function tone(freq, dur, type, gainVal, dest, when, slideTo) {
    if (!ctx) return;
    var t = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(dest || master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function bgmStep() {
    if (!ctx || muted) return;
    var bar = Math.floor(step / 4) % 4, beat = step % 4;
    var chord = CHORDS[bar];
    if (beat === 0) { // ベースと和音パッド
      tone(chord[0] / 2, 2.4, 'sine', 0.20, bgmGain);
      chord.forEach(function (f) { tone(f, 2.3, 'triangle', 0.045, bgmGain); });
    }
    var note = chord[MELODY[step % MELODY.length]] * 2;
    tone(note, 0.85, 'sine', 0.11, bgmGain);
    if (step % 8 === 6) tone(note * 1.5, 0.5, 'sine', 0.05, bgmGain, 0.28); // 鳥のさえずり風
    step++;
  }
  var SE = {
    tap: function () { tone(660, 0.09, 'sine', 0.12); },
    decide: function () { tone(523.25, 0.14, 'triangle', 0.18); tone(783.99, 0.2, 'triangle', 0.16, null, 0.07); },
    build: function () { tone(196, 0.16, 'square', 0.07); tone(294, 0.16, 'square', 0.07, null, 0.1); tone(392, 0.26, 'triangle', 0.16, null, 0.2); },
    money: function () { tone(987.77, 0.12, 'sine', 0.16); tone(1318.5, 0.24, 'sine', 0.16, null, 0.08); },
    baby: function () { [659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone(f, 0.34, 'sine', 0.16, null, i * 0.11); }); },
    event: function () { tone(440, 0.2, 'triangle', 0.16); tone(587.33, 0.3, 'triangle', 0.16, null, 0.14); },
    error: function () { tone(220, 0.2, 'sawtooth', 0.06, null, 0, 174); },
    splash: function () { tone(880, 0.3, 'sine', 0.08, null, 0, 330); },
    fanfare: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 0.42, 'triangle', 0.18, null, i * 0.13); }); }
  };

  root.ParkAudio = {
    start: function () { // ユーザー操作後に呼ぶ
      if (!ensure()) return false;
      if (!timer) { bgmStep(); timer = setInterval(bgmStep, 560); }
      return true;
    },
    se: function (name) { if (ensure() && SE[name]) SE[name](); },
    setMuted: function (v) {
      muted = !!v;
      if (master) master.gain.value = muted ? 0 : volume;
      return muted;
    },
    isMuted: function () { return muted; },
    setVolume: function (v) {
      volume = Math.max(0, Math.min(1, v));
      if (master && !muted) master.gain.value = volume;
      return volume;
    },
    getVolume: function () { return volume; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
