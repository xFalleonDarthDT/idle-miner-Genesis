export const STANDALONE_HTML = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Мега Завод — Idle Tycoon</title>
  <style>
    :root {
      --bg: #111419;
      --panel: #181c23;
      --card: #1e242e;
      --border: rgba(255,255,255,0.11);
      --text: #f8fafc;
      --muted: #94a3b8;
      --amber: #f59e0b;
      --emerald: #10b981;
      --sky: #38bdf8;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
      background: var(--bg); color: var(--text);
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      -webkit-tap-highlight-color: transparent;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
    .app { display: flex; flex-direction: column; height: 100%; width: 100%; }
    header {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 8px 12px; background: #14181f; border-bottom: 1px solid var(--border); flex-shrink: 0;
    }
    .stats { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .cash-val { font-size: 18px; font-weight: 800; color: #fff; line-height: 1.1; white-space: nowrap; }
    .rate-val { font-size: 11px; font-weight: 700; color: #34d399; white-space: nowrap; }
    .gems-val { font-size: 12px; font-weight: 700; color: #6ee7b7; white-space: nowrap; }
    .controls { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .seg { display: flex; background: #1e242e; border: 1px solid var(--border); border-radius: 8px; padding: 2px; }
    .seg button {
      border: 0; background: transparent; color: #cbd5e1; font-weight: 700; font-size: 12px;
      padding: 6px 9px; border-radius: 6px; cursor: pointer;
    }
    .seg button.active { background: linear-gradient(180deg, #fbbf24, #d97706); color: #0f1318; }
    .icon-btn {
      width: 38px; height: 38px; border-radius: 8px; border: 1px solid var(--border);
      background: #1e242e; color: #e2e8f0; cursor: pointer; font-size: 16px; display: inline-flex;
      align-items: center; justify-content: center;
    }
    .icon-btn:hover { border-color: rgba(245,158,11,0.6); color: #fbbf24; }
    main { display: grid; flex: 1; min-height: 0; grid-template-rows: 46% 54%; }
    @media (min-width: 980px) {
      main { grid-template-rows: 1fr; grid-template-columns: 1.35fr 1fr; }
    }
    .canvas-wrap { position: relative; background: #0f1318; min-height: 0; overflow: hidden; }
    canvas { display: block; width: 100%; height: 100%; cursor: pointer; touch-action: manipulation; }
    .combo-badge {
      position: absolute; top: 10px; left: 10px; padding: 4px 10px; border-radius: 8px;
      background: rgba(15,19,24,0.88); border: 1px solid rgba(251,191,36,0.55);
      color: #fde047; font-weight: 800; font-size: 12px; pointer-events: none; display: none;
    }
    .panel {
      display: flex; flex-direction: column; min-height: 0;
      background: var(--panel); border-top: 1px solid var(--border);
    }
    @media (min-width: 980px) { .panel { border-top: 0; border-left: 1px solid var(--border); } }
    .tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 6px; background: #14181f; border-bottom: 1px solid var(--border); }
    .tabs button {
      min-height: 38px; border: 0; border-radius: 7px; font-size: 12px; font-weight: 700; cursor: pointer;
      background: #1e242e; color: #cbd5e1;
    }
    .tabs button.active { background: linear-gradient(180deg, #fbbf24, #d97706); color: #0f1318; }
    .scroll { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
    .card {
      background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 11px;
      display: flex; flex-direction: column; gap: 8px;
    }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .title { font-weight: 800; font-size: 14px; color: #fff; }
    .sub { font-size: 11px; color: var(--muted); }
    .btn {
      position: relative; overflow: hidden; min-height: 44px; border-radius: 9px; padding: 6px 13px;
      font-weight: 800; font-size: 12px; cursor: pointer; border: 1px solid transparent;
      display: inline-flex; flex-direction: column; align-items: center; justify-content: center;
      white-space: nowrap; flex-shrink: 0; text-align: center;
    }
    .btn:active:not(:disabled) { transform: translateY(1px); }
    .btn-amber-ready {
      background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
      color: #0f1318; border-color: #fde68a; border-bottom: 3px solid #92400e;
      box-shadow: 0 4px 12px rgba(245, 158, 11, 0.25);
    }
    .btn-emerald-ready {
      background: linear-gradient(180deg, #34d399 0%, #059669 100%);
      color: #051610; border-color: #a7f3d0; border-bottom: 3px solid #065f46;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25);
    }
    .btn-amber-wait {
      background: linear-gradient(180deg, #2b2319 0%, #1f1b18 100%);
      color: #fcd34d; border-color: rgba(245, 158, 11, 0.4); border-bottom: 3px solid rgba(180, 83, 9, 0.55);
      cursor: not-allowed;
    }
    .btn-emerald-wait {
      background: linear-gradient(180deg, #172a25 0%, #14201d 100%);
      color: #6ee7b7; border-color: rgba(16, 185, 129, 0.38); border-bottom: 3px solid rgba(6, 95, 70, 0.55);
      cursor: not-allowed;
    }
    .btn-fill {
      position: absolute; left: 0; bottom: 0; height: 4px; pointer-events: none;
    }
    .bar-bg { width: 100%; height: 6px; border-radius: 99px; background: rgba(0,0,0,0.45); overflow: hidden; }
    .bar-fg { height: 100%; border-radius: 99px; }
    .avatar {
      width: 44px; height: 44px; border-radius: 9px; flex-shrink: 0; display: flex;
      align-items: center; justify-content: center; font-weight: 800; border: 2px solid rgba(255,255,255,0.2);
    }
    .modal-bg {
      position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.75);
      display: none; align-items: center; justify-content: center; padding: 16px;
    }
    .modal-bg.open { display: flex; }
    .modal {
      width: 100%; max-width: 390px; background: #181c23; border: 1px solid rgba(255,255,255,0.16);
      border-radius: 14px; padding: 20px; display: flex; flex-direction: column; gap: 12px;
    }
    .title-screen {
      position: fixed; inset: 0; z-index: 60; background: radial-gradient(circle at 70% 25%, #2c2419 0%, #0f1318 70%);
      display: flex; align-items: center; padding: 24px;
    }
    .title-card { max-width: 460px; }
    .title-card h1 { font-size: 38px; line-height: 1.05; margin: 0 0 12px; }
    .title-card p { color: #cbd5e1; font-size: 14px; line-height: 1.5; margin: 0 0 20px; }
  </style>
</head>
<body>
  <div id="titleScreen" class="title-screen">
    <div class="title-card">
      <div style="color:#fbbf24;font-weight:800;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:8px;">Индустриальная империя</div>
      <h1>Мега Завод:<br/>Idle Tycoon</h1>
      <p>Стройте автоматизированные цеха, нанимайте менеджеров, ловите золотых дронов снабжения и открывайте звёзды престижа.</p>
      <button id="startBtn" class="btn btn-amber-ready" style="padding:12px 24px;font-size:15px;">Начать смену</button>
    </div>
  </div>

  <div class="app">
    <header>
      <div class="stats">
        <div>
          <div id="cashVal" class="cash-val mono">0 ₽</div>
          <div id="rateVal" class="rate-val mono">+0 ₽/с</div>
        </div>
        <div id="gemsVal" class="gems-val mono">💎 10</div>
        <div id="starsVal" class="gems-val mono" style="color:#fbbf24;">★ 0</div>
      </div>
      <div class="controls">
        <div class="seg" id="buySeg">
          <button data-mode="1" class="active">x1</button>
          <button data-mode="10">x10</button>
          <button data-mode="max">MAX</button>
        </div>
        <button id="settingsBtn" class="icon-btn" title="Настройки">⚙️</button>
      </div>
    </header>

    <main>
      <div class="canvas-wrap">
        <canvas id="factoryCanvas"></canvas>
        <div id="comboBadge" class="combo-badge mono">КОМБО x1.0</div>
      </div>
      <div class="panel">
        <div class="tabs" id="tabBar">
          <button data-tab="stations" class="active">Цеха</button>
          <button data-tab="managers">Менеджеры</button>
          <button data-tab="upgrades">Улучшения</button>
          <button data-tab="prestige">Престиж</button>
        </div>
        <div class="scroll" id="panelBody"></div>
      </div>
    </main>
  </div>

  <div id="settingsModal" class="modal-bg">
    <div class="modal">
      <div class="row">
        <div class="title" style="font-size:18px;">Настройки игры</div>
        <button id="closeSettings" class="icon-btn">✕</button>
      </div>
      <div>
        <div class="sub" style="margin-bottom:6px;">Качество графики</div>
        <div class="seg" id="gfxSeg" style="display:grid;grid-template-columns:repeat(3,1fr);">
          <button data-gfx="low">Низкая</button>
          <button data-gfx="medium">Средняя</button>
          <button data-gfx="ultra" class="active">Ультра</button>
        </div>
      </div>
      <button id="fsBtn" class="btn btn-emerald-ready">⛶ Полноэкранный режим</button>
      <button id="muteBtn" class="btn btn-amber-ready">🔊 Звук: Вкл</button>
      <button id="resetBtn" class="btn btn-amber-wait" style="color:#fda4af;border-color:rgba(244,63,94,0.4);">↺ Сбросить прогресс</button>
    </div>
  </div>

<script>
(() => {
  const STATIONS = [
    { id: 'quarry', name: 'Базальтовый карьер', color: '#f59e0b', crate: '#fbbf24', unlock: 0, baseCost: 12, growth: 1.14, out: 6, sec: 1.6, mgr: 'Петрович', role: 'Гл. инженер', mgrCost: 85, perk: 'speed', icon: '⛏️' },
    { id: 'crusher', name: 'Дробильный цех', color: '#10b981', crate: '#34d399', unlock: 220, baseCost: 95, growth: 1.15, out: 42, sec: 2.2, mgr: 'Алина Вектор', role: 'Логист', mgrCost: 650, perk: 'discount', icon: '⚙️' },
    { id: 'smelter', name: 'Плавильня слитков', color: '#f97316', crate: '#fb923c', unlock: 2800, baseCost: 980, growth: 1.15, out: 310, sec: 2.8, mgr: 'Мастер Титан', role: 'Металлург', mgrCost: 7500, perk: 'profit', icon: '🔥' },
    { id: 'assembly', name: 'Робо-сборка', color: '#38bdf8', crate: '#7dd3fc', unlock: 34000, baseCost: 11500, growth: 1.15, out: 2400, sec: 3.4, mgr: 'Доктор Кибер', role: 'Робототехник', mgrCost: 95000, perk: 'speed', icon: '🤖' },
    { id: 'logistics', name: 'Дрон-терминал', color: '#a78bfa', crate: '#c4b5fd', unlock: 420000, baseCost: 140000, growth: 1.16, out: 19500, sec: 4.0, mgr: 'Капитан Скай', role: 'Диспетчер', mgrCost: 1100000, perk: 'profit', icon: '🚁' },
    { id: 'reactor', name: 'Изумрудный реактор', color: '#22c55e', crate: '#4ade80', unlock: 5500000, baseCost: 1850000, growth: 1.16, out: 185000, sec: 4.8, mgr: 'Проф. Люмен', role: 'Ядерщик', mgrCost: 14000000, perk: 'profit', icon: '⚛️' }
  ];
  const UPGRADES = [
    { id: 'tap3', name: 'Титановые перчатки', desc: 'Ручной клик x3', cost: 150, cur: 'cash', target: 'click', mult: 3 },
    { id: 'all2', name: 'Магнитные конвейеры', desc: 'Все цеха x2 дохода', cost: 3500, cur: 'cash', target: 'all', mult: 2 },
    { id: 'tap4', name: 'Импульсный пульт', desc: 'Ручной клик x4', cost: 45000, cur: 'cash', target: 'click', mult: 4 },
    { id: 'grid', name: 'Умная энергосеть', desc: 'Все цеха x2.5 дохода', cost: 680000, cur: 'cash', target: 'all', mult: 2.5 },
    { id: 'gem3', name: 'Премиум-контракт', desc: 'Весь завод x3 за 💎', cost: 15, cur: 'gems', target: 'all', mult: 3 }
  ];
  const SAVE_KEY = 'mega_factory_standalone_v1';
  const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400];

  function freshState() {
    const stations = {};
    STATIONS.forEach((s, i) => {
      stations[s.id] = { unlocked: i === 0, level: i === 0 ? 1 : 0, mgr: false, prog: 0, boost: 0, cd: 0 };
    });
    return { cash: 0, life: 0, gems: 10, stars: 0, upgs: [], stations, gfx: 'ultra', muted: false };
  }
  let state = (() => {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      return raw && raw.stations ? Object.assign(freshState(), raw) : freshState();
    } catch { return freshState(); }
  })();
  let buyMode = 1, activeTab = 'stations', tapStreak = 0, comboTimer = 0;

  const fmt = (v) => {
    if (!isFinite(v) || v < 0) return '0 ₽';
    if (v < 1000) return Math.floor(v) + ' ₽';
    const suf = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
    let i = 0; while (v >= 1000 && i < suf.length - 1) { v /= 1000; i++; }
    return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + suf[i] + ' ₽';
  };
  const milestoneMult = (lvl) => MILESTONES.reduce((m, x) => lvl >= x ? m * 2 : m, 1);
  const nextMilestone = (lvl) => {
    let prev = 0;
    for (const m of MILESTONES) { if (lvl < m) return { prev, next: m }; prev = m; }
    const next = Math.floor(lvl / 100) * 100 + 100;
    return { prev: next - 100, next };
  };
  const globalMult = () => {
    let m = 1 + state.stars * 0.25;
    state.upgs.forEach(id => { const u = UPGRADES.find(x => x.id === id); if (u && u.target === 'all') m *= u.mult; });
    return m;
  };
  const clickMult = () => {
    let m = 1;
    state.upgs.forEach(id => { const u = UPGRADES.find(x => x.id === id); if (u && u.target === 'click') m *= u.mult; });
    return m;
  };
  const comboMult = () => tapStreak < 4 ? 1 : Math.min(3, 1 + Math.floor(tapStreak / 4) * 0.25);
  const stationOut = (def) => {
    const p = state.stations[def.id];
    if (!p || !p.unlocked || p.level <= 0) return 0;
    let m = globalMult() * milestoneMult(p.level);
    if (p.mgr && def.perk === 'profit') m *= 1.45;
    if (p.boost > 0) m *= 3;
    return def.out * p.level * m;
  };
  const stationSec = (def, p) => def.sec / ((p.mgr && def.perk === 'speed' ? 1.35 : 1) * (p.boost > 0 ? 1.6 : 1));
  const stationRate = (def) => {
    const p = state.stations[def.id];
    return p && p.unlocked && p.level > 0 ? stationOut(def) / stationSec(def, p) : 0;
  };
  const autoRate = () => STATIONS.reduce((s, d) => state.stations[d.id]?.mgr ? s + stationRate(d) : s, 0);
  const upgCost = (def, lvl, count, disc) => {
    const first = def.baseCost * Math.pow(def.growth, lvl);
    return Math.ceil(first * ((Math.pow(def.growth, count) - 1) / (def.growth - 1)) * disc);
  };
  const maxBuy = (def, lvl, cash, disc) => {
    const first = def.baseCost * Math.pow(def.growth, lvl) * disc;
    if (cash < first) return { count: 0, cost: first };
    let c = Math.max(1, Math.min(400, Math.floor(Math.log(1 + (cash * (def.growth - 1)) / first) / Math.log(def.growth))));
    let cost = upgCost(def, lvl, c, disc);
    while (cost > cash && c > 0) { c--; cost = upgCost(def, lvl, c, disc); }
    return { count: c, cost };
  };

  let audioCtx = null;
  function beep(freq, endFreq, dur) {
    if (state.muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      o.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + dur);
      g.gain.setValueAtTime(0.08, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur + 0.01);
    } catch {}
  }

  // Canvas Engine
  const canvas = document.getElementById('factoryCanvas');
  const ctx = canvas.getContext('2d');
  const floats = [], sparks = [], steam = [];
  const drone = { active: false, x: -40, y: 30, dir: 1, cd: 5 };
  let W = 600, H = 500, surfH = 84, floorH = 68, shaftX = 520, shaftW = 48, animT = 0;

  function addFloat(x, y, text, color) { floats.push({ x, y, text, color, life: 0, max: 0.9 }); }
  function addSparks(x, y, color, n) {
    const mult = state.gfx === 'low' ? 0.4 : state.gfx === 'ultra' ? 1.4 : 1;
    for (let i = 0; i < Math.ceil(n * mult); i++) {
      const a = Math.random() * 6.28, sp = 40 + Math.random() * 90;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25, color, life: 0, max: 0.45 });
    }
  }
  function resizeCanvas() {
    const r = canvas.parentElement.getBoundingClientRect();
    const maxDpr = state.gfx === 'low' ? 1 : state.gfx === 'medium' ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    W = Math.max(300, Math.floor(r.width)); H = Math.max(240, Math.floor(r.height));
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    surfH = Math.max(66, Math.min(96, Math.floor(H * 0.16)));
    floorH = Math.max(38, Math.floor((H - surfH - 8) / STATIONS.length));
    shaftW = Math.max(36, Math.min(54, Math.floor(W * 0.09)));
    shaftX = W - shaftW - 8;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (drone.active && Math.hypot(x - drone.x, y - drone.y) <= 34) {
      drone.active = false; drone.cd = 15 + Math.random() * 10;
      const bonus = Math.max(90, Math.floor(Math.max(autoRate() * 16, stationOut(STATIONS[0]) * 4)));
      state.cash += bonus; state.life += bonus; state.gems += 2;
      addFloat(x, y - 10, '+' + fmt(bonus), '#fde047');
      addFloat(x + 20, y + 8, '+2 💎', '#34d399');
      addSparks(x, y, '#fbbf24', 16);
      beep(520, 1040, 0.2); renderUI(); return;
    }
    let idx = Math.floor((y - surfH) / floorH);
    if (y < surfH) idx = 0;
    idx = Math.max(0, Math.min(STATIONS.length - 1, idx));
    const def = STATIONS[idx], p = state.stations[def.id];
    if (p.unlocked) {
      tapStreak = Math.min(40, tapStreak + 1); comboTimer = 2.2;
      const gain = Math.max(2, stationOut(def) * 0.35) * clickMult() * comboMult();
      state.cash += gain; state.life += gain;
      if (!p.mgr) p.prog = Math.min(0.99, p.prog + 0.34);
      addFloat(x, y - 8, '+' + fmt(gain), def.crate);
      addSparks(x, y, def.color, 8);
      beep(700, 1020, 0.06);
      updateHeader();
    } else if (state.cash >= def.unlock) {
      state.cash -= def.unlock; p.unlocked = true; p.level = 1;
      addFloat(x, y - 8, 'ОТКРЫТО!', '#4ade80');
      addSparks(x, y, '#4ade80', 14);
      beep(523, 1046, 0.18); renderUI();
    }
  });

  function drawFrame(dt) {
    animT += dt;
    ctx.clearRect(0, 0, W, H);
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, surfH);
    sky.addColorStop(0, '#1e293b'); sky.addColorStop(1, '#78350f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, surfH);
    if (state.gfx === 'ultra') {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let c = 0; c < 3; c++) {
        const cx = ((animT * (10 + c * 4) + c * 200) % (W + 100)) - 50;
        ctx.beginPath(); ctx.ellipse(cx, 14 + c * 12, 24, 7, 0, 0, 6.28); ctx.fill();
      }
    }
    const roadY = surfH - 16;
    ctx.fillStyle = '#272c35'; ctx.fillRect(0, roadY, W, 16);
    ctx.fillStyle = '#f59e0b';
    for (let hx = 0; hx < W; hx += 28) ctx.fillRect(hx, roadY + 12, 14, 4);
    // Dispatch building + smokestacks
    ctx.fillStyle = '#1e242d'; ctx.fillRect(10, roadY - 40, 76, 40);
    ctx.fillStyle = '#475569'; ctx.fillRect(18, roadY - 56, 8, 16); ctx.fillRect(30, roadY - 52, 7, 12);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(18, roadY - 32, 20, 14);
    if (state.gfx !== 'low' && Math.random() < dt * 4) {
      steam.push({ x: 22, y: roadY - 58, life: 0, max: 1.3 });
    }
    for (let i = steam.length - 1; i >= 0; i--) {
      const s = steam[i]; s.life += dt; s.x += 12 * dt; s.y -= 18 * dt;
      if (s.life >= s.max) { steam.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - s.life / s.max) * 0.35;
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(s.x, s.y, 4 + s.life * 6, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Golden Drone
    if (!drone.active) {
      drone.cd -= dt;
      if (drone.cd <= 0) { drone.active = true; drone.dir = Math.random() > 0.5 ? 1 : -1; drone.x = drone.dir > 0 ? -30 : W + 30; }
    } else {
      drone.x += drone.dir * 65 * dt;
      drone.y = Math.max(20, surfH * 0.36) + Math.sin(animT * 4) * 4;
      if (drone.x < -40 || drone.x > W + 40) { drone.active = false; drone.cd = 15 + Math.random() * 8; }
      else {
        ctx.save(); ctx.translate(drone.x, drone.y);
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(-16, -5, 32, 10);
        ctx.fillStyle = '#10b981'; ctx.fillRect(-6, 5, 12, 8);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(-18, -10, 12, 2); ctx.fillRect(6, -10, 12, 2);
        ctx.restore();
      }
    }

    // Truck
    const tc = (animT * 0.28) % 1, tt = tc < 0.5 ? tc * 2 : 2 - tc * 2;
    const tx = 96 + Math.max(30, shaftX - 150) * tt;
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(tx, roadY - 18, 30, 14);
    ctx.fillStyle = '#d97706'; ctx.fillRect(tx + 28, roadY - 14, 12, 10);
    ctx.fillStyle = '#090b0e'; ctx.beginPath(); ctx.arc(tx + 8, roadY - 3, 4, 0, 6.28); ctx.arc(tx + 32, roadY - 3, 4, 0, 6.28); ctx.fill();

    // Floors
    const fw = shaftX - 8;
    STATIONS.forEach((def, i) => {
      const p = state.stations[def.id], fy = surfH + i * floorH;
      ctx.fillStyle = p.unlocked ? (i % 2 ? '#1e242e' : '#1b2028') : '#12151a';
      ctx.fillRect(0, fy, fw, floorH);
      if (!p.unlocked) {
        ctx.strokeStyle = state.cash >= def.unlock ? '#f59e0b' : 'rgba(255,255,255,0.12)';
        ctx.strokeRect(8, fy + 4, fw - 16, floorH - 8);
        ctx.fillStyle = state.cash >= def.unlock ? '#fde68a' : '#94a3b8';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText((i + 1) + '. ' + def.name + ' — ' + fmt(def.unlock), 16, fy + floorH / 2 + 4);
        return;
      }
      if (state.gfx !== 'low') {
        const g = ctx.createRadialGradient(fw * 0.5, fy + 6, 4, fw * 0.5, fy + floorH * 0.6, floorH * 0.9);
        g.addColorStop(0, def.color + '28'); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.fillRect(0, fy, fw, floorH);
      }
      ctx.fillStyle = def.color; ctx.fillRect(0, fy + floorH - 7, fw, 2);
      const bx = Math.min(100, fw * 0.24), bw = fw - bx - 14, by = fy + floorH - 16;
      ctx.fillStyle = '#0f1318'; ctx.fillRect(bx, by, bw, 8);
      const sp = (p.mgr ? 1 : 0.4) * (p.boost > 0 ? 2 : 1);
      for (let c = 0; c < 3; c++) {
        const cx = bx + ((animT * 0.35 * sp + c / 3) % 1) * (bw - 14);
        ctx.fillStyle = def.crate; ctx.fillRect(cx, by - 9, 11, 8);
      }
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px sans-serif';
      ctx.fillText(def.name + ' · Ур.' + p.level, 12, fy + 18);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '11px monospace'; ctx.textAlign = 'right';
      ctx.fillText(p.mgr ? fmt(stationRate(def)) + '/с' : 'Клик', fw - 10, fy + 18);
      ctx.textAlign = 'left';
    });

    // Elevator
    ctx.fillStyle = '#181d25'; ctx.fillRect(shaftX, surfH, shaftW, H - surfH);
    const unlockedCount = STATIONS.filter(d => state.stations[d.id].unlocked).length;
    const cabY = surfH + 8 + ((Math.sin(animT * 1.4) + 1) * 0.5) * Math.max(floorH, unlockedCount * floorH - 36);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(shaftX + 6, cabY, shaftW - 12, 22);

    // Sparks & Floats
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life += dt; s.vy += 220 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life >= s.max) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - s.life / s.max; ctx.fillStyle = s.color; ctx.fillRect(s.x, s.y, 3, 3);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.life += dt; f.y -= 44 * dt;
      if (f.life >= f.max) { floats.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - f.life / f.max; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }

  function updateHeader() {
    document.getElementById('cashVal').textContent = fmt(state.cash);
    document.getElementById('rateVal').textContent = '+' + fmt(autoRate()) + '/с';
    document.getElementById('gemsVal').textContent = '💎 ' + state.gems;
    document.getElementById('starsVal').textContent = '★ ' + state.stars;
    const cb = document.getElementById('comboBadge');
    const cm = comboMult();
    if (cm > 1) { cb.style.display = 'block'; cb.textContent = 'КОМБО x' + cm.toFixed(2); }
    else cb.style.display = 'none';
  }

  function renderUI() {
    updateHeader();
    const body = document.getElementById('panelBody');
    body.innerHTML = '';
    if (activeTab === 'stations') {
      STATIONS.forEach((def, idx) => {
        const p = state.stations[def.id], card = document.createElement('div');
        card.className = 'card';
        if (!p.unlocked) {
          const ok = state.cash >= def.unlock, pct = Math.min(100, (state.cash / def.unlock) * 100);
          card.innerHTML = '<div class="row"><div><div class="title">' + (idx + 1) + '. ' + def.name + '</div><div class="sub">Закрытый цех</div></div>' +
            '<button class="btn ' + (ok ? 'btn-emerald-ready' : 'btn-emerald-wait') + '">' +
            '<span>Открыть · ' + fmt(def.unlock) + '</span>' +
            (!ok ? '<span class="btn-fill" style="width:' + pct + '%;background:#10b981;"></span>' : '') + '</button></div>';
          card.querySelector('button').onclick = () => {
            if (state.cash >= def.unlock) { state.cash -= def.unlock; p.unlocked = true; p.level = 1; beep(523, 1046, 0.18); renderUI(); }
          };
        } else {
          const disc = p.mgr && def.perk === 'discount' ? 0.85 : 1;
          const plan = buyMode === 'max' ? maxBuy(def, p.level, state.cash, disc) : { count: buyMode, cost: upgCost(def, p.level, buyMode, disc) };
          const cnt = Math.max(1, plan.count), cost = plan.count > 0 ? plan.cost : upgCost(def, p.level, 1, disc);
          const ok = state.cash >= cost && cnt > 0, pct = Math.min(100, (state.cash / Math.max(1, cost)) * 100);
          const { prev, next } = nextMilestone(p.level), mpct = Math.min(100, ((p.level - prev) / Math.max(1, next - prev)) * 100);
          card.innerHTML = '<div class="row"><div><div class="title">' + def.name + '</div><div class="sub mono">Ур.' + p.level + ' · ' + fmt(stationRate(def)) + '/с · x' + milestoneMult(p.level) + '</div></div>' +
            '<button class="btn ' + (ok ? 'btn-amber-ready' : 'btn-amber-wait') + '">' +
            '<span>Улучшить +' + cnt + '</span><span style="font-size:11px;">' + fmt(cost) + '</span>' +
            (!ok ? '<span class="btn-fill" style="width:' + pct + '%;background:#f59e0b;"></span>' : '') + '</button></div>' +
            '<div class="bar-bg"><div class="bar-fg" style="width:' + mpct + '%;background:' + def.color + ';"></div></div>';
          card.querySelector('button').onclick = () => {
            if (state.cash >= cost) { state.cash -= cost; p.level += cnt; beep(523, 660, 0.1); renderUI(); }
          };
        }
        body.appendChild(card);
      });
    } else if (activeTab === 'managers') {
      STATIONS.forEach(def => {
        const p = state.stations[def.id], card = document.createElement('div');
        card.className = 'card';
        const ok = p.unlocked && !p.mgr && state.cash >= def.mgrCost, pct = Math.min(100, (state.cash / def.mgrCost) * 100);
        let btnHtml = '';
        if (!p.unlocked) btnHtml = '<span class="sub">Цех закрыт</span>';
        else if (!p.mgr) btnHtml = '<button class="btn ' + (ok ? 'btn-emerald-ready' : 'btn-emerald-wait') + '"><span>Нанять · ' + fmt(def.mgrCost) + '</span>' + (!ok ? '<span class="btn-fill" style="width:' + pct + '%;background:#10b981;"></span>' : '') + '</button>';
        else if (p.boost > 0) btnHtml = '<button class="btn btn-amber-ready">⚡ x3 · ' + Math.ceil(p.boost) + 'с</button>';
        else if (p.cd > 0) btnHtml = '<button class="btn btn-amber-wait">КД ' + Math.ceil(p.cd) + 'с</button>';
        else btnHtml = '<button class="btn btn-amber-ready">⚡ Ускорить x3</button>';
        card.innerHTML = '<div class="row"><div style="display:flex;align-items:center;gap:10px;"><div class="avatar" style="background:' + def.color + '22;border-color:' + def.color + ';">' + def.icon + '</div><div><div class="title">' + def.mgr + '</div><div class="sub">' + def.name + ' · ' + def.role + '</div></div></div>' + btnHtml + '</div>';
        const b = card.querySelector('button');
        if (b) b.onclick = () => {
          if (!p.mgr && state.cash >= def.mgrCost) { state.cash -= def.mgrCost; p.mgr = true; beep(523, 1046, 0.2); renderUI(); }
          else if (p.mgr && p.boost <= 0 && p.cd <= 0) { p.boost = 20; p.cd = 55; beep(600, 880, 0.14); renderUI(); }
        };
        body.appendChild(card);
      });
    } else if (activeTab === 'upgrades') {
      UPGRADES.forEach(u => {
        const owned = state.upgs.includes(u.id), cur = u.cur === 'gems' ? state.gems : state.cash, ok = !owned && cur >= u.cost;
        const pct = Math.min(100, (cur / u.cost) * 100);
        const card = document.createElement('div'); card.className = 'card';
        card.innerHTML = '<div class="row"><div><div class="title">' + u.name + '</div><div class="sub">' + u.desc + '</div></div>' +
          (owned ? '<span style="color:#34d399;font-weight:800;font-size:12px;">✓ Куплено</span>'
            : '<button class="btn ' + (ok ? (u.cur === 'gems' ? 'btn-emerald-ready' : 'btn-amber-ready') : (u.cur === 'gems' ? 'btn-emerald-wait' : 'btn-amber-wait')) + '"><span>' + (u.cur === 'gems' ? '💎 ' + u.cost : fmt(u.cost)) + '</span>' + (!ok ? '<span class="btn-fill" style="width:' + pct + '%;background:' + (u.cur === 'gems' ? '#10b981' : '#f59e0b') + ';"></span>' : '') + '</button>') + '</div>';
        const b = card.querySelector('button');
        if (b) b.onclick = () => {
          if (u.cur === 'gems' && state.gems >= u.cost) { state.gems -= u.cost; state.upgs.push(u.id); beep(650, 1040, 0.18); renderUI(); }
          else if (u.cur === 'cash' && state.cash >= u.cost) { state.cash -= u.cost; state.upgs.push(u.id); beep(523, 784, 0.15); renderUI(); }
        };
        body.appendChild(card);
      });
    } else {
      const pending = Math.max(0, Math.floor(Math.sqrt(state.life / 100000)) - state.stars);
      const card = document.createElement('div'); card.className = 'card';
      card.innerHTML = '<div class="title">Реинвест империи (Престиж)</div><div class="sub">Каждая звезда ★ даёт +25% ко всему доходу.</div>' +
        '<div class="mono" style="font-size:14px;font-weight:800;color:#fbbf24;">Ваши звёзды: ★ ' + state.stars + ' · Получите сейчас: +' + pending + ' ★</div>' +
        '<button class="btn ' + (pending > 0 ? 'btn-amber-ready' : 'btn-amber-wait') + '">' + (pending > 0 ? 'Перезапустить за +' + pending + ' ★' : 'Нужно 100K ₽ за карьеру') + '</button>';
      card.querySelector('button').onclick = () => {
        if (pending > 0) {
          const stars = state.stars + pending, gems = state.gems + 10, life = state.life, gfx = state.gfx, muted = state.muted;
          state = freshState(); state.stars = stars; state.gems = gems; state.life = life; state.gfx = gfx; state.muted = muted;
          beep(523, 1046, 0.25); renderUI();
        }
      };
      body.appendChild(card);
    }
  }

  document.getElementById('startBtn').onclick = () => { document.getElementById('titleScreen').style.display = 'none'; renderUI(); };
  document.querySelectorAll('#tabBar button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#tabBar button').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); activeTab = b.dataset.tab; renderUI();
  });
  document.querySelectorAll('#buySeg button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#buySeg button').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); buyMode = b.dataset.mode === 'max' ? 'max' : Number(b.dataset.mode); renderUI();
  });
  document.getElementById('settingsBtn').onclick = () => document.getElementById('settingsModal').classList.add('open');
  document.getElementById('closeSettings').onclick = () => document.getElementById('settingsModal').classList.remove('open');
  document.querySelectorAll('#gfxSeg button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#gfxSeg button').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); state.gfx = b.dataset.gfx; resizeCanvas();
  });
  document.getElementById('fsBtn').onclick = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };
  document.getElementById('muteBtn').onclick = () => {
    state.muted = !state.muted;
    document.getElementById('muteBtn').textContent = state.muted ? '🔇 Звук: Выкл' : '🔊 Звук: Вкл';
  };
  document.getElementById('resetBtn').onclick = () => { state = freshState(); renderUI(); document.getElementById('settingsModal').classList.remove('open'); };

  let last = performance.now(), uiTick = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) tapStreak = 0; }
    STATIONS.forEach(def => {
      const p = state.stations[def.id];
      if (!p.unlocked) return;
      if (p.boost > 0) p.boost = Math.max(0, p.boost - dt);
      if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
      if (p.mgr || p.prog > 0) {
        p.prog += dt / stationSec(def, p);
        if (p.prog >= 1) {
          const cyc = Math.floor(p.prog), earn = stationOut(def) * cyc;
          state.cash += earn; state.life += earn;
          p.prog = p.mgr ? p.prog - cyc : 0;
        }
      }
    });
    drawFrame(dt);
    uiTick += dt;
    if (uiTick >= 0.2) { uiTick = 0; renderUI(); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
    requestAnimationFrame(loop);
  }
  renderUI();
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

export function downloadStandaloneHtml(): void {
  const blob = new Blob([STANDALONE_HTML], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'index.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
