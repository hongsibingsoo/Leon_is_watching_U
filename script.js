(function () {
  'use strict';

  const startForm = document.getElementById('start-form');
  const playerNameInput = document.getElementById('player-name');
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const hudName = document.getElementById('hud-name');
  const hudDifficulty = document.getElementById('hud-difficulty');
  const hudTimer = document.getElementById('hud-timer');
  const hudStatus = document.getElementById('hud-status');
  const hudLivesEl = document.getElementById('hud-lives');
  const itemBadgeEl = document.getElementById('item-badge');
  const itemLaptopEl = document.getElementById('item-laptop');
  const itemBagEl = document.getElementById('item-bag');
  const itemCoffeeEl = document.getElementById('item-coffee');
  const itemPillEl = document.getElementById('item-pill');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayMessage = document.getElementById('overlay-message');
  const btnPause = document.getElementById('btn-pause');
  const btnResume = document.getElementById('btn-resume');
  const btnRestart = document.getElementById('btn-restart');
  const btnMenu = document.getElementById('btn-menu');

  const W = canvas.width;
  const H = canvas.height;

  const DIFFICULTY = {
    easy: {
      label: '쉬움',
      timeLimit: 90,
      workMin: 5,
      workMax: 6.5,
      watchDuration: 1.8,
      playerSpeed: 2.8,
      mailIntervalMin: 1.4,
      mailIntervalMax: 2.4,
      mailBurstMin: 2,
      mailBurstMax: 3,
      mailSpreadMin: 100,
      mailStaggerY: 28,
      mailSpeedMin: 55,
      mailSpeedMax: 85,
      maxMails: 14,
      coffeeBoostDuration: 8,
      pillBoostDuration: 8,
    },
    normal: {
      label: '보통',
      timeLimit: 60,
      workMin: 4,
      workMax: 6,
      watchDuration: 2,
      playerSpeed: 2.6,
      mailIntervalMin: 1.0,
      mailIntervalMax: 1.8,
      mailBurstMin: 2,
      mailBurstMax: 4,
      mailSpreadMin: 85,
      mailStaggerY: 22,
      mailSpeedMin: 70,
      mailSpeedMax: 100,
      maxMails: 18,
      coffeeBoostDuration: 6,
      pillBoostDuration: 6,
    },
    hard: {
      label: '어려움',
      timeLimit: 45,
      workMin: 3.5,
      workMax: 5,
      watchDuration: 2.2,
      playerSpeed: 2.4,
      mailIntervalMin: 0.7,
      mailIntervalMax: 1.3,
      mailBurstMin: 3,
      mailBurstMax: 5,
      mailSpreadMin: 70,
      mailStaggerY: 18,
      mailSpeedMin: 85,
      mailSpeedMax: 120,
      maxMails: 24,
      coffeeBoostDuration: 5,
      pillBoostDuration: 5,
    },
  };

  const WALLS = [
    { x: 0, y: 0, w: W, h: 40 },
    { x: 0, y: 0, w: 40, h: H },
    { x: W - 40, y: 0, w: 40, h: H },
    { x: 0, y: H - 40, w: W, h: 40 },
    { x: 120, y: 140, w: 160, h: 50 },
    { x: 340, y: 140, w: 160, h: 50 },
    { x: 560, y: 140, w: 160, h: 50 },
    { x: 200, y: 260, w: 140, h: 50 },
    { x: 460, y: 260, w: 140, h: 50 },
    { x: 120, y: 380, w: 180, h: 50 },
    { x: 380, y: 380, w: 180, h: 50 },
    { x: 620, y: 380, w: 120, h: 50 },
    { x: 280, y: 480, w: 240, h: 30 },
  ];

  const GOAL = { x: 680, y: 70, w: 80, h: 60 };
  const BOSS_HOME = { x: W / 2, y: 72 };
  const PLAYER_DESK = { x: 120, y: 380, w: 180, h: 50 };

  const COWORKER_COLORS = ['#a78bfa', '#f472b6', '#fb923c', '#38bdf8', '#c084fc', '#eab308', '#f87171', '#2dd4bf'];

  const COWORKERS = WALLS
    .filter((w) => w.w > 100 && w.h <= 55 && w.y > 40 && w.y < H - 80)
    .filter((w) => !(w.x === PLAYER_DESK.x && w.y === PLAYER_DESK.y))
    .map((desk, i) => ({
      desk,
      x: desk.x + desk.w / 2,
      y: desk.y + desk.h - 4,
      color: COWORKER_COLORS[i % COWORKER_COLORS.length],
      headColor: COWORKER_COLORS[i % COWORKER_COLORS.length],
      typingPhase: Math.random() * Math.PI * 2,
      name: ['김대리', '이과장', '박사원', '최주임', '정대리', '한사원', '윤주임'][i % 7],
    }));

  const ITEM_DEFS = [
    { id: 'badge', label: '사원증', emoji: '🪪', required: true },
    { id: 'laptop', label: '노트북', emoji: '💻', required: true },
    { id: 'bag', label: '가방', emoji: '🎒', required: true },
    { id: 'coffee', label: '커피', emoji: '☕', required: false },
    { id: 'pill', label: '알약', emoji: '💊', required: false },
  ];

  const MAIL_POPUP_TEMPLATES = [
    { from: '팀장님', subject: '잠깐 제 자리로 와주세요' },
    { from: 'HR', subject: '[필독] 연차 사용 안내' },
    { from: '김대리', subject: 'Re: Re: FW: 회의 일정 변경' },
    { from: '본부장', subject: '[긴급] 금일 퇴근 전 회신 부탁' },
    { from: 'IT지원', subject: '비밀번호 변경 안내' },
    { from: '총무팀', subject: '에어컨 온도 조사 요청' },
    { from: '이과장', subject: '점심 뭐 먹을까요?' },
    { from: '팀장님', subject: '주간 보고서 제출 바랍니다' },
    { from: '인사팀', subject: '교육 이수 미완료 알림' },
    { from: '박사원', subject: '프린터 고장났어요 ㅠㅠ' },
    { from: 'CEO', subject: '올해도 수고 많으셨습니다 (전사 메일)' },
    { from: '알림', subject: '회의 5분 후 시작합니다' },
  ];

  const COFFEE_SPEED_MULT = 1.4;

  const ITEM_SPAWN_ZONES = [
    { x: 210, y: 210 }, { x: 420, y: 210 }, { x: 580, y: 210 },
    { x: 270, y: 330 }, { x: 530, y: 330 }, { x: 350, y: 420 },
    { x: 700, y: 350 }, { x: 180, y: 450 }, { x: 500, y: 480 },
    { x: 650, y: 220 }, { x: 300, y: 480 },
  ];

  const MAX_LIVES = 3;

  const ITEM_HUD = {
    badge: itemBadgeEl,
    laptop: itemLaptopEl,
    bag: itemBagEl,
    coffee: itemCoffeeEl,
    pill: itemPillEl,
  };

  const BOSS_STATE = {
    WORKING: 'working',
    WATCHING: 'watching',
  };

  let state = 'menu';
  let playerName = '플레이어';
  let difficultyKey = 'normal';
  let config = DIFFICULTY.normal;
  let keys = {};
  let lastTime = 0;
  let timeLeft = 60;
  let animId = null;

  let player = { x: 120, y: 480, r: 14, baseSpeed: 2.6, speed: 2.6, isWorking: false, isMoving: false };
  let boss = { x: BOSS_HOME.x, y: BOSS_HOME.y, mode: BOSS_STATE.WORKING, timer: 0, phaseDuration: 5 };
  let fallingMails = [];
  let mailSpawnTimer = 0;
  let nextMailIn = 3;
  let collectibles = [];
  let collected = { badge: false, laptop: false, bag: false };
  let mailPopups = [];
  let coffeeBoostTimeLeft = 0;
  let pillBoostTimeLeft = 0;
  let lives = MAX_LIVES;
  let hitInvuln = 0;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function circleRectCollision(cx, cy, r, rect) {
    const nearestX = clamp(cx, rect.x, rect.x + rect.w);
    const nearestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - nearestX;
    const dy = cy - nearestY;
    return dx * dx + dy * dy < r * r;
  }

  function circleCircleCollision(x1, y1, r1, x2, y2, r2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return dx * dx + dy * dy < (r1 + r2) * (r1 + r2);
  }

  function isWalkable(x, y, r) {
    if (x - r < 40 || x + r > W - 40 || y - r < 40 || y + r > H - 40) return false;
    for (const wall of WALLS) {
      if (circleRectCollision(x, y, r, wall)) return false;
    }
    return true;
  }

  function allItemsCollected() {
    return ITEM_DEFS.filter((item) => item.required).every((item) => collected[item.id]);
  }

  function collectItem(item) {
    if (item.required) {
      collected[item.id] = true;
    }
    if (item.id === 'coffee') {
      coffeeBoostTimeLeft = config.coffeeBoostDuration;
      player.speed = player.baseSpeed * COFFEE_SPEED_MULT;
    }
    if (item.id === 'pill') {
      pillBoostTimeLeft = config.pillBoostDuration;
    }
    updateItemHud();
  }

  function randomItemPosition(excludeX, excludeY, usedPositions) {
    const shuffled = ITEM_SPAWN_ZONES
      .map((z) => ({ ...z }))
      .sort(() => Math.random() - 0.5);

    const isTooClose = (x, y, minDist) => {
      const gap = minDist ?? 70;
      if (excludeX != null && Math.hypot(x - excludeX, y - excludeY) < 80) return true;
      if (usedPositions && usedPositions.some((p) => Math.hypot(p.x - x, p.y - y) < gap)) return true;
      return false;
    };

    const isValidSpot = (x, y, minDist) => {
      if (isTooClose(x, y, minDist)) return false;
      if (rectsOverlap({ x: x - 16, y: y - 16, w: 32, h: 32 }, GOAL)) return false;
      if (Math.hypot(x - player.x, y - player.y) < 50) return false;
      return isWalkable(x, y, 16);
    };

    for (const zone of shuffled) {
      if (isValidSpot(zone.x, zone.y)) return { x: zone.x, y: zone.y };
    }

    for (let i = 0; i < 40; i++) {
      const x = 70 + Math.random() * (W - 140);
      const y = 120 + Math.random() * (H - 200);
      if (isValidSpot(x, y)) return { x, y };
    }

    let best = null;
    let bestDist = -1;
    for (const zone of ITEM_SPAWN_ZONES) {
      if (!isWalkable(zone.x, zone.y, 16)) continue;
      const minDist = usedPositions.length
        ? Math.min(...usedPositions.map((p) => Math.hypot(p.x - zone.x, p.y - zone.y)))
        : 999;
      if (minDist > bestDist) {
        bestDist = minDist;
        best = zone;
      }
    }
    return best ? { x: best.x, y: best.y } : { x: 420, y: 330 };
  }

  function initCollectibles() {
    collectibles = ITEM_DEFS.map((def) => ({
      ...def,
      x: 0,
      y: 0,
      r: def.id === 'coffee' || def.id === 'pill' ? 18 : 16,
      pulse: 0,
      visible: false,
      alpha: 0,
    }));
    collected = { badge: false, laptop: false, bag: false };
    updateItemHud();
  }

  function revealItemsOnWorkStart() {
    const usedPositions = [];
    const required = collectibles.filter((item) => item.required && !collected[item.id]);
    const bonus = collectibles.filter((item) => !item.required);

    for (const item of required) {
      const pos = randomItemPosition(null, null, usedPositions);
      usedPositions.push(pos);
      item.x = pos.x;
      item.y = pos.y;
      item.visible = true;
      item.alpha = 1;
      item.pulse = Math.random() * Math.PI * 2;
    }

    for (const item of bonus) {
      let pos = randomItemPosition(null, null, usedPositions);
      for (let tryCount = 0; tryCount < 30 && usedPositions.some((p) => Math.hypot(p.x - pos.x, p.y - pos.y) < 90); tryCount++) {
        pos = randomItemPosition(null, null, usedPositions);
      }
      usedPositions.push(pos);
      item.x = pos.x;
      item.y = pos.y;
      item.visible = true;
      item.alpha = 1;
      item.pulse = Math.random() * Math.PI * 2;
    }
  }

  function hideItemsOnWatchStart() {
    for (const item of collectibles) {
      if (item.required && collected[item.id]) continue;
      item.visible = false;
      item.alpha = 0;
    }
  }

  function updateLivesHud() {
    if (!hudLivesEl) return;
    hudLivesEl.textContent = '♥'.repeat(lives) + '♡'.repeat(MAX_LIVES - lives);
    hudLivesEl.classList.toggle('low', lives === 1);
  }

  function spawnMailPopup() {
    const tmpl = MAIL_POPUP_TEMPLATES[Math.floor(Math.random() * MAIL_POPUP_TEMPLATES.length)];
    mailPopups.push({
      from: tmpl.from,
      subject: tmpl.subject,
      x: clamp(player.x, 120, W - 120),
      y: player.y - 36,
      life: 2.2,
      age: 0,
    });
  }

  function updateMailPopups(dt) {
    for (let i = mailPopups.length - 1; i >= 0; i--) {
      const popup = mailPopups[i];
      popup.age += dt;
      popup.y -= dt * 28;
      if (popup.age >= popup.life) mailPopups.splice(i, 1);
    }
  }

  function drawMailPopups() {
    for (const popup of mailPopups) {
      const fade = popup.age > popup.life - 0.5 ? (popup.life - popup.age) / 0.5 : 1;
      const w = 200;
      const h = 52;
      const x = popup.x - w / 2;
      const y = popup.y - h / 2;

      ctx.save();
      ctx.globalAlpha = clamp(fade, 0, 1);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.6)';
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      ctx.font = 'bold 10px "Malgun Gothic", sans-serif';
      ctx.fillStyle = '#fca5a5';
      ctx.textAlign = 'left';
      ctx.fillText(`📧 ${popup.from}`, x + 10, y + 18);

      ctx.font = '10px "Malgun Gothic", sans-serif';
      ctx.fillStyle = '#e2e8f0';
      const subject = popup.subject.length > 22 ? `${popup.subject.slice(0, 22)}…` : popup.subject;
      ctx.fillText(subject, x + 10, y + 36);

      ctx.restore();
    }
  }

  function loseLife() {
    lives = Math.max(0, lives - 1);
    hitInvuln = 0.8;
    spawnMailPopup();
    updateLivesHud();
    if (lives <= 0) {
      endGame(false, '금일 퇴근 전까지 메일로 회신 부탁드립니다', '게임 오버');
    }
  }

  function updateCoffeeBoost(dt) {
    if (coffeeBoostTimeLeft <= 0) return;

    coffeeBoostTimeLeft -= dt;
    if (coffeeBoostTimeLeft <= 0) {
      coffeeBoostTimeLeft = 0;
      player.speed = player.baseSpeed;
      updateItemHud();
    }
  }

  function updatePillBoost(dt) {
    if (pillBoostTimeLeft <= 0) return;

    pillBoostTimeLeft -= dt;
    if (pillBoostTimeLeft <= 0) {
      pillBoostTimeLeft = 0;
      updateItemHud();
    }
  }

  function drawBoostGauge(x, y, barW, barH, progress, colors, label) {
    ctx.fillStyle = 'rgba(15, 20, 25, 0.65)';
    ctx.fillRect(x, y, barW, barH);

    const grad = ctx.createLinearGradient(x, y, x + barW, y);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(1, colors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, barW * clamp(progress, 0, 1), barH);

    ctx.strokeStyle = colors[2];
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, barW, barH);

    ctx.font = 'bold 9px "Malgun Gothic", sans-serif';
    ctx.fillStyle = colors[3];
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 5);
  }

  function drawBoostGauges() {
    const barW = 110;
    const barH = 10;
    const x = 52;
    let y = 62;

    ctx.save();

    if (coffeeBoostTimeLeft > 0) {
      const progress = 1 - coffeeBoostTimeLeft / config.coffeeBoostDuration;
      drawBoostGauge(
        x, y, barW, barH, progress,
        ['#ea580c', '#fbbf24', '#fdba74', '#ffedd5'],
        `☕ 속도 UP  ${Math.ceil(coffeeBoostTimeLeft)}초`
      );
      y += 22;
    }

    if (pillBoostTimeLeft > 0) {
      const progress = 1 - pillBoostTimeLeft / config.pillBoostDuration;
      drawBoostGauge(
        x, y, barW, barH, progress,
        ['#dc2626', '#f87171', '#fca5a5', '#fee2e2'],
        `💊 메일 면역  ${Math.ceil(pillBoostTimeLeft)}초`
      );
    }

    ctx.restore();
  }

  function drawHeartsOnCanvas() {
    const startX = 52;
    const y = 52;
    for (let i = 0; i < MAX_LIVES; i++) {
      const filled = i < lives;
      ctx.font = '18px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = filled ? '#f87171' : 'rgba(148, 163, 184, 0.35)';
      ctx.fillText(filled ? '♥' : '♡', startX + i * 22, y);
    }
  }

  function updateItemHud() {
    for (const id of ['badge', 'laptop', 'bag']) {
      const el = ITEM_HUD[id];
      if (el) el.classList.toggle('collected', collected[id]);
    }
    if (itemCoffeeEl) itemCoffeeEl.classList.toggle('collected', coffeeBoostTimeLeft > 0);
    if (itemPillEl) itemPillEl.classList.toggle('collected', pillBoostTimeLeft > 0);
  }

  function catchMessage() {
    return `${playerName}님, 어디가세요?`;
  }

  function randomWorkDuration() {
    return config.workMin + Math.random() * (config.workMax - config.workMin);
  }

  function isBossWatching() {
    return boss.mode === BOSS_STATE.WATCHING;
  }

  function isSpaceHeld() {
    return keys[' '] || keys['Space'];
  }

  function movePlayer(dx, dy) {
    const tryMove = (nx, ny) => {
      for (const wall of WALLS) {
        if (circleRectCollision(nx, ny, player.r, wall)) return false;
      }
      return nx - player.r > 40 && nx + player.r < W - 40 && ny - player.r > 40 && ny + player.r < H - 40;
    };

    if (tryMove(player.x + dx, player.y)) player.x += dx;
    if (tryMove(player.x, player.y + dy)) player.y += dy;
  }

  function setBossWorking() {
    boss.mode = BOSS_STATE.WORKING;
    boss.phaseDuration = randomWorkDuration();
    boss.timer = 0;
    revealItemsOnWorkStart();
  }

  function setBossWatching() {
    boss.mode = BOSS_STATE.WATCHING;
    boss.phaseDuration = config.watchDuration;
    boss.timer = 0;
    hideItemsOnWatchStart();
  }

  function resetGame() {
    player = { x: 120, y: 480, r: 14, baseSpeed: config.playerSpeed, speed: config.playerSpeed, isWorking: false, isMoving: false };
    boss = { x: BOSS_HOME.x, y: BOSS_HOME.y, mode: BOSS_STATE.WORKING, timer: 0, phaseDuration: randomWorkDuration() };
    timeLeft = config.timeLimit;
    fallingMails = [];
    mailSpawnTimer = 0;
    nextMailIn = config.mailIntervalMin + Math.random() * (config.mailIntervalMax - config.mailIntervalMin);
    initCollectibles();
    revealItemsOnWorkStart();
    mailPopups = [];
    coffeeBoostTimeLeft = 0;
    pillBoostTimeLeft = 0;
    lives = MAX_LIVES;
    hitInvuln = 0;
    updateLivesHud();
    lastTime = performance.now();
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  }

  function showOverlay(title, message, options = {}) {
    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    btnResume.classList.toggle('hidden', !options.showResume);
    btnRestart.classList.toggle('hidden', options.hideRestart === true);
    overlay.classList.remove('hidden');
  }

  function hideOverlay() {
    overlay.classList.add('hidden');
    btnRestart.classList.remove('hidden');
  }

  function drawFloor() {
    ctx.fillStyle = '#3d4f5f';
    ctx.fillRect(40, 40, W - 80, H - 80);

    for (let x = 40; x < W - 40; x += 40) {
      for (let y = 40; y < H - 40; y += 40) {
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.strokeRect(x, y, 40, 40);
      }
    }
  }

  function drawWalls() {
    for (const wall of WALLS) {
      if (wall.y <= 40 || wall.x <= 40 || wall.x + wall.w >= W - 40 || wall.y + wall.h >= H - 40) {
        ctx.fillStyle = '#1e293b';
      } else {
        ctx.fillStyle = '#64748b';
      }
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);

      if (wall.w > 100 && wall.h <= 55 && wall.y > 40 && wall.y < H - 80) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(wall.x + 8, wall.y + 8, wall.w - 16, wall.h - 16);
        ctx.fillStyle = '#475569';
        ctx.fillRect(wall.x + wall.w / 2 - 20, wall.y + wall.h - 6, 40, 4);
      }
    }
  }

  function drawCoworker(cw, now) {
    const typing = Math.sin(now / 120 + cw.typingPhase) * 2;

    ctx.save();
    ctx.translate(cw.x, cw.y);

    ctx.fillStyle = '#166534';
    ctx.fillRect(-14, -6, 28, 14);

    ctx.fillStyle = cw.color;
    ctx.beginPath();
    ctx.arc(0, -14, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(0, -16, 7, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-3, -15, 1.8, 0, Math.PI * 2);
    ctx.arc(3, -15, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14532d';
    ctx.fillRect(-10 + typing, -2, 6, 4);
    ctx.fillRect(4 - typing, -2, 6, 4);

    ctx.font = '9px "Malgun Gothic", sans-serif';
    ctx.fillStyle = '#dcfce7';
    ctx.textAlign = 'center';
    ctx.fillText('⌨️', 0, -28);

    ctx.restore();
  }

  function drawCoworkers() {
    const now = performance.now();
    for (const cw of COWORKERS) {
      drawCoworker(cw, now);
    }
  }

  function drawPlayerDeskEmpty() {
    const cx = PLAYER_DESK.x + PLAYER_DESK.w / 2;
    const cy = PLAYER_DESK.y + PLAYER_DESK.h - 4;
    const dist = Math.hypot(player.x - cx, player.y - cy);
    if (dist < 30) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
    ctx.beginPath();
    ctx.arc(0, -14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '9px "Malgun Gothic", sans-serif';
    ctx.fillStyle = '#93c5fd';
    ctx.textAlign = 'center';
    ctx.fillText('(자리 비움)', 0, -28);
    ctx.restore();
  }

  function spawnFallingMailBatch() {
    if (fallingMails.length >= config.maxMails) return;

    const burst = config.mailBurstMin + Math.floor(Math.random() * (config.mailBurstMax - config.mailBurstMin + 1));
    const usedX = [];

    for (let i = 0; i < burst; i++) {
      if (fallingMails.length >= config.maxMails) break;

      let x = 60 + Math.random() * (W - 120);
      for (let tryCount = 0; tryCount < 24; tryCount++) {
        const tooClose = usedX.some((ux) => Math.abs(ux - x) < config.mailSpreadMin);
        if (!tooClose && isWalkable(x, 50, 8)) break;
        x = 60 + Math.random() * (W - 120);
      }
      usedX.push(x);

      fallingMails.push({
        x,
        y: 42 - i * config.mailStaggerY,
        w: 22,
        h: 16,
        speed: config.mailSpeedMin + Math.random() * (config.mailSpeedMax - config.mailSpeedMin),
        wobble: Math.random() * Math.PI * 2,
      });
    }
  }

  function updateFallingMails(dt) {
    mailSpawnTimer += dt;
    if (mailSpawnTimer >= nextMailIn) {
      mailSpawnTimer = 0;
      nextMailIn = config.mailIntervalMin + Math.random() * (config.mailIntervalMax - config.mailIntervalMin);
      spawnFallingMailBatch();
    }

    for (let i = fallingMails.length - 1; i >= 0; i--) {
      const mail = fallingMails[i];
      mail.y += mail.speed * dt;
      mail.wobble += dt * 3;
      mail.x += Math.sin(mail.wobble) * 0.25;

      if (mail.y - mail.h > H) {
        fallingMails.splice(i, 1);
        continue;
      }

      const mailR = Math.max(mail.w, mail.h) * 0.38;

      if (circleCircleCollision(player.x, player.y, player.r, mail.x, mail.y, mailR)) {
        if (player.isWorking || pillBoostTimeLeft > 0) {
          fallingMails.splice(i, 1);
        } else if (hitInvuln <= 0) {
          fallingMails.splice(i, 1);
          loseLife();
          if (state !== 'playing') return;
        }
      }
    }
  }

  function drawFallingMail(mail) {
    ctx.save();
    ctx.translate(mail.x, mail.y);
    ctx.rotate(Math.sin(mail.wobble) * 0.15);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-mail.w / 2, -mail.h / 2, mail.w, mail.h);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-mail.w / 2, -mail.h / 2, mail.w, mail.h);

    ctx.beginPath();
    ctx.moveTo(-mail.w / 2, -mail.h / 2);
    ctx.lineTo(0, 2);
    ctx.lineTo(mail.w / 2, -mail.h / 2);
    ctx.strokeStyle = '#94a3b8';
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(mail.w / 2 - 5, -mail.h / 2 + 5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFallingMails() {
    for (const mail of fallingMails) {
      drawFallingMail(mail);
    }
  }

  function updateCollectibles() {
    if (isBossWatching()) return;

    for (const item of collectibles) {
      if (item.required && collected[item.id]) continue;
      if (!item.visible) continue;

      if (circleCircleCollision(player.x, player.y, player.r, item.x, item.y, item.r)) {
        collectItem(item);
        item.visible = false;
        item.alpha = 0;
      }
    }
  }

  function drawCoffeeIcon() {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-9, -2, 18, 11);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-7, 1, 14, 7);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(11, 3, 4, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.lineTo(-3, -10);
    ctx.moveTo(2, -7);
    ctx.lineTo(2, -11);
    ctx.stroke();
  }

  function drawPillIcon() {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-5, 0, 6, Math.PI / 2, Math.PI * 1.5);
    ctx.arc(5, 0, 6, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-5, 0, 6, -Math.PI / 2, Math.PI / 2);
    ctx.arc(5, 0, 6, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
  }

  function drawCollectible(item, now) {
    if (!item.visible || item.alpha <= 0) return;

    const bob = Math.sin(now / 350 + item.pulse) * 3;
    const glow = 0.4 + Math.sin(now / 280 + item.pulse) * 0.2;
    const isCoffee = item.id === 'coffee';
    const isPill = item.id === 'pill';
    const isBonus = isCoffee || isPill;

    ctx.save();
    ctx.translate(item.x, item.y + bob);

    if (isCoffee) {
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 + glow * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, item.r + 10 + Math.sin(now / 180) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isPill) {
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.55 + glow * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, item.r + 10 + Math.sin(now / 200) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isCoffee
      ? `rgba(180, 83, 9, ${glow * 0.35})`
      : isPill
        ? `rgba(239, 68, 68, ${glow * 0.25})`
        : `rgba(251, 191, 36, ${glow * 0.25})`;
    ctx.beginPath();
    ctx.arc(0, 0, item.r + 6, 0, Math.PI * 2);
    ctx.fill();

    if (isCoffee) {
      drawCoffeeIcon();
    } else if (isPill) {
      drawPillIcon();
    } else {
      ctx.font = '20px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.emoji, 0, 1);
    }

    ctx.font = 'bold 9px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isCoffee ? '#fb923c' : isPill ? '#fca5a5' : '#fde68a';
    ctx.textBaseline = 'alphabetic';
    const label = isCoffee ? '커피 (속도UP)' : isPill ? '알약 (메일면역)' : item.label;
    ctx.fillText(label, 0, item.r + 14);

    ctx.restore();
  }

  function drawCollectibles() {
    if (isBossWatching()) return;

    const now = performance.now();
    const regular = collectibles.filter((item) => item.required && !collected[item.id] && item.visible);
    const bonus = collectibles.filter((item) => !item.required && item.visible);

    for (const item of regular) drawCollectible(item, now);
    for (const item of bonus) drawCollectible(item, now);
  }

  function drawGoal() {
    const unlocked = allItemsCollected();
    const pulse = 0.5 + Math.sin(performance.now() / 300) * 0.2;

    if (unlocked) {
      ctx.fillStyle = `rgba(74, 222, 128, ${0.15 + pulse * 0.15})`;
      ctx.strokeStyle = '#4ade80';
    } else {
      ctx.fillStyle = 'rgba(100, 116, 139, 0.2)';
      ctx.strokeStyle = '#64748b';
    }

    ctx.fillRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
    ctx.lineWidth = 2;
    ctx.setLineDash(unlocked ? [6, 4] : [4, 4]);
    ctx.strokeRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
    ctx.setLineDash([]);

    ctx.font = 'bold 12px "Malgun Gothic", sans-serif';
    ctx.fillStyle = unlocked ? '#4ade80' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('보안검색대', GOAL.x + GOAL.w / 2, GOAL.y + GOAL.h / 2 - 2);
    if (!unlocked) {
      ctx.font = '9px "Malgun Gothic", sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('🔒 아이템 필요', GOAL.x + GOAL.w / 2, GOAL.y + GOAL.h / 2 + 12);
    }
    ctx.textAlign = 'left';
  }

  function drawBossDesk() {
    ctx.fillStyle = '#475569';
    ctx.fillRect(BOSS_HOME.x - 70, 48, 140, 28);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(BOSS_HOME.x - 30, 52, 60, 20);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(BOSS_HOME.x - 26, 56, 52, 14);
  }

  function drawBossWatchZone() {
    if (!isBossWatching()) return;

    ctx.save();
    ctx.fillStyle = 'rgba(248, 113, 113, 0.08)';
    ctx.fillRect(40, 100, W - 80, H - 140);

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y + 20);
    ctx.lineTo(40, H - 40);
    ctx.moveTo(boss.x, boss.y + 20);
    ctx.lineTo(W - 40, H - 40);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawBoss() {
    drawBossDesk();
    ctx.save();
    ctx.translate(boss.x, boss.y);

    const watching = isBossWatching();

    if (watching) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(0, 2, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-6, 0, 4, 0, Math.PI * 2);
      ctx.arc(6, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6, 0, 1.5, 0, Math.PI * 2);
      ctx.arc(6, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.lineTo(-40, 60);
      ctx.moveTo(14, 8);
      ctx.lineTo(40, 60);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(0, -4, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.fillRect(-18, 8, 36, 14);
    }

    ctx.fillStyle = watching ? '#ef4444' : '#94a3b8';
    ctx.font = 'bold 11px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('팀장', 0, -30);

    const label = watching ? '감시 중!' : '업무 중';
    ctx.font = '10px "Malgun Gothic", sans-serif';
    ctx.fillStyle = watching ? '#fca5a5' : '#64748b';
    ctx.fillText(label, 0, 38);

    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawBossStateBar() {
    const barW = 120;
    const barH = 6;
    const x = boss.x - barW / 2;
    const y = 108;
    const progress = 1 - boss.timer / boss.phaseDuration;

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x, y, barW, barH);

    ctx.fillStyle = isBossWatching() ? '#ef4444' : '#4ade80';
    ctx.fillRect(x, y, barW * clamp(progress, 0, 1), barH);
  }

  function drawPlayer() {
    ctx.save();
    if (hitInvuln > 0 && Math.floor(hitInvuln * 12) % 2 === 0) {
      ctx.globalAlpha = 0.35;
    }
    ctx.translate(player.x, player.y);

    const working = player.isWorking;
    const bodyColor = working ? '#22c55e' : '#3b82f6';
    const headColor = working ? '#86efac' : '#93c5fd';

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = headColor;
    ctx.beginPath();
    ctx.arc(0, -3, player.r * 0.65, 0, Math.PI * 2);
    ctx.fill();

    if (working) {
      ctx.fillStyle = '#166534';
      ctx.fillRect(-8, 4, 16, 6);
      ctx.font = '10px "Malgun Gothic", sans-serif';
      ctx.fillStyle = '#dcfce7';
      ctx.textAlign = 'center';
      ctx.fillText('열일 중', 0, -22);
    } else {
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath();
      ctx.arc(-4, -5, 2.5, 0, Math.PI * 2);
      ctx.arc(4, -5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawStartMarker() {
    ctx.font = '12px "Malgun Gothic", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('내 자리', 120, 520);
    ctx.textAlign = 'left';
  }

  function updateHudStatus() {
    if (state !== 'playing') return;

    const missing = ITEM_DEFS.filter((item) => item.required && !collected[item.id]).map((item) => item.label);
    const bonusHints = [];
    if (coffeeBoostTimeLeft > 0) bonusHints.push(`☕ 속도 UP ${Math.ceil(coffeeBoostTimeLeft)}초`);
    if (pillBoostTimeLeft > 0) bonusHints.push(`💊 메일 면역 ${Math.ceil(pillBoostTimeLeft)}초`);
    if (!isBossWatching()) {
      bonusHints.push('☕·💊 보너스 매 업무마다 등장');
    }
    const bonusHint = bonusHints.length ? ` · ${bonusHints.join(' · ')}` : '';
    const itemHint = missing.length
      ? isBossWatching()
        ? ` · 미수집: ${missing.join(', ')} (팀장님 감시 중 — 아이템 숨김)${bonusHint}`
        : ` · 미수집: ${missing.join(', ')} — 지금 줍기!${bonusHint}`
      : ` · 아이템 완료! 보안검색대로!${bonusHint}`;

    if (isBossWatching()) {
      if (player.isMoving) {
        hudStatus.textContent = '🚨 움직이면 들킵니다! 스페이스로 일하세요!' + itemHint;
        hudStatus.className = 'danger';
      } else if (player.isWorking) {
        hudStatus.textContent = '✅ 팀장님이 보고 있어요 — 열심히 일하는 척!' + itemHint;
        hudStatus.className = 'safe';
      } else {
        hudStatus.textContent = '⚠️ 팀장님이 뒤돌아봤어요! 움직이지 마세요!' + itemHint;
        hudStatus.className = 'danger';
      }
    } else if (fallingMails.some((m) => m.y < player.y + 80 && Math.abs(m.x - player.x) < 60)) {
      hudStatus.textContent = `📧 메일 주의! ♥ ${lives}개 남음` + itemHint;
      hudStatus.className = 'danger';
    } else {
      hudStatus.textContent = '🖥️ 팀장님 업무 중 — 이동하며 아이템을 찾으세요!' + itemHint;
      hudStatus.className = 'safe';
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    drawFloor();
    drawGoal();
    drawWalls();
    drawCoworkers();
    drawPlayerDeskEmpty();
    drawCollectibles();
    drawFallingMails();
    drawBossWatchZone();
    drawBoss();
    drawBossStateBar();
    drawPlayer();
    drawMailPopups();
    drawHeartsOnCanvas();
    drawBoostGauges();
    drawStartMarker();
    updateHudStatus();
  }

  function updateBoss(dt) {
    boss.timer += dt;
    if (boss.timer >= boss.phaseDuration) {
      if (isBossWatching()) {
        setBossWorking();
      } else {
        setBossWatching();
      }
    }
  }

  function updatePlayer() {
    player.isWorking = isSpaceHeld();
    player.isMoving = false;

    if (player.isWorking) return;

    let dx = 0;
    let dy = 0;
    if (keys['ArrowUp']) dy -= player.speed;
    if (keys['ArrowDown']) dy += player.speed;
    if (keys['ArrowLeft']) dx -= player.speed;
    if (keys['ArrowRight']) dx += player.speed;

    if (dx && dy) {
      dx *= 0.707;
      dy *= 0.707;
    }

    if (dx || dy) {
      player.isMoving = true;
      movePlayer(dx, dy);
    }
  }

  function update(dt) {
    if (state !== 'playing') return;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      endGame(false, '시간이 모두 지났습니다.\n아이템을 챙기고 보안검색대로 가지 못했어요.', '시간 초과');
      return;
    }
    hudTimer.textContent = Math.ceil(timeLeft);

    if (hitInvuln > 0) hitInvuln -= dt;

    updateBoss(dt);
    updatePlayer();
    updateFallingMails(dt);
    updateMailPopups(dt);
    updateCoffeeBoost(dt);
    updatePillBoost(dt);
    if (state !== 'playing') return;
    updateCollectibles();

    if (isBossWatching() && player.isMoving) {
      endGame(false, catchMessage(), '게임 오버');
      return;
    }

    const playerBox = { x: player.x - player.r, y: player.y - player.r, w: player.r * 2, h: player.r * 2 };
    if (rectsOverlap(playerBox, GOAL)) {
      if (!allItemsCollected()) return;
      endGame(true, `${playerName}님, 보안검색대 통과!\n퇴근 성공입니다.`, '🎉 클리어!');
    }
  }

  function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render();
    if (state === 'playing' || state === 'paused') {
      animId = requestAnimationFrame(gameLoop);
    }
  }

  function startGame(name, diffKey) {
    playerName = name.trim() || '플레이어';
    difficultyKey = diffKey in DIFFICULTY ? diffKey : 'normal';
    config = DIFFICULTY[difficultyKey];

    hudName.textContent = playerName;
    hudDifficulty.textContent = config.label;
    hudTimer.textContent = config.timeLimit;
    hudStatus.textContent = '사원증 · 노트북 · 가방을 찾아 보안검색대로!';
    hudStatus.className = '';

    resetGame();
    hideOverlay();
    showScreen('game-screen');
    state = 'playing';
    canvas.focus();

    if (animId) cancelAnimationFrame(animId);
    lastTime = performance.now();
    animId = requestAnimationFrame(gameLoop);
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    showOverlay('일시정지', '잠시 쉬어가세요.', { showResume: true });
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    hideOverlay();
    lastTime = performance.now();
  }

  function endGame(won, message, title) {
    state = won ? 'won' : 'lost';
    showOverlay(title || (won ? '🎉 클리어!' : '게임 오버'), message, { showResume: false });
  }

  function goToMenu() {
    state = 'menu';
    if (animId) cancelAnimationFrame(animId);
    hideOverlay();
    showScreen('start-screen');
  }

  startForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = playerNameInput.value.trim();
    if (!name) {
      playerNameInput.focus();
      playerNameInput.style.borderColor = '#f87171';
      setTimeout(() => { playerNameInput.style.borderColor = ''; }, 1500);
      return;
    }
    const diff = document.querySelector('input[name="difficulty"]:checked').value;
    startGame(name, diff);
  });

  btnPause.addEventListener('click', pauseGame);
  btnResume.addEventListener('click', resumeGame);
  btnRestart.addEventListener('click', () => {
    hideOverlay();
    startGame(playerName, difficultyKey);
  });
  btnMenu.addEventListener('click', goToMenu);

  window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });

  canvas.setAttribute('tabindex', '0');
})();
