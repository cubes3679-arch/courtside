/* いきものパーク経営記 - Canvasマップ描画 */
(function (root) {
  'use strict';
  var DATA = root.ParkData, Sim = root.ParkSim;
  var BIG = { elephant: 1.7, giraffe: 1.55, whaleshark: 1.8, hippo: 1.45, polarbear: 1.35, tiger: 1.3, lion: 1.3, dolphin: 1.45, manta: 1.5, crocodile: 1.35, zebra: 1.25, snowleopard: 1.2 };
  var SMALL = { jellyfish: 0.75, moonjelly2: 0.8, koi: 0.7, clownfish: 0.6, seahorse: 0.6, axolotl: 0.65, deepfish: 0.8, octopus: 0.9 };

  function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ellipse(ctx, x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }

  function create(canvas, getState, onTap) {
    var ctx = canvas.getContext('2d');
    var W = 800, H = 500, dpr = 1, raf = null, lastT = 0, time = 0;
    var agents = {}; // animalId -> agent
    var visitors = [];
    var selectedPlot = -1, buildMode = false;
    var particles = [];
    for (var i = 0; i < 90; i++) particles.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), o: Math.random() * 6.28 });

    function resize() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, root.devicePixelRatio || 1);
      W = Math.max(280, rect.width); H = Math.max(200, rect.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    function layout() {
      var pad = Math.min(W, H) * 0.028, gap = Math.min(W, H) * 0.045;
      var pw = (W - pad * 2 - gap * 3) / 4, ph = (H - pad * 2 - gap * 2) / 3;
      var rects = [];
      for (var i = 0; i < 12; i++) {
        var col = i % 4, row = Math.floor(i / 4);
        rects.push({ x: pad + col * (pw + gap), y: pad + row * (ph + gap), w: pw, h: ph, col: col, row: row });
      }
      return { rects: rects, pad: pad, gap: gap };
    }

    function ensureAgents(st) {
      var seen = {};
      st.animals.forEach(function (a) {
        seen[a.id] = true;
        if (!agents[a.id]) agents[a.id] = {
          x: 0.2 + hash(a.id * 3) * 0.6, y: 0.3 + hash(a.id * 7) * 0.5,
          tx: 0.5, ty: 0.5, dir: 1, phase: hash(a.id) * 6.28, state: 'walk', timer: 1 + hash(a.id * 11) * 3, speed: 0
        };
      });
      Object.keys(agents).forEach(function (id) { if (!seen[id]) delete agents[id]; });
      // 来園者数（表示用に上限あり）
      var target = st.lastReport ? Math.min(44, Math.round(st.lastReport.visitors / 9)) : 10;
      if (st.hour >= 18.5) target = Math.round(target * 0.35);
      while (visitors.length < target) visitors.push(newVisitor(st));
      if (visitors.length > target) visitors.length = Math.max(target, visitors.length - 1);
    }
    function newVisitor(st) {
      var popular = st.plots.filter(function (p) { return p.type && Sim.plotAnimals(st, p.id).length; });
      var dest = popular.length ? popular[Math.floor(Math.random() * popular.length)].id : 0;
      return { x: 0.5 + (Math.random() - 0.5) * 0.05, y: 1.02, dest: dest, t: Math.random(),
        hue: Math.floor(Math.random() * 360), phase: Math.random() * 6.28, stand: 0, speed: 0.05 + Math.random() * 0.05 };
    }

    function update(dt, st) {
      time += dt;
      st.animals.forEach(function (a) {
        var ag = agents[a.id]; if (!ag) return;
        var sp = DATA.speciesById[a.species];
        ag.timer -= dt;
        if (ag.timer <= 0) {
          var r = Math.random();
          ag.state = r < 0.55 ? 'walk' : r < 0.75 ? 'rest' : 'eat';
          if (sp.plan === 'fish' || sp.plan === 'jelly' || sp.plan === 'dolphin' || sp.plan === 'ray' || sp.plan === 'octopus')
            ag.state = r < 0.8 ? 'swim' : 'rest';
          ag.tx = 0.14 + Math.random() * 0.72;
          ag.ty = 0.30 + Math.random() * 0.58;
          ag.timer = 2 + Math.random() * 4;
        }
        var moving = ag.state === 'walk' || ag.state === 'swim';
        var dx = ag.tx - ag.x, dy = ag.ty - ag.y, dist = Math.hypot(dx, dy);
        var maxSpeed = sp.plan === 'jelly' ? 0.02 : sp.plan === 'turtle' || sp.plan === 'reptile' ? 0.025 : 0.075;
        if (moving && dist > 0.015) {
          ag.speed = Math.min(maxSpeed, ag.speed + dt * 0.12);
          var step = Math.min(dist, ag.speed * dt);
          ag.x += dx / dist * step; ag.y += dy / dist * step;
          if (Math.abs(dx) > 0.01) ag.dir = dx > 0 ? 1 : -1;
          ag.phase += dt * (sp.plan === 'bird' ? 9 : 7) * (0.4 + ag.speed / maxSpeed);
        } else {
          ag.speed = Math.max(0, ag.speed - dt * 0.15);
          ag.phase += dt * 1.6;
        }
      });
      var L = layout();
      visitors.forEach(function (v) {
        var rect = L.rects[v.dest];
        var gx = (rect.x + rect.w / 2) / W, gy = Math.min(0.965, (rect.y + rect.h + L.gap * 0.55) / H);
        if (v.stand > 0) { v.stand -= dt; v.phase += dt * 1.5; if (v.stand <= 0) { var nv = newVisitor(st); v.dest = nv.dest; } return; }
        var dx = gx - v.x, dy = gy - v.y, dist = Math.hypot(dx, dy);
        if (dist < 0.012) { v.stand = 3 + Math.random() * 6; return; }
        v.x += dx / dist * v.speed * dt; v.y += dy / dist * v.speed * dt;
        v.phase += dt * 8;
      });
    }

    // ---------- 環境描画 ----------
    function drawPlotBase(st, plot, r) {
      var f = plot.type ? DATA.FACILITIES[plot.type] : null;
      ctx.save();
      ctx.shadowColor = 'rgba(30,60,30,.28)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      if (!f) {
        ctx.fillStyle = '#a8c98a'; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.setLineDash([6, 5]); ctx.strokeStyle = buildMode ? '#ff9f2e' : 'rgba(70,110,60,.55)';
        ctx.lineWidth = buildMode ? 3 : 2; ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(50,90,45,.75)';
        ctx.font = 'bold ' + Math.max(11, r.h * 0.13) + 'px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(buildMode ? 'ここに建てる' : '空き区画', r.x + r.w / 2, r.y + r.h / 2);
        ctx.font = Math.max(14, r.h * 0.2) + 'px sans-serif';
        ctx.fillText('＋', r.x + r.w / 2, r.y + r.h / 2 + r.h * 0.22);
        // 草むら
        for (var i = 0; i < 7; i++) {
          var gx = r.x + hash(plot.id * 31 + i) * r.w, gy = r.y + 8 + hash(plot.id * 17 + i) * (r.h - 16);
          ctx.strokeStyle = 'rgba(70,130,60,.6)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 6); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 7); ctx.stroke();
        }
        ctx.restore(); return;
      }
      var grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      grad.addColorStop(0, f.colors[0]); grad.addColorStop(1, f.colors[1]);
      ctx.fillStyle = grad; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.clip();
      drawBiome(st, plot, r);
      ctx.restore();
      // 枠（陸は柵、水槽はガラス）
      var water = ['fresh', 'reef', 'deep', 'jelly', 'pool'].indexOf(plot.type) >= 0;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.strokeStyle = water ? 'rgba(190,235,255,.9)' : 'rgba(101,72,40,.75)';
      ctx.lineWidth = water ? 3 : 2.4; ctx.stroke();
      if (!water && f.kind === 'exhibit') {
        ctx.fillStyle = '#7a5a36';
        var posts = Math.max(4, Math.floor(r.w / 26));
        for (var p = 0; p <= posts; p++) {
          var px = r.x + 3 + (r.w - 6) * p / posts;
          ctx.fillRect(px - 1.6, r.y + r.h - 8, 3.2, 8);
        }
        ctx.fillRect(r.x + 2, r.y + r.h - 6.5, r.w - 4, 2);
      }
      if (selectedPlot === plot.id) {
        rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
        ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3.4;
        ctx.globalAlpha = 0.75 + Math.sin(time * 5) * 0.25; ctx.stroke(); ctx.globalAlpha = 1;
      }
      // ラベル
      var animals = Sim.plotAnimals(st, plot.id);
      var shortName = r.w < 135 ? f.name.replace('エリア', '').replace('水槽', '').replace('・両生類館', '館') : f.name;
      var label = f.icon + ' ' + shortName + (plot.level > 1 ? ' Lv' + plot.level : '') +
        (f.kind === 'exhibit' ? ' ' + animals.length + '/' + Sim.plotCapacity(st, plot) : '');
      ctx.font = 'bold ' + Math.max(10, Math.min(13, r.w * 0.072)) + 'px sans-serif';
      var tw = ctx.measureText(label).width + 14;
      rr(ctx, r.x + 5, r.y + 5, Math.min(tw, r.w - 10), 20, 10);
      ctx.fillStyle = 'rgba(20,40,35,.62)'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, r.x + 12, r.y + 15.5);
      ctx.textBaseline = 'alphabetic';
      if (plot.enrich > 0) {
        ctx.font = '11px sans-serif'; ctx.fillStyle = 'rgba(20,40,35,.62)';
        rr(ctx, r.x + r.w - 52, r.y + 5, 47, 20, 10); ctx.fill();
        ctx.fillStyle = '#ffe28a'; ctx.fillText('🧩×' + plot.enrich, r.x + r.w - 45, r.y + 19);
      }
    }

    function drawBiome(st, plot, r) {
      var type = plot.type, i, x, y;
      var water = ['fresh', 'reef', 'deep', 'jelly', 'pool'].indexOf(type) >= 0;
      if (water) {
        // 光の筋と波
        ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff';
        for (i = 0; i < 4; i++) {
          x = r.x + ((hash(plot.id + i * 9) + time * 0.008) % 1) * r.w;
          ctx.beginPath(); ctx.moveTo(x, r.y); ctx.lineTo(x + r.w * 0.1, r.y);
          ctx.lineTo(x + r.w * 0.02, r.y + r.h); ctx.lineTo(x - r.w * 0.08, r.y + r.h); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.4;
        for (i = 0; i < 3; i++) {
          ctx.beginPath();
          for (x = 0; x <= r.w; x += 8) {
            y = r.y + r.h * (0.22 + i * 0.3) + Math.sin(x * 0.09 + time * 2 + i * 2) * 2.4;
            if (x === 0) ctx.moveTo(r.x + x, y); else ctx.lineTo(r.x + x, y);
          }
          ctx.stroke();
        }
        // 泡
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        for (i = 0; i < 9; i++) {
          var bx = r.x + hash(plot.id * 13 + i) * r.w;
          var by = r.y + r.h - ((time * (9 + i) + hash(i + plot.id) * r.h) % r.h);
          ctx.beginPath(); ctx.arc(bx + Math.sin(time * 3 + i) * 2, by, 1.4 + hash(i * 3) * 2, 0, 6.29); ctx.fill();
        }
        // 水底の砂・サンゴ・水草
        ctx.fillStyle = type === 'deep' ? 'rgba(20,26,50,.8)' : 'rgba(240,226,180,.75)';
        ellipse(ctx, r.x + r.w / 2, r.y + r.h + 4, r.w * 0.62, r.h * 0.2); ctx.fill();
        if (type === 'reef' || type === 'jelly') {
          var coralColors = ['#ff8fab', '#ffb26b', '#c39bd3', '#ff6b6b'];
          for (i = 0; i < 6; i++) {
            x = r.x + (0.1 + hash(plot.id * 7 + i) * 0.8) * r.w; y = r.y + r.h - 4;
            ctx.strokeStyle = coralColors[i % 4]; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 10 - hash(i) * 9);
            ctx.moveTo(x, y - 6); ctx.lineTo(x - 6, y - 13); ctx.moveTo(x, y - 8); ctx.lineTo(x + 6, y - 15); ctx.stroke();
          }
        }
        if (type === 'fresh') {
          ctx.strokeStyle = 'rgba(46,139,87,.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          for (i = 0; i < 8; i++) {
            x = r.x + (0.06 + hash(plot.id * 5 + i) * 0.88) * r.w;
            ctx.beginPath(); ctx.moveTo(x, r.y + r.h);
            ctx.quadraticCurveTo(x + Math.sin(time * 1.6 + i) * 5, r.y + r.h * 0.72, x + Math.sin(time * 1.6 + i + 1) * 7, r.y + r.h * 0.52);
            ctx.stroke();
          }
        }
        if (type === 'deep') {
          ctx.fillStyle = 'rgba(168,230,217,.8)';
          for (i = 0; i < 14; i++) {
            x = r.x + hash(plot.id * 19 + i) * r.w; y = r.y + hash(plot.id * 23 + i) * r.h;
            ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.4 + i));
            ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 6.29); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        return;
      }
      // 陸の装飾
      var season = Sim.seasonOf(st.day);
      for (i = 0; i < 10; i++) {
        x = r.x + hash(plot.id * 29 + i) * r.w; y = r.y + 12 + hash(plot.id * 37 + i) * (r.h - 20);
        if (type === 'cold') {
          ctx.fillStyle = 'rgba(255,255,255,.85)';
          ellipse(ctx, x, y, 9 + hash(i) * 12, 3.5); ctx.fill();
        } else if (type === 'savanna') {
          ctx.strokeStyle = 'rgba(160,125,50,.75)'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 8); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 9); ctx.stroke();
        } else if (type === 'reptile') {
          ctx.fillStyle = 'rgba(120,105,75,.55)';
          ellipse(ctx, x, y, 7 + hash(i) * 8, 4.5); ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(60,120,55,.55)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2.5, y - 5.5); ctx.moveTo(x, y); ctx.lineTo(x + 2.5, y - 6.5); ctx.stroke();
          if (season === 'spring' && i % 3 === 0) { ctx.fillStyle = '#ffb7d5'; ctx.beginPath(); ctx.arc(x, y - 6, 2.2, 0, 6.29); ctx.fill(); }
        }
      }
      // 木・岩・池
      var trees = type === 'forest' ? 5 : type === 'grass' ? 2 : type === 'aviary' ? 3 : type === 'savanna' ? 1 : type === 'cold' ? 2 : 0;
      for (i = 0; i < trees; i++) {
        x = r.x + (0.12 + hash(plot.id * 41 + i) * 0.76) * r.w;
        y = r.y + (0.3 + hash(plot.id * 43 + i) * 0.5) * r.h;
        drawTree(x, y, Math.min(r.w, r.h) * (type === 'savanna' ? 0.17 : 0.14), type, season);
      }
      if (type === 'grass' || type === 'savanna' || type === 'forest') {
        ctx.fillStyle = 'rgba(110,190,220,.8)';
        ellipse(ctx, r.x + r.w * 0.8, r.y + r.h * 0.82, r.w * 0.15, r.h * 0.1); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.2;
        ellipse(ctx, r.x + r.w * 0.8, r.y + r.h * 0.82, r.w * (0.09 + Math.sin(time * 2) * 0.012), r.h * 0.055); ctx.stroke();
      }
      if (type === 'aviary') {
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1;
        for (i = 1; i < 6; i++) {
          ctx.beginPath(); ctx.moveTo(r.x + r.w * i / 6, r.y);
          ctx.quadraticCurveTo(r.x + r.w * i / 6, r.y + r.h * 0.5, r.x + r.w * i / 6, r.y + r.h); ctx.stroke();
        }
      }
      if (type === 'reptile') { // ガラスの反射
        ctx.fillStyle = 'rgba(255,255,255,.13)';
        ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.55, r.y); ctx.lineTo(r.x + r.w * 0.8, r.y);
        ctx.lineTo(r.x + r.w * 0.45, r.y + r.h); ctx.lineTo(r.x + r.w * 0.2, r.y + r.h); ctx.fill();
      }
    }
    function drawTree(x, y, s, type, season) {
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ellipse(ctx, x + 2, y + s * 0.55, s * 0.75, s * 0.22); ctx.fill();
      ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = Math.max(2, s * 0.16); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + s * 0.55); ctx.lineTo(x, y - s * 0.25); ctx.stroke();
      if (type === 'savanna') { // アカシア
        ctx.beginPath(); ctx.moveTo(x, y - s * 0.1); ctx.lineTo(x - s * 0.55, y - s * 0.55);
        ctx.moveTo(x, y - s * 0.1); ctx.lineTo(x + s * 0.55, y - s * 0.55); ctx.stroke();
        ctx.fillStyle = '#7d9b45'; ellipse(ctx, x, y - s * 0.68, s * 1.05, s * 0.34); ctx.fill();
        ctx.fillStyle = '#93b355'; ellipse(ctx, x - s * 0.3, y - s * 0.8, s * 0.6, s * 0.24); ctx.fill();
        return;
      }
      var leaf = type === 'cold' ? '#4a7d8c' : season === 'autumn' ? '#d98a3b' : season === 'winter' ? '#7d9b8a' : '#4e9a4e';
      var leaf2 = type === 'cold' ? '#5f97a8' : season === 'autumn' ? '#e8a54b' : '#63b563';
      if (season === 'spring') leaf2 = '#f2b8d0';
      ctx.fillStyle = leaf;
      ctx.beginPath(); ctx.arc(x, y - s * 0.55, s * 0.72, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x - s * 0.5, y - s * 0.25, s * 0.48, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x + s * 0.5, y - s * 0.25, s * 0.48, 0, 6.29); ctx.fill();
      ctx.fillStyle = leaf2;
      ctx.beginPath(); ctx.arc(x - s * 0.22, y - s * 0.78, s * 0.42, 0, 6.29); ctx.fill();
      if (type === 'cold') { ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.arc(x - s * 0.2, y - s * 0.95, s * 0.34, 3.4, 6.0); ctx.fill(); }
    }

    function drawService(plot, r) {
      var f = DATA.FACILITIES[plot.type];
      var cx = r.x + r.w / 2, baseY = r.y + r.h * 0.88, bw = r.w * 0.56, bh = r.h * 0.42;
      ctx.fillStyle = 'rgba(0,0,0,.16)'; ellipse(ctx, cx, baseY + 3, bw * 0.58, 6); ctx.fill();
      // 壁
      var grad = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
      grad.addColorStop(0, '#fff6e8'); grad.addColorStop(1, '#ead9bd');
      ctx.fillStyle = grad; rr(ctx, cx - bw / 2, baseY - bh, bw, bh, 5); ctx.fill();
      // 屋根
      ctx.fillStyle = f.colors[1];
      ctx.beginPath(); ctx.moveTo(cx - bw * 0.62, baseY - bh);
      ctx.lineTo(cx, baseY - bh - r.h * 0.26); ctx.lineTo(cx + bw * 0.62, baseY - bh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.beginPath(); ctx.moveTo(cx, baseY - bh - r.h * 0.26); ctx.lineTo(cx + bw * 0.62, baseY - bh);
      ctx.lineTo(cx, baseY - bh); ctx.closePath(); ctx.fill();
      // ドアと窓
      ctx.fillStyle = '#7a5a36'; rr(ctx, cx - bw * 0.11, baseY - bh * 0.55, bw * 0.22, bh * 0.55, 4); ctx.fill();
      ctx.fillStyle = '#bfe6f2';
      rr(ctx, cx - bw * 0.42, baseY - bh * 0.72, bw * 0.2, bh * 0.34, 3); ctx.fill();
      rr(ctx, cx + bw * 0.22, baseY - bh * 0.72, bw * 0.2, bh * 0.34, 3); ctx.fill();
      // 看板アイコン
      ctx.font = Math.max(16, r.h * 0.24) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(f.icon, cx, baseY - bh - r.h * 0.02);
      if (plot.type === 'photo') { // フラッシュ
        if (Math.sin(time * 0.9 + plot.id) > 0.96) {
          ctx.fillStyle = 'rgba(255,255,220,.85)';
          ctx.beginPath(); ctx.arc(cx + bw * 0.4, baseY - bh * 0.7, 9, 0, 6.29); ctx.fill();
        }
      }
    }

    // ---------- 生き物描画 ----------
    function drawAnimal(a, plot, r) {
      var ag = agents[a.id]; if (!ag) return;
      var sp = DATA.speciesById[a.species];
      var unit = Math.min(r.w, r.h) * 0.16 * (BIG[a.species] || SMALL[a.species] || 1);
      var x = r.x + ag.x * r.w;
      var bob = ag.state === 'rest' ? Math.sin(ag.phase) * 0.6 : Math.abs(Math.sin(ag.phase)) * unit * 0.07;
      var swimBob = Math.sin(time * 2.2 + ag.phase) * unit * 0.08;
      var y = r.y + ag.y * r.h - (sp.plan === 'fish' || sp.plan === 'jelly' || sp.plan === 'dolphin' || sp.plan === 'ray' || sp.plan === 'octopus' ? swimBob : bob);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(ag.dir, 1);
      // 影
      var water = ['fish', 'jelly', 'dolphin', 'ray', 'octopus'].indexOf(sp.plan) >= 0;
      ctx.fillStyle = water ? 'rgba(0,30,60,.18)' : 'rgba(0,0,0,.2)';
      ellipse(ctx, 0, unit * 0.52, unit * 0.85, unit * 0.2); ctx.fill();
      var c1 = sp.colors[0], c2 = sp.colors[1];
      var legSwing = (ag.state === 'walk') ? Math.sin(ag.phase) * unit * 0.22 : 0;
      var eatDip = ag.state === 'eat' ? Math.abs(Math.sin(ag.phase * 1.4)) * unit * 0.3 : 0;

      if (sp.plan === 'quad' || sp.plan === 'primate' || sp.plan === 'hopper') {
        // 尾
        ctx.strokeStyle = c2; ctx.lineWidth = unit * 0.13; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-unit * 0.78, -unit * 0.12);
        ctx.quadraticCurveTo(-unit * 1.15, -unit * (0.3 + Math.sin(time * 3 + ag.phase) * 0.12), -unit * 1.22, unit * 0.14);
        ctx.stroke();
        // 脚
        ctx.strokeStyle = shade(c1, -18); ctx.lineWidth = unit * 0.17;
        var legY = unit * 0.5;
        [[-0.52, legSwing], [-0.34, -legSwing], [0.42, -legSwing], [0.58, legSwing]].forEach(function (L) {
          ctx.beginPath(); ctx.moveTo(unit * L[0], unit * 0.18);
          ctx.lineTo(unit * L[0] + L[1] * 0.7, legY); ctx.stroke();
        });
        // 体
        var bg = ctx.createLinearGradient(0, -unit * 0.6, 0, unit * 0.45);
        bg.addColorStop(0, shade(c1, 22)); bg.addColorStop(1, shade(c1, -14));
        ctx.fillStyle = bg;
        ellipse(ctx, 0, -unit * 0.08, unit * 0.85, unit * (sp.plan === 'hopper' ? 0.66 : 0.52), sp.plan === 'hopper' ? -0.35 : 0); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ellipse(ctx, unit * 0.05, unit * 0.14, unit * 0.55, unit * 0.3); ctx.fill();
        drawPattern(sp, unit, c2);
        if (sp.pattern === 'mane') {
          ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(unit * 0.78, -unit * 0.42, unit * 0.52, 0, 6.29); ctx.fill();
          ctx.fillStyle = shade(c2, 18); ctx.beginPath(); ctx.arc(unit * 0.7, -unit * 0.55, unit * 0.4, 0, 6.29); ctx.fill();
        }
        // 頭
        var hx = unit * 0.82, hy = -unit * 0.42 + eatDip;
        if (a.species === 'giraffe') { // 長い首
          ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.34;
          ctx.beginPath(); ctx.moveTo(unit * 0.55, -unit * 0.3); ctx.lineTo(unit * 0.95, -unit * 1.25); ctx.stroke();
          hx = unit * 1.02; hy = -unit * 1.32 + eatDip * 1.6;
          ctx.strokeStyle = c2; ctx.lineWidth = unit * 0.09;
          ctx.beginPath(); ctx.moveTo(hx - unit * 0.08, hy - unit * 0.2); ctx.lineTo(hx - unit * 0.12, hy - unit * 0.42);
          ctx.moveTo(hx + unit * 0.1, hy - unit * 0.2); ctx.lineTo(hx + unit * 0.14, hy - unit * 0.42); ctx.stroke();
        }
        if (a.species === 'elephant') { // 耳と鼻
          ctx.fillStyle = shade(c1, -22);
          ellipse(ctx, unit * 0.62, -unit * 0.4, unit * 0.42, unit * 0.5, 0.25); ctx.fill();
        }
        ctx.fillStyle = shade(c1, 10);
        ctx.beginPath(); ctx.arc(hx, hy, unit * 0.4, 0, 6.29); ctx.fill();
        // 耳
        ctx.fillStyle = shade(c1, -12);
        ctx.beginPath(); ctx.arc(hx - unit * 0.18, hy - unit * 0.34, unit * 0.17, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(hx + unit * 0.16, hy - unit * 0.36, unit * 0.15, 0, 6.29); ctx.fill();
        if (sp.pattern === 'mask') {
          ctx.fillStyle = c2; ellipse(ctx, hx + unit * 0.12, hy - unit * 0.02, unit * 0.26, unit * 0.2, -0.3); ctx.fill();
        }
        // 鼻先
        ctx.fillStyle = shade(c1, 26);
        ellipse(ctx, hx + unit * 0.3, hy + unit * 0.12, unit * 0.24, unit * 0.18); ctx.fill();
        ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(hx + unit * 0.46, hy + unit * 0.08, unit * 0.06, 0, 6.29); ctx.fill();
        if (a.species === 'elephant') {
          ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.2;
          var sway = Math.sin(time * 1.8 + ag.phase) * unit * 0.1;
          ctx.beginPath(); ctx.moveTo(hx + unit * 0.32, hy + unit * 0.1);
          ctx.quadraticCurveTo(hx + unit * 0.55, hy + unit * 0.55, hx + unit * 0.42 + sway, hy + unit * 0.95); ctx.stroke();
          ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = unit * 0.08;
          ctx.beginPath(); ctx.moveTo(hx + unit * 0.3, hy + unit * 0.28);
          ctx.quadraticCurveTo(hx + unit * 0.62, hy + unit * 0.42, hx + unit * 0.72, hy + unit * 0.3); ctx.stroke();
        }
        if (a.species === 'deer' && a.sex === 'm') {
          ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = unit * 0.07;
          ctx.beginPath();
          ctx.moveTo(hx - unit * 0.1, hy - unit * 0.36); ctx.lineTo(hx - unit * 0.3, hy - unit * 0.85);
          ctx.moveTo(hx - unit * 0.22, hy - unit * 0.62); ctx.lineTo(hx - unit * 0.48, hy - unit * 0.72);
          ctx.moveTo(hx + unit * 0.12, hy - unit * 0.36); ctx.lineTo(hx + unit * 0.05, hy - unit * 0.88);
          ctx.moveTo(hx + unit * 0.08, hy - unit * 0.64); ctx.lineTo(hx - unit * 0.14, hy - unit * 0.8);
          ctx.stroke();
        }
        drawEye(hx + unit * 0.14, hy - unit * 0.1, unit, ag.state === 'rest');
        if (a.happy > 78 && ag.state !== 'rest') drawHeart(unit * 0.4, -unit * 1.05 + Math.sin(time * 3 + ag.phase) * 2, unit * 0.16);
      } else if (sp.plan === 'bird') {
        var flap = ag.state === 'walk' ? Math.sin(ag.phase) * 0.5 : Math.sin(ag.phase * 0.7) * 0.18;
        // 脚
        ctx.strokeStyle = '#e08a3b'; ctx.lineWidth = unit * 0.08; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-unit * 0.1, unit * 0.42); ctx.lineTo(-unit * 0.1 + legSwing * 0.5, unit * 0.72);
        ctx.moveTo(unit * 0.16, unit * 0.42); ctx.lineTo(unit * 0.16 - legSwing * 0.5, unit * 0.72); ctx.stroke();
        // 体
        var bg2 = ctx.createLinearGradient(0, -unit * 0.6, 0, unit * 0.5);
        bg2.addColorStop(0, shade(c1, 20)); bg2.addColorStop(1, shade(c1, -12));
        ctx.fillStyle = bg2;
        ellipse(ctx, 0, 0, unit * 0.62, unit * 0.55, -0.25); ctx.fill();
        if (sp.pattern === 'tux') { ctx.fillStyle = c2; ellipse(ctx, unit * 0.16, unit * 0.1, unit * 0.4, unit * 0.44, -0.2); ctx.fill(); }
        // 翼
        ctx.save(); ctx.translate(-unit * 0.05, -unit * 0.12); ctx.rotate(-0.5 - flap * 0.55);
        ctx.fillStyle = shade(c1, -20);
        ellipse(ctx, -unit * 0.34, 0, unit * 0.48, unit * 0.2, 0.35); ctx.fill(); ctx.restore();
        // 首と頭
        var hx2 = unit * 0.52, hy2 = -unit * 0.55 + eatDip;
        if (sp.pattern === 'longneck') {
          ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.17;
          ctx.beginPath(); ctx.moveTo(unit * 0.35, -unit * 0.2);
          ctx.quadraticCurveTo(unit * 0.75, -unit * 0.6, unit * 0.62, -unit * 1.05 + eatDip); ctx.stroke();
          hx2 = unit * 0.66; hy2 = -unit * 1.1 + eatDip;
        }
        ctx.fillStyle = shade(c1, 12);
        ctx.beginPath(); ctx.arc(hx2, hy2, unit * 0.32, 0, 6.29); ctx.fill();
        ctx.fillStyle = a.species === 'puffin' ? '#e07b2e' : '#f2a63b';
        ctx.beginPath(); ctx.moveTo(hx2 + unit * 0.26, hy2 - unit * 0.06);
        ctx.lineTo(hx2 + unit * 0.62, hy2 + unit * 0.08); ctx.lineTo(hx2 + unit * 0.24, hy2 + unit * 0.18); ctx.closePath(); ctx.fill();
        drawEye(hx2 + unit * 0.1, hy2 - unit * 0.1, unit, ag.state === 'rest');
      } else if (sp.plan === 'fish' || sp.plan === 'dolphin') {
        var wag = Math.sin(ag.phase * 1.7) * unit * 0.22;
        // 尾
        ctx.fillStyle = shade(c1, -16);
        ctx.beginPath(); ctx.moveTo(-unit * 0.72, 0);
        ctx.lineTo(-unit * 1.18, -unit * 0.42 + wag); ctx.lineTo(-unit * 1.05, wag * 0.4);
        ctx.lineTo(-unit * 1.18, unit * 0.42 + wag); ctx.closePath(); ctx.fill();
        // 体
        var fg = ctx.createLinearGradient(0, -unit * 0.5, 0, unit * 0.5);
        fg.addColorStop(0, shade(c1, 24)); fg.addColorStop(0.55, c1); fg.addColorStop(1, shade(c2, 6));
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-unit * 0.85, 0);
        ctx.quadraticCurveTo(-unit * 0.2, -unit * 0.55, unit * 0.55, -unit * 0.34);
        ctx.quadraticCurveTo(unit * 1.0, -unit * 0.1, unit * 0.98, unit * 0.05);
        ctx.quadraticCurveTo(unit * 0.5, unit * 0.48, -unit * 0.2, unit * 0.42);
        ctx.quadraticCurveTo(-unit * 0.7, unit * 0.3, -unit * 0.85, 0);
        ctx.fill();
        // 背ビレ・胸ビレ
        ctx.fillStyle = shade(c1, -24);
        ctx.beginPath(); ctx.moveTo(-unit * 0.15, -unit * 0.42);
        ctx.quadraticCurveTo(unit * 0.12, -unit * 0.78, unit * 0.34, -unit * 0.4); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(unit * 0.22, unit * 0.24); ctx.rotate(0.6 + Math.sin(ag.phase * 1.7) * 0.3);
        ellipse(ctx, unit * 0.16, 0, unit * 0.3, unit * 0.12); ctx.fill(); ctx.restore();
        drawPattern(sp, unit, c2, true);
        if (a.species === 'angler') {
          ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.07;
          ctx.beginPath(); ctx.moveTo(unit * 0.5, -unit * 0.36);
          ctx.quadraticCurveTo(unit * 0.95, -unit * 0.85, unit * 1.2, -unit * 0.55); ctx.stroke();
          var glow = ctx.createRadialGradient(unit * 1.2, -unit * 0.55, 1, unit * 1.2, -unit * 0.55, unit * 0.5);
          glow.addColorStop(0, 'rgba(255,240,160,.95)'); glow.addColorStop(1, 'rgba(255,240,160,0)');
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(unit * 1.2, -unit * 0.55, unit * 0.5, 0, 6.29); ctx.fill();
        }
        if (a.species === 'seahorse') {
          ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.16;
          ctx.beginPath(); ctx.moveTo(-unit * 0.5, unit * 0.3);
          ctx.quadraticCurveTo(-unit * 0.9, unit * 0.8, -unit * 0.35, unit * 0.95); ctx.stroke();
        }
        drawEye(unit * 0.62, -unit * 0.12, unit, false);
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = unit * 0.05;
        ctx.beginPath(); ctx.arc(unit * 0.42, 0, unit * 0.3, -1.1, 1.1); ctx.stroke(); // えら
      } else if (sp.plan === 'jelly') {
        var pulse = 1 + Math.sin(time * 2.6 + ag.phase) * 0.1;
        ctx.globalAlpha = 0.82;
        var jg = ctx.createRadialGradient(0, -unit * 0.3, 2, 0, 0, unit * 0.85);
        jg.addColorStop(0, 'rgba(255,255,255,.95)'); jg.addColorStop(0.45, c1); jg.addColorStop(1, c2);
        ctx.fillStyle = jg;
        ctx.beginPath();
        ctx.arc(0, 0, unit * 0.72 * pulse, Math.PI, 0);
        ctx.quadraticCurveTo(unit * 0.72 * pulse, unit * 0.28, unit * 0.4, unit * 0.2);
        ctx.quadraticCurveTo(0, unit * 0.38, -unit * 0.4, unit * 0.2);
        ctx.quadraticCurveTo(-unit * 0.72 * pulse, unit * 0.28, -unit * 0.72 * pulse, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)';
        ellipse(ctx, -unit * 0.24, -unit * 0.34, unit * 0.2, unit * 0.12, -0.5); ctx.fill();
        ctx.strokeStyle = c2; ctx.lineWidth = unit * 0.07; ctx.lineCap = 'round';
        for (var t = -3; t <= 3; t++) {
          ctx.beginPath(); ctx.moveTo(t * unit * 0.17, unit * 0.2);
          ctx.bezierCurveTo(t * unit * 0.17 + Math.sin(time * 3 + t) * unit * 0.14, unit * 0.55,
            t * unit * 0.17 - Math.sin(time * 3 + t) * unit * 0.14, unit * 0.85,
            t * unit * 0.15 + Math.sin(time * 2.4 + t * 1.3) * unit * 0.18, unit * 1.15);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (sp.plan === 'turtle') {
        ctx.fillStyle = shade(c1, -8);
        [[-0.55, -0.42], [0.5, -0.45], [-0.55, 0.42], [0.5, 0.45]].forEach(function (L, idx) {
          ctx.save(); ctx.translate(unit * L[0], unit * L[1]);
          ctx.rotate(Math.sin(ag.phase + idx * 1.7) * 0.35);
          ellipse(ctx, 0, 0, unit * 0.3, unit * 0.15, L[1] > 0 ? 0.6 : -0.6); ctx.fill(); ctx.restore();
        });
        var tg = ctx.createRadialGradient(-unit * 0.2, -unit * 0.25, 2, 0, 0, unit * 0.95);
        tg.addColorStop(0, shade(c1, 30)); tg.addColorStop(1, shade(c1, -20));
        ctx.fillStyle = tg; ellipse(ctx, 0, 0, unit * 0.88, unit * 0.62); ctx.fill();
        ctx.strokeStyle = c2; ctx.lineWidth = unit * 0.05;
        ellipse(ctx, 0, 0, unit * 0.55, unit * 0.38); ctx.stroke();
        ellipse(ctx, 0, 0, unit * 0.26, unit * 0.18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-unit * 0.85, 0); ctx.lineTo(unit * 0.85, 0); ctx.stroke();
        ctx.fillStyle = shade(c1, 14);
        ctx.beginPath(); ctx.arc(unit * 0.98, 0, unit * 0.26, 0, 6.29); ctx.fill();
        drawEye(unit * 1.06, -unit * 0.08, unit, ag.state === 'rest');
      } else if (sp.plan === 'octopus') {
        ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.16; ctx.lineCap = 'round';
        for (var o = -3; o <= 3; o++) {
          ctx.beginPath(); ctx.moveTo(o * unit * 0.15, unit * 0.32);
          ctx.quadraticCurveTo(o * unit * 0.26 + Math.sin(time * 2.6 + o * 1.4) * unit * 0.16, unit * 0.72,
            o * unit * 0.3 + Math.cos(time * 2.2 + o) * unit * 0.2, unit * 0.95);
          ctx.stroke();
        }
        var og = ctx.createRadialGradient(-unit * 0.18, -unit * 0.4, 2, 0, 0, unit * 0.85);
        og.addColorStop(0, shade(c1, 32)); og.addColorStop(1, shade(c1, -16));
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(0, unit * 0.05, unit * 0.66, Math.PI * 0.95, Math.PI * 2.05);
        ctx.quadraticCurveTo(unit * 0.55, unit * 0.5, 0, unit * 0.46);
        ctx.quadraticCurveTo(-unit * 0.55, unit * 0.5, -unit * 0.66, unit * 0.05); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        for (var s2 = 0; s2 < 5; s2++) { ctx.beginPath(); ctx.arc((hash(a.id + s2) - 0.5) * unit, -unit * (0.1 + hash(s2 * 3 + a.id) * 0.35), unit * 0.07, 0, 6.29); ctx.fill(); }
        drawEye(unit * 0.3, -unit * 0.05, unit, false);
        drawEye(-unit * 0.3, -unit * 0.05, unit, false);
      } else if (sp.plan === 'ray') {
        var flap2 = Math.sin(ag.phase * 1.3) * unit * 0.34;
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(unit * 0.95, 0);
        ctx.quadraticCurveTo(unit * 0.1, -unit * 0.95 - flap2, -unit * 0.75, -unit * 0.25);
        ctx.quadraticCurveTo(-unit * 0.95, 0, -unit * 0.75, unit * 0.25);
        ctx.quadraticCurveTo(unit * 0.1, unit * 0.95 + flap2, unit * 0.95, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.28)';
        ellipse(ctx, unit * 0.05, 0, unit * 0.55, unit * 0.3); ctx.fill();
        ctx.strokeStyle = shade(c1, -20); ctx.lineWidth = unit * 0.06;
        ctx.beginPath(); ctx.moveTo(-unit * 0.8, 0);
        ctx.quadraticCurveTo(-unit * 1.5, Math.sin(ag.phase) * unit * 0.2, -unit * 1.9, Math.sin(ag.phase + 1) * unit * 0.3); ctx.stroke();
        drawEye(unit * 0.66, -unit * 0.14, unit, false);
      } else if (sp.plan === 'reptile') {
        ctx.strokeStyle = c1; ctx.lineWidth = unit * 0.22; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-unit * 0.7, 0);
        ctx.quadraticCurveTo(-unit * 1.35, Math.sin(ag.phase) * unit * 0.22, -unit * 1.75, Math.sin(ag.phase + 1.2) * unit * 0.3); ctx.stroke();
        ctx.strokeStyle = shade(c1, -18); ctx.lineWidth = unit * 0.14;
        [[-0.45, legSwing], [0.45, -legSwing]].forEach(function (L) {
          ctx.beginPath(); ctx.moveTo(unit * L[0], unit * 0.2); ctx.lineTo(unit * L[0] + L[1], unit * 0.52); ctx.stroke();
        });
        var rg = ctx.createLinearGradient(0, -unit * 0.4, 0, unit * 0.4);
        rg.addColorStop(0, shade(c1, 20)); rg.addColorStop(1, shade(c1, -16));
        ctx.fillStyle = rg; ellipse(ctx, 0, 0, unit * 0.92, unit * 0.4); ctx.fill();
        ctx.fillStyle = shade(c1, -24);
        for (var b = 0; b < 6; b++) {
          ctx.beginPath();
          var bx2 = -unit * 0.7 + b * unit * 0.26;
          ctx.moveTo(bx2, -unit * 0.34); ctx.lineTo(bx2 + unit * 0.1, -unit * 0.52); ctx.lineTo(bx2 + unit * 0.2, -unit * 0.32);
          ctx.fill();
        }
        ctx.fillStyle = shade(c1, 8);
        ellipse(ctx, unit * 0.95, -unit * 0.02, unit * 0.42, unit * 0.24); ctx.fill();
        ctx.fillStyle = '#fff';
        for (var th = 0; th < 4; th++) {
          ctx.beginPath(); var tx2 = unit * (0.78 + th * 0.16);
          ctx.moveTo(tx2, unit * 0.12); ctx.lineTo(tx2 + unit * 0.05, unit * 0.24); ctx.lineTo(tx2 + unit * 0.1, unit * 0.12); ctx.fill();
        }
        drawEye(unit * 0.82, -unit * 0.16, unit, ag.state === 'rest');
      }
      ctx.restore();
      // 名前（選択中区画だけ）
      if (selectedPlot === plot.id) {
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        var tw = ctx.measureText(a.name).width + 8;
        rr(ctx, x - tw / 2, y - unit * 1.75 - 8, tw, 15, 7);
        ctx.fillStyle = 'rgba(20,40,35,.65)'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(a.name, x, y - unit * 1.75 + 3);
      }
    }
    function drawPattern(sp, unit, c2, fish) {
      ctx.save();
      ctx.beginPath(); ellipse(ctx, 0, fish ? 0 : -unit * 0.08, unit * 0.85, unit * (fish ? 0.48 : 0.52)); ctx.clip();
      if (sp.pattern === 'stripes') {
        ctx.strokeStyle = c2; ctx.lineWidth = unit * 0.13; ctx.globalAlpha = 0.85;
        for (var i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(i * unit * 0.34, -unit * 0.62);
          ctx.quadraticCurveTo(i * unit * 0.34 + unit * 0.12, 0, i * unit * 0.34, unit * 0.55); ctx.stroke();
        }
      } else if (sp.pattern === 'spots') {
        ctx.fillStyle = c2; ctx.globalAlpha = 0.55;
        for (var j = 0; j < 9; j++) {
          var px = (hash(j * 7 + sp.id.length) - 0.5) * unit * 1.5;
          var py = (hash(j * 13 + sp.id.length) - 0.5) * unit * 0.75;
          ctx.beginPath(); ctx.arc(px, py, unit * (0.07 + hash(j) * 0.07), 0, 6.29); ctx.fill();
        }
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function drawEye(x, y, unit, closed) {
      if (closed) {
        ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = Math.max(1.2, unit * 0.05); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - unit * 0.09, y); ctx.quadraticCurveTo(x, y + unit * 0.07, x + unit * 0.09, y); ctx.stroke();
        return;
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, unit * 0.11, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + unit * 0.03, y, unit * 0.065, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + unit * 0.055, y - unit * 0.03, unit * 0.025, 0, 6.29); ctx.fill();
    }
    function drawHeart(x, y, s) {
      ctx.fillStyle = 'rgba(255,105,150,.9)';
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.7, y - s * 1.25, x, y - s * 0.45);
      ctx.bezierCurveTo(x + s * 0.7, y - s * 1.25, x + s * 1.5, y - s * 0.2, x, y + s * 0.9);
      ctx.fill();
    }
    function shade(hex, amt) {
      var n = parseInt(hex.slice(1), 16);
      var r = Math.max(0, Math.min(255, (n >> 16) + amt));
      var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
      var b = Math.max(0, Math.min(255, (n & 255) + amt));
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    function drawVisitor(v) {
      var x = v.x * W, y = v.y * H, s = Math.min(W, H) * 0.028;
      var bob = v.stand > 0 ? Math.sin(v.phase) * 0.5 : Math.abs(Math.sin(v.phase)) * s * 0.16;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ellipse(ctx, x, y + s * 0.95, s * 0.55, s * 0.18); ctx.fill();
      // 脚
      ctx.strokeStyle = '#4a4a5e'; ctx.lineWidth = s * 0.24; ctx.lineCap = 'round';
      var swing = v.stand > 0 ? 0 : Math.sin(v.phase) * s * 0.34;
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.3); ctx.lineTo(x + swing, y + s * 0.92);
      ctx.moveTo(x, y + s * 0.3); ctx.lineTo(x - swing, y + s * 0.92); ctx.stroke();
      // 体
      ctx.fillStyle = 'hsl(' + v.hue + ',62%,58%)';
      rr(ctx, x - s * 0.42, y - s * 0.55 - bob, s * 0.84, s * 0.95, s * 0.3); ctx.fill();
      // 腕
      ctx.strokeStyle = 'hsl(' + v.hue + ',55%,48%)'; ctx.lineWidth = s * 0.2;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.4, y - s * 0.35 - bob); ctx.lineTo(x - s * 0.62, y + s * 0.12 - swing * 0.4);
      ctx.moveTo(x + s * 0.4, y - s * 0.35 - bob); ctx.lineTo(x + s * 0.62, y + s * 0.12 + swing * 0.4); ctx.stroke();
      // 頭と帽子
      ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(x, y - s * 0.88 - bob, s * 0.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'hsl(' + ((v.hue + 140) % 360) + ',65%,55%)';
      ctx.beginPath(); ctx.arc(x, y - s * 0.98 - bob, s * 0.42, Math.PI, 0); ctx.fill();
      ctx.fillRect(x - s * 0.55, y - s * 1.0 - bob, s * 1.1, s * 0.12);
    }

    function draw() {
      var st = getState();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var season = Sim.seasonOf(st.day);
      // 地面
      var groundColors = { spring: ['#b5dd9a', '#8fc474'], summer: ['#a5d98b', '#7ab864'], autumn: ['#d9c98b', '#b8a45e'], winter: ['#e8f0f2', '#c4d6da'] };
      var gg = ctx.createLinearGradient(0, 0, 0, H);
      gg.addColorStop(0, groundColors[season][0]); gg.addColorStop(1, groundColors[season][1]);
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      var L = layout();
      // 通路
      ctx.fillStyle = season === 'winter' ? '#d8e2e4' : '#ecdcb4';
      for (var c = 0; c < 3; c++) {
        var x = L.rects[c].x + L.rects[c].w + L.gap * 0.14;
        rr(ctx, x, L.pad * 0.4, L.gap * 0.72, H - L.pad * 0.8, 8); ctx.fill();
      }
      for (var rw = 0; rw < 2; rw++) {
        var y = L.rects[rw * 4].y + L.rects[rw * 4].h + L.gap * 0.14;
        rr(ctx, L.pad * 0.4, y, W - L.pad * 0.8, L.gap * 0.72, 8); ctx.fill();
      }
      // 入口
      ctx.fillStyle = '#8a6238';
      rr(ctx, W / 2 - 34, H - 15, 68, 15, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🚪 入口', W / 2, H - 4.5);

      st.plots.forEach(function (plot) { drawPlotBase(st, plot, L.rects[plot.id]); });
      st.plots.forEach(function (plot) {
        if (plot.type && DATA.FACILITIES[plot.type].kind === 'service') drawService(plot, L.rects[plot.id]);
      });
      // 生き物（y順）
      var sorted = st.animals.slice().sort(function (a, b) {
        var aa = agents[a.id], bb = agents[b.id];
        return ((a.plot * 10) + (aa ? aa.y : 0)) - ((b.plot * 10) + (bb ? bb.y : 0));
      });
      sorted.forEach(function (a) { drawAnimal(a, st.plots[a.plot], L.rects[a.plot]); });
      visitors.slice().sort(function (a, b) { return a.y - b.y; }).forEach(drawVisitor);

      // 時刻の光
      var hour = st.hour;
      if (hour < 10 || hour > 17) {
        var warm = hour < 10 ? (10 - hour) / 1.2 : (hour - 17) / 2.4;
        ctx.fillStyle = 'rgba(255,160,80,' + Math.min(0.22, warm * 0.2) + ')';
        ctx.fillRect(0, 0, W, H);
      }
      if (st.weather === 'cloudy' || st.weather === 'rain') { ctx.fillStyle = 'rgba(90,110,130,.16)'; ctx.fillRect(0, 0, W, H); }
      if (st.weather === 'heat') { ctx.fillStyle = 'rgba(255,190,90,.13)'; ctx.fillRect(0, 0, W, H); }
      // 天候パーティクル
      if (st.weather === 'rain') {
        ctx.strokeStyle = 'rgba(170,210,240,.75)'; ctx.lineWidth = 1.3;
        particles.forEach(function (p) {
          var px = ((p.x + time * 0.06 * p.s) % 1) * W, py = ((p.y + time * 0.55 * p.s) % 1) * H;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 3, py + 11); ctx.stroke();
        });
      } else if (st.weather === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        particles.forEach(function (p) {
          var px = ((p.x + Math.sin(time + p.o) * 0.012) % 1) * W, py = ((p.y + time * 0.05 * p.s) % 1) * H;
          ctx.beginPath(); ctx.arc(px, py, 1.6 + p.s * 1.6, 0, 6.29); ctx.fill();
        });
      } else if (st.weather === 'sunny' && season === 'spring') {
        ctx.fillStyle = 'rgba(255,183,213,.75)';
        particles.slice(0, 36).forEach(function (p) {
          var px = ((p.x + time * 0.02 * p.s + Math.sin(time * 1.4 + p.o) * 0.01) % 1) * W;
          var py = ((p.y + time * 0.035 * p.s) % 1) * H;
          ctx.save(); ctx.translate(px, py); ctx.rotate(time + p.o);
          ellipse(ctx, 0, 0, 4, 2.2); ctx.fill(); ctx.restore();
        });
      }
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
      var st = getState();
      ensureAgents(st);
      if (!root.__parkPaused) update(dt, st);
      draw();
    }

    canvas.addEventListener('pointerdown', function (ev) {
      var rect = canvas.getBoundingClientRect();
      var x = ev.clientX - rect.left, y = ev.clientY - rect.top;
      var st = getState(), L = layout();
      // 生き物優先
      var best = null, bestDist = 30;
      st.animals.forEach(function (a) {
        var ag = agents[a.id]; if (!ag) return;
        var r = L.rects[a.plot];
        var ax = r.x + ag.x * r.w, ay = r.y + ag.y * r.h;
        var d = Math.hypot(ax - x, ay - y);
        if (d < bestDist) { bestDist = d; best = a; }
      });
      if (best) { onTap({ kind: 'animal', animal: best, plot: best.plot }); return; }
      for (var i = 0; i < 12; i++) {
        var r2 = L.rects[i];
        if (x >= r2.x && x <= r2.x + r2.w && y >= r2.y && y <= r2.y + r2.h) {
          onTap({ kind: 'plot', plot: i }); return;
        }
      }
    });

    return {
      start: function () { resize(); if (!raf) raf = requestAnimationFrame(frame); },
      stop: function () { if (raf) cancelAnimationFrame(raf); raf = null; },
      resize: resize,
      setSelected: function (id) { selectedPlot = id; },
      setBuildMode: function (v) { buildMode = v; }
    };
  }

  root.ParkRender = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
