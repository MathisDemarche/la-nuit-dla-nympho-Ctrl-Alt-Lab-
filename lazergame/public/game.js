(() => {
  'use strict';

  const searchParams = new URLSearchParams(window.location.search);
  const templeRunId = ['T1', 'T2'].includes(searchParams.get('temple')) ? searchParams.get('temple') : '';
  const requestedMode = searchParams.get('mode');
  const initialMode = templeRunId ? 'solo' : ['duo', 'spectator'].includes(requestedMode) ? requestedMode : 'solo';
  if (searchParams.get('embedded') === '1' && window.parent !== window) {
    document.body.classList.add('is-embedded');
  }

  const GRID_COLS = 19;
  const GRID_ROWS = 15;
  const FLOOR_COUNT = 4;
  const TOP_FLOOR = FLOOR_COUNT - 1;
  const BOTS_PER_FLOOR = 4;
  const TEX_SIZE = 256;
  const MAX_AMMO = 80;
  const AMMO_RECHARGE_BASE = 1.3;
  const AMMO_RECHARGE_TOP = 0.82;
  const RUN_DURATION = 135;
  const PLAYER_MAX_HP = 100;
  const PHASE_DURATION = 10;
  const DEFAULT_FOV_DEG = 92;
  const DASH_DURATION = 0.18;
  const DASH_COOLDOWN = 2.2;
  const BOT_HARD_MIN_DIST = 1.22;
  const BOT_RETREAT_DIST = 1.85;
  const BOT_HOLD_DIST = 2.65;
  const LEADERBOARD_KEY = 'namib_dedale_3d_rankings_v4';
  const CHANNEL_NAME = 'namib-dedale-3d-stream';

  const TILE = {
    FLOOR: 0,
    SOLID: 1,
    BREAKABLE: 2,
    PLATE: 3,
    STAIRS_UP: 4,
    EXIT: 5,
    STAIRS_DOWN: 6
  };

  const FLOOR_THEMES = [
    { code: 'NIV 0', name: 'SOUS-SOL BASE', wallBase: '#2c3138', panel: '#1f242b', trim: '#15181d', stripe: '#e5a00d', dust: '#4a3d2d', ceilTop: '#07090c', ceilBot: '#13171d', floorTop: '#101317', floorBot: '#1d2229', lightCol: 'rgba(229, 160, 13, 0.12)' },
    { code: 'NIV 1', name: 'LABO THERMIQUE', wallBase: '#3a3129', panel: '#2b241e', trim: '#1c1713', stripe: '#e5a00d', dust: '#5c4228', ceilTop: '#0d0a08', ceilBot: '#1f1712', floorTop: '#14110e', floorBot: '#261e17', lightCol: 'rgba(245, 158, 11, 0.14)' },
    { code: 'NIV 2', name: 'PASSERELLE RADAR', wallBase: '#253133', panel: '#1b2528', trim: '#12191b', stripe: '#22c55e', dust: '#3d392d', ceilTop: '#080e10', ceilBot: '#172327', floorTop: '#0e1416', floorBot: '#1a2528', lightCol: 'rgba(34, 197, 94, 0.12)' },
    { code: 'NIV 3', name: 'TOIT HELIPORT', wallBase: '#453b2f', panel: '#332b22', trim: '#211c16', stripe: '#22c55e', dust: '#755733', ceilTop: '#090b12', ceilBot: '#422a16', floorTop: '#1b1713', floorBot: '#2e251b', lightCol: 'rgba(254, 240, 138, 0.1)' }
  ];

  /* Liaisons escaliers dediees entre etages consecutifs sur la grille 19x15 (coordonnees impaires) */
  const STAIR_LINKS = [
    { fromFloor: 0, toFloor: 1, x: 17, y: 1 },
    { fromFloor: 0, toFloor: 1, x: 7, y: 13 },
    { fromFloor: 1, toFloor: 2, x: 9, y: 7 },
    { fromFloor: 1, toFloor: 2, x: 17, y: 9 },
    { fromFloor: 2, toFloor: 3, x: 3, y: 5 },
    { fromFloor: 2, toFloor: 3, x: 13, y: 11 }
  ];

  const PLATE_TYPES = [
    { id: 'SOL', color: '#e5a00d' },
    { id: 'HYD', color: '#22c55e' },
    { id: 'RAD', color: '#94a3b8' },
    { id: 'SUR', color: '#ef4444' },
    { id: '?', color: '#64748b' }
  ];

  const DEFAULT_LEADERBOARD = [
    { name: 'LEVIN-2018', score: 1780, doors: 12, clicks: 19, time: 46.2 },
    { name: 'QRX16-PILOT', score: 1450, doors: 9, clicks: 15, time: 52.8 },
    { name: 'CH2019-APEX', score: 1190, doors: 8, clicks: 21, time: 60.5 },
    { name: 'NAMIB-01', score: 920, doors: 6, clicks: 12, time: 68.1 }
  ];

  const select = (selector) => document.querySelector(selector);
  const selectAll = (selector) => Array.from(document.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const viewCanvas = select('#view-3d');
  const vctx = viewCanvas.getContext('2d');
  const planCanvas = select('#plan-2d');
  const pctx = planCanvas.getContext('2d');

  const currentTelemetry = {
    groundTemp: 58,
    airTemp: 42,
    humidity: 14,
    battery: 100,
    ch2019Alert: false
  };

  const gameState = {
    running: false,
    stage: 'maze',
    mode: 'solo',
    selectedMode: initialMode,
    fovDeg: DEFAULT_FOV_DEG,
    spectatorLive: false,
    lastRemoteFrameAt: 0,
    remoteSnapshot: null,
    planFloorOverride: null,
    timeLeft: RUN_DURATION,
    elapsed: 0,
    phase: 1,
    phaseTimer: PHASE_DURATION,
    floors: [],
    wallHp: {},
    stairOrientations: {},
    plates: [],
    players: [],
    bots: [],
    lasers: [],
    sparks: [],
    wallDebris: [],
    wallBlasts: [],
    floatingPopups: [],
    roofStars: [],
    plateSequence: [],
    activeRankTab: 'score',
    musicEnabled: true,
    guidanceEnabled: true,
    mapVersion: 1,
    sfxEnabled: true,
    broadcastTick: 0,
    aiDecisionTimer: 0,
    flashTimer: 0,
    runway: {
      winner: null,
      playerX: 0,
      playerY: 0,
      playerAngle: 0,
      playerEyeZ: 0.54,
      walkPhase: 0,
      vehicleX: 11.5,
      vehicleY: 0,
      speed: 0,
      distanceDriven: 0,
      driveTimer: 0,
      nightProgress: 0.32,
      fovBoostDeg: 0,
      overdriveActive: false,
      fadeAlpha: 0,
      stars: [],
      shootingStars: [],
      roadDust: []
    }
  };

  const keysPressed = new Set();
  let isDraggingView = false;
  let lastDragX = 0;

  function getActiveFovRad() {
    return (gameState.fovDeg * Math.PI) / 180;
  }


  /* =====================================================================
   * TEXTURES PROCEDURALES ULTRA-DETAILLEES 256x256 (2 VARIANTES PAR ETAGE)
   * ===================================================================== */
  const TEXTURES = {
    solid: [],
    breakableIntact: null,
    breakableDamaged: null
  };

  function hashNoise(x, y, seed) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function draw3DRivet(tctx, cx, cy, radius = 3.0) {
    tctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
    tctx.beginPath();
    tctx.arc(cx + 1.1, cy + 1.4, radius + 0.4, 0, Math.PI * 2);
    tctx.fill();

    const grad = tctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.35, 0.4, cx, cy, radius);
    grad.addColorStop(0, '#c2ccd8');
    grad.addColorStop(0.5, '#596372');
    grad.addColorStop(1, '#161a20');
    tctx.fillStyle = grad;
    tctx.beginPath();
    tctx.arc(cx, cy, radius, 0, Math.PI * 2);
    tctx.fill();

    /* Fente de vis industrielle */
    tctx.strokeStyle = 'rgba(10, 12, 16, 0.7)';
    tctx.lineWidth = 0.9;
    tctx.beginPath();
    tctx.moveTo(cx - radius * 0.55, cy);
    tctx.lineTo(cx + radius * 0.55, cy);
    tctx.stroke();
  }

  function createSolidWallTexture(theme, floorIdx, variant) {
    const S = TEX_SIZE;
    const seed = floorIdx * 31 + variant * 17 + 5;
    const tex = document.createElement('canvas');
    tex.width = S;
    tex.height = S;
    const tctx = tex.getContext('2d');

    /* 1. Base materiau avec eclairage vertical progressif */
    const baseGrad = tctx.createLinearGradient(0, 0, 0, S);
    baseGrad.addColorStop(0, theme.trim);
    baseGrad.addColorStop(0.11, theme.wallBase);
    baseGrad.addColorStop(0.48, theme.panel);
    baseGrad.addColorStop(0.84, theme.wallBase);
    baseGrad.addColorStop(1, theme.trim);
    tctx.fillStyle = baseGrad;
    tctx.fillRect(0, 0, S, S);

    /* 2. Acier brosse + grain mineral fin haute resolution */
    for (let y = 0; y < S; y += 1) {
      const streak = (hashNoise(y, seed, 1) - 0.5) * 16;
      if (Math.abs(streak) > 1.8) {
        tctx.fillStyle = streak > 0
          ? `rgba(255, 255, 255, ${(streak / 280).toFixed(3)})`
          : `rgba(0, 0, 0, ${(-streak / 190).toFixed(3)})`;
        tctx.fillRect(0, y, S, 1);
      }
    }
    for (let i = 0; i < 1400; i += 1) {
      const gx = Math.floor(hashNoise(i, 3, seed) * S);
      const gy = Math.floor(hashNoise(i, 7, seed) * S);
      const gw = 1 + Math.floor(hashNoise(i, 13, seed) * 2.5);
      const bright = hashNoise(i, 11, seed) > 0.52;
      tctx.fillStyle = bright ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.095)';
      tctx.fillRect(gx, gy, gw, 1.5);
    }

    /* 3. Helper panneau biseaute avec relief 3D et ombre portee */
    const drawBeveledPanel = (px, py, pw, ph, depthAlpha = 0.28) => {
      tctx.fillStyle = `rgba(8, 10, 14, ${depthAlpha})`;
      tctx.fillRect(px, py, pw, ph);
      /* Reflet speculaire interne diagonal */
      const sheen = tctx.createLinearGradient(px, py, px + pw, py + ph);
      sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
      tctx.fillStyle = sheen;
      tctx.fillRect(px, py, pw, ph);
      /* Biseau superieur / gauche */
      tctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      tctx.fillRect(px, py, pw, 2);
      tctx.fillRect(px, py, 2, ph);
      /* Biseau inferieur / droit */
      tctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      tctx.fillRect(px, py + ph - 3, pw, 3);
      tctx.fillRect(px + pw - 3, py, 3, ph);
    };

    const drawStencil = (text, x, y, col = 'rgba(230, 235, 241, 0.24)', size = 14) => {
      tctx.save();
      tctx.fillStyle = col;
      tctx.font = `bold ${size}px ui-monospace, Consolas, monospace`;
      tctx.textAlign = 'left';
      tctx.textBaseline = 'top';
      tctx.fillText(text, x, y);
      tctx.restore();
    };

    /* 4. Details architecturaux propres a chaque etage + 2 variantes pour casser la repetition */
    if (floorIdx === 0) {
      /* NIV 0 : Bunker souterrain beton/acier + armoires electriques */
      drawBeveledPanel(12, 22, 232, 82);
      drawBeveledPanel(12, 114, 232, 84);
      tctx.fillStyle = 'rgba(0,0,0,0.58)';
      tctx.fillRect(126, 22, 3, 176);
      tctx.fillStyle = 'rgba(255,255,255,0.12)';
      tctx.fillRect(129, 22, 1.5, 176);

      if (variant === 0) {
        /* Grille d'aeration profonde + lamelles inclinees */
        tctx.fillStyle = '#07090c';
        tctx.fillRect(26, 36, 84, 52);
        tctx.strokeStyle = '#3d4652';
        tctx.lineWidth = 2;
        tctx.strokeRect(26, 36, 84, 52);
        for (let vy = 42; vy <= 82; vy += 7) {
          tctx.fillStyle = '#2d343f';
          tctx.fillRect(30, vy, 76, 3.2);
          tctx.fillStyle = 'rgba(255,255,255,0.14)';
          tctx.fillRect(30, vy, 76, 1);
        }
        drawStencil('SEC-00', 142, 42, 'rgba(229, 160, 13, 0.34)', 15);
        drawStencil('CNES // BASE', 142, 62, 'rgba(230, 235, 241, 0.2)', 10);
      } else {
        /* Boitier technique avec manometre et voyants d'etat */
        drawBeveledPanel(26, 36, 86, 56, 0.48);
        tctx.fillStyle = '#0c1014';
        tctx.fillRect(34, 46, 44, 34);
        tctx.strokeStyle = '#e5a00d';
        tctx.lineWidth = 1.4;
        tctx.beginPath();
        tctx.moveTo(38, 66);
        tctx.lineTo(48, 56);
        tctx.lineTo(56, 70);
        tctx.lineTo(66, 54);
        tctx.lineTo(74, 62);
        tctx.stroke();
        /* 3 voyants LED */
        ['#22c55e', '#e5a00d', '#ef4444'].forEach((c, idx) => {
          tctx.fillStyle = c;
          tctx.beginPath();
          tctx.arc(96, 50 + idx * 12, 3.2, 0, Math.PI * 2);
          tctx.fill();
        });
        /* Gaine de cables verticale */
        const cableGrad = tctx.createLinearGradient(184, 0, 200, 0);
        cableGrad.addColorStop(0, '#0f1216');
        cableGrad.addColorStop(0.45, '#4c5663');
        cableGrad.addColorStop(1, '#0d1014');
        tctx.fillStyle = cableGrad;
        tctx.fillRect(184, 0, 16, S);
        [44, 128, 192].forEach((cy) => {
          tctx.fillStyle = '#15181e';
          tctx.fillRect(180, cy, 24, 8);
          tctx.fillStyle = '#e5a00d';
          tctx.fillRect(182, cy + 3, 20, 2);
        });
      }
    } else if (floorIdx === 1) {
      /* NIV 1 : Labo Thermique — tuyauteries cuivre/acier, radiateurs, isolation thermique */
      drawBeveledPanel(14, 24, 152, 172);
      /* Conduites thermiques cylindriques haute brillance */
      [190, 218].forEach((tx, idx) => {
        const pipeGrad = tctx.createLinearGradient(tx - 9, 0, tx + 11, 0);
        pipeGrad.addColorStop(0, '#14100c');
        pipeGrad.addColorStop(0.32, idx === 0 ? '#9c784e' : '#736558');
        pipeGrad.addColorStop(0.54, idx === 0 ? '#e8cfa6' : '#c6b8aa');
        pipeGrad.addColorStop(0.84, '#3d2d1d');
        pipeGrad.addColorStop(1, '#100c09');
        tctx.fillStyle = pipeGrad;
        tctx.fillRect(tx - 9, 0, 20, S);
        [42, 118, 186].forEach((cy) => {
          tctx.fillStyle = '#17130f';
          tctx.fillRect(tx - 11, cy, 24, 9);
          tctx.fillStyle = '#e5a00d';
          tctx.fillRect(tx - 9, cy + 3, 20, 2.5);
        });
      });

      if (variant === 0) {
        /* Radiateur dissipateur thermique incandescent */
        tctx.fillStyle = '#100c09';
        tctx.fillRect(28, 48, 122, 74);
        tctx.strokeStyle = '#4e3b27';
        tctx.lineWidth = 2;
        tctx.strokeRect(28, 48, 122, 74);
        for (let vy = 56; vy <= 112; vy += 9) {
          const glow = tctx.createLinearGradient(34, vy, 144, vy);
          glow.addColorStop(0, 'rgba(229, 160, 13, 0.25)');
          glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.65)');
          glow.addColorStop(1, 'rgba(229, 160, 13, 0.25)');
          tctx.fillStyle = glow;
          tctx.fillRect(34, vy, 110, 4);
        }
        drawStencil('THERM +70C', 30, 138, 'rgba(229, 160, 13, 0.36)', 13);
      } else {
        /* Vanne circulaire + jauge pression */
        drawBeveledPanel(30, 46, 118, 118, 0.36);
        tctx.strokeStyle = '#b45309';
        tctx.lineWidth = 5;
        tctx.beginPath();
        tctx.arc(89, 104, 30, 0, Math.PI * 2);
        tctx.stroke();
        tctx.strokeStyle = '#e5a00d';
        tctx.lineWidth = 2;
        for (let a = 0; a < 4; a += 1) {
          const rad = (a * Math.PI) / 2;
          tctx.beginPath();
          tctx.moveTo(89 - Math.cos(rad) * 28, 104 - Math.sin(rad) * 28);
          tctx.lineTo(89 + Math.cos(rad) * 28, 104 + Math.sin(rad) * 28);
          tctx.stroke();
        }
        tctx.fillStyle = '#1c1713';
        tctx.beginPath();
        tctx.arc(89, 104, 9, 0, Math.PI * 2);
        tctx.fill();
      }
    } else if (floorIdx === 2) {
      /* NIV 2 : Passerelle Radar — blindage composite + fibre optique emeraude */
      drawBeveledPanel(12, 22, 108, 174);
      drawBeveledPanel(136, 22, 108, 174);

      /* Rainure lumineuse LED a mi-hauteur */
      tctx.fillStyle = '#070b0d';
      tctx.fillRect(0, 98, S, 18);
      const ledGlow = tctx.createLinearGradient(0, 88, 0, 126);
      ledGlow.addColorStop(0, 'rgba(34, 197, 94, 0)');
      ledGlow.addColorStop(0.5, 'rgba(34, 197, 94, 0.42)');
      ledGlow.addColorStop(1, 'rgba(34, 197, 94, 0)');
      tctx.fillStyle = ledGlow;
      tctx.fillRect(0, 88, S, 38);
      tctx.fillStyle = '#22c55e';
      tctx.fillRect(20, 105, 90, 4);
      tctx.fillRect(146, 105, 90, 4);

      if (variant === 1) {
        /* Ecran radar encastre */
        tctx.fillStyle = '#060c0b';
        tctx.fillRect(28, 36, 76, 52);
        tctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
        tctx.lineWidth = 1.4;
        tctx.strokeRect(28, 36, 76, 52);
        tctx.beginPath();
        tctx.arc(66, 62, 18, 0, Math.PI * 2);
        tctx.moveTo(66, 62);
        tctx.lineTo(80, 50);
        tctx.stroke();
        drawStencil('RADAR-N2', 148, 44, 'rgba(34, 197, 94, 0.36)', 13);
      } else {
        drawStencil('PASSERELLE 02', 24, 134, 'rgba(230, 235, 241, 0.22)', 11);
      }
    } else {
      /* NIV 3 : Toit Heliport — blocs beton desertique erodes par le vent du Namib + joints mortier */
      for (let row = 0; row < 5; row += 1) {
        const y0 = 14 + row * 38;
        const offset = (row % 2) * 56;
        for (let bx = -56; bx < S; bx += 112) {
          drawBeveledPanel(bx + offset + 3, y0, 106, 33, 0.26);
        }
      }
      if (variant === 1) {
        drawStencil('HELIPORT H', 24, 58, 'rgba(34, 197, 94, 0.34)', 16);
        drawStencil('EXTRACTION 24S', 24, 80, 'rgba(229, 160, 13, 0.32)', 11);
      }
    }

    /* 5. Traces d'usure, rayures metalliques et coulees de poussiere / corrosion */
    for (let s = 0; s < 14; s += 1) {
      const sx = Math.floor(hashNoise(s, 19, seed) * (S - 20)) + 10;
      const sy = Math.floor(hashNoise(s, 23, seed) * 140) + 18;
      const sh = 18 + Math.floor(hashNoise(s, 29, seed) * 55);
      const streakGrad = tctx.createLinearGradient(sx, sy, sx, sy + sh);
      streakGrad.addColorStop(0, 'rgba(18, 12, 8, 0.28)');
      streakGrad.addColorStop(1, 'rgba(18, 12, 8, 0)');
      tctx.fillStyle = streakGrad;
      tctx.fillRect(sx, sy, 2.5, sh);
    }

    /* 6. Rivets 3D industriels aux coins des panneaux */
    [22, 116, 140, 234].forEach((rx) => {
      [34, 96, 186].forEach((ry) => {
        draw3DRivet(tctx, rx, ry, 2.9);
      });
    });

    /* 7. Plinthe de securite + chevrons + accumulation sableuse Namib + AO haut/bas */
    tctx.fillStyle = '#111418';
    tctx.fillRect(0, 208, S, 48);
    tctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    tctx.fillRect(0, 208, S, 2);
    tctx.fillStyle = theme.stripe;
    tctx.fillRect(0, 214, S, 13);
    tctx.fillStyle = '#111418';
    for (let hx = -24; hx < S + 24; hx += 30) {
      tctx.beginPath();
      tctx.moveTo(hx, 227);
      tctx.lineTo(hx + 11, 214);
      tctx.lineTo(hx + 21, 214);
      tctx.lineTo(hx + 10, 227);
      tctx.closePath();
      tctx.fill();
    }

    const dustGrad = tctx.createLinearGradient(0, S - 52, 0, S);
    dustGrad.addColorStop(0, 'rgba(104, 76, 44, 0)');
    dustGrad.addColorStop(0.62, 'rgba(104, 76, 44, 0.34)');
    dustGrad.addColorStop(1, 'rgba(8, 10, 13, 0.72)');
    tctx.fillStyle = dustGrad;
    tctx.fillRect(0, S - 52, S, 52);

    const topAO = tctx.createLinearGradient(0, 0, 0, 32);
    topAO.addColorStop(0, 'rgba(4, 6, 9, 0.74)');
    topAO.addColorStop(1, 'rgba(4, 6, 9, 0)');
    tctx.fillStyle = topAO;
    tctx.fillRect(0, 0, S, 32);

    /* Jointures d'angle verticales pour une lecture de volume nette */
    tctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    tctx.fillRect(0, 0, 3, S);
    tctx.fillRect(S - 3, 0, 3, S);

    return tex;
  }

  function createBreakableWallTexture(isDamaged) {
    const S = TEX_SIZE;
    const tex = document.createElement('canvas');
    tex.width = S;
    tex.height = S;
    const tctx = tex.getContext('2d');

    const bgGrad = tctx.createLinearGradient(0, 0, 0, S);
    bgGrad.addColorStop(0, isDamaged ? '#4d300f' : '#3d2b17');
    bgGrad.addColorStop(0.5, isDamaged ? '#694314' : '#543d22');
    bgGrad.addColorStop(1, '#24180c');
    tctx.fillStyle = bgGrad;
    tctx.fillRect(0, 0, S, S);

    /* Blocs de beton/gres biseautes + joints mortier profonds */
    for (let row = 0; row < 6; row += 1) {
      const y = 6 + row * 34;
      const off = (row % 2) * 48;
      for (let x = -48; x < S; x += 96) {
        const bx = x + off;
        tctx.fillStyle = 'rgba(10, 7, 4, 0.36)';
        tctx.fillRect(bx, y, 92, 30);
        tctx.fillStyle = 'rgba(255, 224, 165, 0.14)';
        tctx.fillRect(bx + 2, y + 2, 88, 2.5);
        tctx.fillRect(bx + 2, y + 2, 2.5, 26);
        tctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        tctx.fillRect(bx, y + 27, 92, 3);
      }
    }

    /* Grain mineral & eclats */
    for (let i = 0; i < 1600; i += 1) {
      const gx = Math.floor(hashNoise(i, 5, isDamaged ? 9 : 4) * S);
      const gy = Math.floor(hashNoise(i, 13, isDamaged ? 9 : 4) * S);
      tctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 180, 0.085)' : 'rgba(10, 6, 3, 0.17)';
      tctx.fillRect(gx, gy, 2.2, 2.2);
    }

    /* Breche centrale + grille de fers a beton tordus si deja endommage */
    if (isDamaged) {
      const glow = tctx.createRadialGradient(126, 114, 8, 126, 114, 82);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
      glow.addColorStop(0.45, 'rgba(229, 160, 13, 0.6)');
      glow.addColorStop(1, 'rgba(229, 160, 13, 0)');
      tctx.fillStyle = glow;
      tctx.beginPath();
      tctx.arc(126, 114, 82, 0, Math.PI * 2);
      tctx.fill();

      /* Cavite sombre au coeur + armatures acier */
      tctx.fillStyle = '#120d08';
      tctx.beginPath();
      tctx.moveTo(96, 86);
      tctx.lineTo(148, 76);
      tctx.lineTo(166, 122);
      tctx.lineTo(132, 152);
      tctx.lineTo(88, 134);
      tctx.closePath();
      tctx.fill();

      tctx.strokeStyle = '#525b66';
      tctx.lineWidth = 4.5;
      tctx.beginPath();
      tctx.moveTo(84, 80);
      tctx.lineTo(168, 146);
      tctx.moveTo(90, 144);
      tctx.lineTo(164, 82);
      tctx.moveTo(126, 72);
      tctx.lineTo(124, 158);
      tctx.stroke();
    }

    /* Reseau de fissures profondes + sous-ramifications */
    const drawCrack = (pts, width) => {
      tctx.strokeStyle = '#0c0804';
      tctx.lineWidth = width + 4.5;
      tctx.beginPath();
      tctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) tctx.lineTo(pts[i][0], pts[i][1]);
      tctx.stroke();

      tctx.strokeStyle = isDamaged ? '#fef08a' : '#e5a00d';
      tctx.lineWidth = width;
      tctx.beginPath();
      tctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) tctx.lineTo(pts[i][0], pts[i][1]);
      tctx.stroke();
    };

    drawCrack([[28, 22], [86, 72], [126, 114], [218, 56]], isDamaged ? 5.2 : 2.8);
    drawCrack([[126, 114], [92, 184], [170, 202]], isDamaged ? 4.4 : 2.4);
    drawCrack([[86, 72], [38, 112]], isDamaged ? 3.2 : 1.8);
    if (isDamaged) {
      drawCrack([[32, 148], [126, 114], [224, 166]], 4.0);
      drawCrack([[126, 26], [126, 114]], 3.6);
    }

    /* Bande de danger fragilite + cadre exterieur */
    tctx.fillStyle = isDamaged ? '#e5a00d' : '#c28412';
    tctx.fillRect(0, 214, S, 26);
    tctx.fillStyle = '#111315';
    for (let x = -24; x < S + 24; x += 32) {
      tctx.beginPath();
      tctx.moveTo(x, 240);
      tctx.lineTo(x + 14, 214);
      tctx.lineTo(x + 26, 214);
      tctx.lineTo(x + 12, 240);
      tctx.closePath();
      tctx.fill();
    }

    tctx.strokeStyle = '#0e1013';
    tctx.lineWidth = 6;
    tctx.strokeRect(2, 2, S - 4, S - 4);

    return tex;
  }

  function buildProceduralTextures() {
    TEXTURES.solid = FLOOR_THEMES.map((theme, idx) => [
      createSolidWallTexture(theme, idx, 0),
      createSolidWallTexture(theme, idx, 1)
    ]);
    TEXTURES.breakableIntact = createBreakableWallTexture(false);
    TEXTURES.breakableDamaged = createBreakableWallTexture(true);
  }

  function resizeViewport() {
    const winW = Math.max(320, window.innerWidth);
    const winH = Math.max(240, window.innerHeight);
    const scale = Math.min(1, 1120 / winW);
    viewCanvas.width = Math.round(winW * scale);
    viewCanvas.height = Math.round(winH * scale);
    if (!gameState.running && gameState.players.length > 0) {
      render3DScene(null);
    }
  }

  /* =====================================================================
   * RESEAU RENDER (API LEADERBOARD + WEBSOCKET VISITEUR LIVE + FALLBACK LOCAL)
   * ===================================================================== */
  const IS_HTTP_HOST = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const MY_SESSION_ID = `s_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;

  const netState = {
    ws: null,
    wsReady: false,
    reconnectDelay: 1500,
    reconnectTimer: null,
    lastSentMapVersion: -1,
    activeSessions: [],
    watchedSessionId: null,
    remoteMaps: new Map(),
    serverLeaderboard: null,
    usingServerLeaderboard: false
  };

  function sendWsMessage(msg) {
    if (netState.ws && netState.ws.readyState === WebSocket.OPEN) {
      try {
        netState.ws.send(JSON.stringify(msg));
        return true;
      } catch (error) {
        return false;
      }
    }
    return false;
  }

  function updateSpectatorUI() {
    const statusEl = select('#spectator-status');
    const dotEl = select('#spectator-dot');
    const selectEl = select('#spectator-select');
    if (!statusEl || !dotEl || !selectEl) {
      return;
    }

    const sessions = netState.activeSessions;
    if (gameState.spectatorLive && gameState.remoteSnapshot) {
      const pName = gameState.remoteSnapshot.playerName || 'NAMIB-01';
      const total = sessions.length;
      dotEl.classList.add('is-live');
      statusEl.textContent = total > 1
        ? `LIVE · ${pName} (${total} PARTIES)`
        : `VUE VISITEUR 3D · LIVE (${pName})`;
    } else {
      dotEl.classList.remove('is-live');
      statusEl.textContent = IS_HTTP_HOST
        ? (netState.wsReady
          ? (sessions.length ? 'EN ATTENTE DU FLUX DU PILOTE' : 'AUCUNE PARTIE ACTIVE · EN ATTENTE')
          : 'SERVEUR INJOIGNABLE · RECONNEXION...')
        : 'FLUX LOCAL · OUVRE UNE AUTRE PARTIE';
    }

    if (sessions.length > 0 && gameState.mode === 'spectator') {
      selectEl.hidden = false;
      const currentVal = netState.watchedSessionId || '';
      selectEl.textContent = '';
      sessions.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.playerName} · NIV ${s.floor} · ${s.score} PTS`;
        if (s.id === currentVal) {
          opt.selected = true;
        }
        selectEl.appendChild(opt);
      });
    } else {
      selectEl.hidden = true;
    }
  }

  function syncPlayerRoleWithServer() {
    if (!netState.wsReady) {
      return;
    }
    if (gameState.running && gameState.mode === 'spectator') {
      sendWsMessage({
        type: 'hello',
        role: 'spectator',
        targetSessionId: netState.watchedSessionId
      });
    } else if (gameState.running && (gameState.mode === 'solo' || gameState.mode === 'duo')) {
      netState.lastSentMapVersion = -1;
      sendWsMessage({
        type: 'hello',
        role: 'player',
        sessionId: MY_SESSION_ID
      });
      if (gameState.stage === 'maze') {
        broadcastLiveFrame();
      }
    } else {
      sendWsMessage({
        type: 'hello',
        role: 'menu',
        sessionId: MY_SESSION_ID
      });
    }
  }

  function handleIncomingRemoteFrame(sessionId, payload) {
    if (gameState.mode !== 'spectator' || !payload) {
      return;
    }
    let floors = payload.floors;
    let stairOrientations = payload.stairOrientations;
    const mapVer = payload.mapVersion || 1;

    if (!floors) {
      const cached = netState.remoteMaps.get(sessionId);
      if (cached && cached.mapVersion === mapVer) {
        floors = cached.floors;
        stairOrientations = cached.stairOrientations;
      } else {
        sendWsMessage({ type: 'requestMap', sessionId });
        if (!cached) {
          return;
        }
        floors = cached.floors;
        stairOrientations = cached.stairOrientations;
      }
    } else if (sessionId) {
      netState.remoteMaps.set(sessionId, {
        mapVersion: mapVer,
        floors,
        stairOrientations: stairOrientations || {}
      });
    }

    netState.watchedSessionId = sessionId || netState.watchedSessionId;
    gameState.remoteSnapshot = {
      ...payload,
      isRemote: true,
      mapVersion: mapVer,
      floors,
      stairOrientations: stairOrientations || {}
    };
    gameState.spectatorLive = true;
    gameState.lastRemoteFrameAt = performance.now();
    updateSpectatorUI();
  }

  function connectLiveSocket() {
    if (!IS_HTTP_HOST || typeof WebSocket === 'undefined') {
      return;
    }
    if (netState.ws && (netState.ws.readyState === WebSocket.OPEN || netState.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      netState.ws = ws;

      ws.addEventListener('open', () => {
        netState.wsReady = true;
        netState.reconnectDelay = 1500;
        syncPlayerRoleWithServer();
        updateSpectatorUI();
      });

      ws.addEventListener('message', (event) => {
        let msg = null;
        try {
          msg = JSON.parse(event.data);
        } catch (error) {
          return;
        }
        if (!msg || typeof msg.type !== 'string') {
          return;
        }

        if (msg.type === 'leaderboard' && Array.isArray(msg.entries)) {
          netState.serverLeaderboard = msg.entries;
          netState.usingServerLeaderboard = true;
          updateLeaderboardHeading();
          renderLeaderboard();
        } else if (msg.type === 'sessions' && Array.isArray(msg.sessions)) {
          netState.activeSessions = msg.sessions;
          if (msg.watchedSessionId !== undefined) {
            netState.watchedSessionId = msg.watchedSessionId;
          }
          if (msg.sessions.length === 0 && gameState.mode === 'spectator') {
            gameState.spectatorLive = false;
            gameState.remoteSnapshot = null;
          }
          updateSpectatorUI();
        } else if (msg.type === 'map' && msg.sessionId && Array.isArray(msg.floors)) {
          netState.remoteMaps.set(msg.sessionId, {
            mapVersion: msg.mapVersion || 1,
            floors: msg.floors,
            stairOrientations: msg.stairOrientations || {}
          });
        } else if (msg.type === 'frame3d' && msg.payload) {
          handleIncomingRemoteFrame(msg.sessionId, msg.payload);
        }
      });

      ws.addEventListener('close', () => {
        netState.wsReady = false;
        netState.ws = null;
        updateSpectatorUI();
        if (netState.reconnectTimer) {
          clearTimeout(netState.reconnectTimer);
        }
        netState.reconnectTimer = setTimeout(() => {
          netState.reconnectDelay = Math.min(8000, Math.round(netState.reconnectDelay * 1.5));
          connectLiveSocket();
        }, netState.reconnectDelay);
      });

      ws.addEventListener('error', () => {
        /* Gere via l'evenement close */
      });
    } catch (error) {
      netState.wsReady = false;
    }
  }

  /* Fallback entre onglets pour les lancements hors serveur HTTP. */
  let liveChannel = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      liveChannel = new BroadcastChannel(CHANNEL_NAME);
      liveChannel.onmessage = (event) => {
        if (!netState.wsReady && gameState.mode === 'spectator' && event.data?.type === 'frame3d') {
          handleIncomingRemoteFrame('local_tab', event.data.payload);
        }
      };
    }
  } catch { liveChannel = null; }

  /* =====================================================================
   * AUDIO PROCEDURAL LIBRE DE DROITS (WEB AUDIO API)
   * ===================================================================== */
  let audioCtx = null;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensureAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
      return null;
    }
    if (!audioCtx) {
      audioCtx = new AudioCtor();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone(freq, duration, waveType = 'triangle', volume = 0.05, delay = 0) {
    if (!gameState.sfxEnabled) {
      return;
    }
    try {
      const ac = ensureAudioContext();
      if (!ac) {
        return;
      }
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const start = ac.currentTime + delay;

      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + duration);
    } catch (error) {
      /* Audio bloque */
    }
  }

  const audioFX = {
    laser: (weapon) => {
      if (weapon === 'pierce') {
        playTone(170, 0.14, 'sawtooth', 0.06);
        playTone(520, 0.1, 'square', 0.04, 0.03);
      } else if (weapon === 'ricochet') {
        playTone(760, 0.06, 'sine', 0.05);
        playTone(1140, 0.07, 'triangle', 0.04, 0.04);
      } else {
        playTone(640, 0.06, 'triangle', 0.05);
        playTone(320, 0.07, 'sine', 0.03, 0.02);
      }
    },
    wallCrack: () => {
      playTone(175, 0.09, 'square', 0.055);
      playTone(108, 0.14, 'sawtooth', 0.055, 0.035);
      playTone(72, 0.16, 'triangle', 0.05, 0.06);
    },
    wallShatter: () => {
      if (!gameState.sfxEnabled) {
        return;
      }
      playTone(130, 0.18, 'sawtooth', 0.075);
      playTone(68, 0.28, 'triangle', 0.085, 0.03);
      playTone(340, 0.09, 'square', 0.04, 0.02);
      try {
        const ac = ensureAudioContext();
        if (!ac) return;
        const dur = 0.48;
        const bufSize = Math.floor(ac.sampleRate * dur);
        const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i += 1) {
          const env = Math.pow(1 - i / bufSize, 1.8);
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, ac.currentTime);
        filter.frequency.exponentialRampToValueAtTime(180, ac.currentTime + dur);
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.085, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ac.destination);
        src.start();
        src.stop(ac.currentTime + dur);
      } catch (error) {
        /* Audio indisponible */
      }
    },
    wallDeflect: () => {
      playTone(430, 0.05, 'sawtooth', 0.04);
      playTone(215, 0.08, 'sawtooth', 0.05, 0.04);
    },
    plate: () => {
      playTone(480, 0.06, 'triangle', 0.05);
      playTone(720, 0.09, 'sine', 0.05, 0.04);
    },
    stairs: (goingUp) => {
      /* Pas metalliques rapides montant ou descendant les marches */
      const notes = goingUp ? [160, 200, 245, 300] : [300, 245, 200, 160];
      notes.forEach((f, idx) => playTone(f, 0.065, 'triangle', 0.05, idx * 0.08));
    },
    portalExit: () => {
      [330, 440, 660, 880].forEach((f, idx) => playTone(f, 0.14, 'sine', 0.06, idx * 0.06));
    },
    roverDrive: () => {
      if (!gameState.sfxEnabled) {
        return;
      }
      try {
        const ac = ensureAudioContext();
        if (!ac) {
          return;
        }
        const t0 = ac.currentTime;
        const duration = 5.4;

        /* 1. Moteur 6x6 + turbine electrique avec passage Overdrive a t+1.35s */
        const engineOsc = ac.createOscillator();
        const motorOsc = ac.createOscillator();
        const engineFilter = ac.createBiquadFilter();
        const engineGain = ac.createGain();

        engineFilter.type = 'lowpass';
        engineFilter.frequency.setValueAtTime(240, t0);
        engineFilter.frequency.exponentialRampToValueAtTime(620, t0 + 1.3);
        engineFilter.frequency.exponentialRampToValueAtTime(1450, t0 + 3.2);
        engineFilter.frequency.exponentialRampToValueAtTime(320, t0 + duration);

        engineOsc.type = 'sawtooth';
        engineOsc.frequency.setValueAtTime(48, t0);
        engineOsc.frequency.linearRampToValueAtTime(92, t0 + 1.3);
        engineOsc.frequency.setValueAtTime(76, t0 + 1.38);
        engineOsc.frequency.exponentialRampToValueAtTime(168, t0 + 4.0);

        motorOsc.type = 'triangle';
        motorOsc.frequency.setValueAtTime(104, t0);
        motorOsc.frequency.exponentialRampToValueAtTime(240, t0 + 1.35);
        motorOsc.frequency.exponentialRampToValueAtTime(490, t0 + 4.1);

        engineGain.gain.setValueAtTime(0.01, t0);
        engineGain.gain.linearRampToValueAtTime(0.058, t0 + 0.8);
        engineGain.gain.linearRampToValueAtTime(0.072, t0 + 1.6);
        engineGain.gain.linearRampToValueAtTime(0.048, t0 + 3.9);
        engineGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

        engineOsc.connect(engineFilter);
        motorOsc.connect(engineFilter);
        engineFilter.connect(engineGain);
        engineGain.connect(ac.destination);

        engineOsc.start(t0);
        motorOsc.start(t0);
        engineOsc.stop(t0 + duration + 0.05);
        motorOsc.stop(t0 + duration + 0.05);

        /* 2. Impulsion sonore d'enclenchement Overdrive */
        const boostOsc = ac.createOscillator();
        const boostGain = ac.createGain();
        boostOsc.type = 'sine';
        boostOsc.frequency.setValueAtTime(220, t0 + 1.35);
        boostOsc.frequency.exponentialRampToValueAtTime(880, t0 + 1.75);
        boostGain.gain.setValueAtTime(0.0001, t0 + 1.34);
        boostGain.gain.linearRampToValueAtTime(0.065, t0 + 1.42);
        boostGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.9);
        boostOsc.connect(boostGain);
        boostGain.connect(ac.destination);
        boostOsc.start(t0 + 1.34);
        boostOsc.stop(t0 + 1.95);

        /* 3. Nappe synthetique stellaire (accord large sous les etoiles du Namib) */
        const chordNotes = [220, 261.63, 329.63, 392.0, 493.88];
        chordNotes.forEach((freq, idx) => {
          const padOsc = ac.createOscillator();
          const padGain = ac.createGain();
          padOsc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          padOsc.frequency.setValueAtTime(freq, t0 + 1.2);
          padGain.gain.setValueAtTime(0.0001, t0 + 1.2);
          padGain.gain.linearRampToValueAtTime(0.017, t0 + 2.4 + idx * 0.12);
          padGain.gain.linearRampToValueAtTime(0.014, t0 + 4.1);
          padGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
          padOsc.connect(padGain);
          padGain.connect(ac.destination);
          padOsc.start(t0 + 1.2);
          padOsc.stop(t0 + duration + 0.05);
        });

        /* 4. Souffle du vent desertique a haute vitesse */
        const bufSize = Math.floor(ac.sampleRate * duration);
        const noiseBuf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufSize; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        const noiseSrc = ac.createBufferSource();
        noiseSrc.buffer = noiseBuf;
        const windFilter = ac.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.setValueAtTime(320, t0);
        windFilter.frequency.exponentialRampToValueAtTime(1650, t0 + 3.8);
        windFilter.Q.value = 1.6;
        const windGain = ac.createGain();
        windGain.gain.setValueAtTime(0.001, t0);
        windGain.gain.linearRampToValueAtTime(0.026, t0 + 2.8);
        windGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        noiseSrc.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(ac.destination);
        noiseSrc.start(t0);
        noiseSrc.stop(t0 + duration);
      } catch (error) {
        /* Audio indisponible */
      }
    },
    surpriseHorn: () => {
      [310, 470, 280, 560].forEach((f, idx) => playTone(f, 0.09, 'sawtooth', 0.05, idx * 0.055));
    },
    teleport: () => {
      [300, 520, 840, 1260].forEach((f, idx) => playTone(f, 0.07, 'sine', 0.05, idx * 0.04));
    },
    combo: () => {
      [523, 659, 784, 1046].forEach((f, idx) => playTone(f, 0.14, 'triangle', 0.065, idx * 0.07));
    },
    botAlert: () => {
      playTone(880, 0.07, 'square', 0.04);
      playTone(640, 0.08, 'square', 0.04, 0.08);
    },
    hitmarker: (isKill) => {
      playTone(isKill ? 1580 : 1180, 0.045, 'square', isKill ? 0.065 : 0.045);
      if (isKill) {
        playTone(1960, 0.08, 'triangle', 0.06, 0.035);
      }
    },
    dash: () => {
      playTone(220, 0.12, 'sawtooth', 0.05);
      playTone(540, 0.14, 'sine', 0.045, 0.02);
    },
    footstep: () => {
      playTone(92 + Math.random() * 18, 0.028, 'triangle', 0.016);
    },
    sniperLock: () => {
      playTone(1320, 0.06, 'sine', 0.035);
    },
    hit: () => playTone(135, 0.18, 'sawtooth', 0.07),
    win: () => [523, 659, 784, 987, 1046].forEach((f, idx) => playTone(f, 0.18, 'triangle', 0.07, idx * 0.08)),
    defeat: () => {
      [280, 220, 175, 115].forEach((f, idx) => playTone(f, 0.24, 'sawtooth', 0.065, idx * 0.11));
      playTone(68, 0.55, 'triangle', 0.075, 0.34);
    }
  };

  function startSoundtrack() {
    stopSoundtrack();
    if (!gameState.musicEnabled) {
      return;
    }
    const bassLine = [110, 110, 146.8, 130.8, 110, 164.8, 130.8, 98];
    const scheduleNextBeat = () => {
      if (!gameState.running || !gameState.musicEnabled) {
        return;
      }
      const p1 = gameState.players[0];
      const tense = gameState.timeLeft < 25 || currentTelemetry.ch2019Alert || (p1 && p1.floor >= 2);
      const intervalMs = tense ? 245 : 330;

      try {
        const ac = ensureAudioContext();
        if (ac && gameState.stage === 'maze') {
          const freq = bassLine[bgmStep % bassLine.length];
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = tense ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq, ac.currentTime);
          gain.gain.setValueAtTime(tense ? 0.018 : 0.02, ac.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.2);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start();
          osc.stop(ac.currentTime + 0.21);

          /* Pulse aigu tactique en zone haute tension */
          if (tense && bgmStep % 2 === 1) {
            const hi = ac.createOscillator();
            const hGain = ac.createGain();
            hi.type = 'square';
            hi.frequency.setValueAtTime(880, ac.currentTime);
            hGain.gain.setValueAtTime(0.009, ac.currentTime);
            hGain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.045);
            hi.connect(hGain);
            hGain.connect(ac.destination);
            hi.start();
            hi.stop(ac.currentTime + 0.05);
          }
          bgmStep += 1;
        }
      } catch (error) {
        /* Audio inactif */
      }

      bgmTimer = setTimeout(scheduleNextBeat, intervalMs);
    };

    bgmTimer = setTimeout(scheduleNextBeat, 120);
  }

  function stopSoundtrack() {
    if (bgmTimer) {
      clearTimeout(bgmTimer);
      bgmTimer = null;
    }
  }

  /* =====================================================================
   * JOURNAL COMPACT & CLASSEMENTS MULTI-CRITERES
   * ===================================================================== */
  function pushEventLog(message, tone = 'accent') {
    const list = select('#event-log');
    const item = document.createElement('li');
    item.className = `log-${tone}`;
    item.textContent = message;
    list.prepend(item);
    while (list.children.length > 3) {
      list.lastElementChild.remove();
    }
  }

  function updateLeaderboardHeading() {
    const heading = select('#leaderboard-heading');
    if (heading) {
      heading.textContent = netState.usingServerLeaderboard
        ? 'CLASSEMENT SERVEUR (LIVE)'
        : 'CLASSEMENT LOCAL';
    }
  }

  function loadLocalLeaderboard() {
    try {
      const raw = localStorage.getItem(LEADERBOARD_KEY);
      if (!raw) {
        return [...DEFAULT_LEADERBOARD];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : [...DEFAULT_LEADERBOARD];
    } catch (error) {
      return [...DEFAULT_LEADERBOARD];
    }
  }

  function loadLeaderboard() {
    if (Array.isArray(netState.serverLeaderboard) && netState.serverLeaderboard.length > 0) {
      return netState.serverLeaderboard;
    }
    return loadLocalLeaderboard();
  }

  async function fetchServerLeaderboard() {
    if (!IS_HTTP_HOST || typeof fetch === 'undefined') {
      return;
    }
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' });
      if (!res.ok) {
        return;
      }
      const data = await res.json();
      if (data && Array.isArray(data.entries)) {
        netState.serverLeaderboard = data.entries;
        netState.usingServerLeaderboard = true;
        updateLeaderboardHeading();
        renderLeaderboard();
      }
    } catch (error) {
      /* Serveur hors ligne : fallback local automatique */
    }
  }

  function saveLeaderboardEntry(entry) {
    const localEntries = loadLocalLeaderboard();
    localEntries.push(entry);
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(localEntries.slice(-40)));
    } catch (error) {
      /* Stockage local indisponible */
    }

    if (Array.isArray(netState.serverLeaderboard)) {
      netState.serverLeaderboard = [...netState.serverLeaderboard, entry];
    }
    renderLeaderboard();

    if (IS_HTTP_HOST && typeof fetch !== 'undefined') {
      return fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.entries)) {
            netState.serverLeaderboard = data.entries;
            netState.usingServerLeaderboard = true;
            updateLeaderboardHeading();
            renderLeaderboard();
          }
        })
        .catch(() => {
          /* Enregistrement local deja effectue */
        });
    }
    return Promise.resolve(null);
  }

  function populateLeaderboardList(targetSelector, criterion, limit) {
    const list = select(targetSelector);
    if (!list) {
      return;
    }
    const entries = loadLeaderboard();
    const sorted = [...entries].sort((a, b) => {
      if (criterion === 'doors') return b.doors - a.doors || b.score - a.score;
      if (criterion === 'clicks') return a.clicks - b.clicks || b.score - a.score;
      if (criterion === 'time') return a.time - b.time || b.score - a.score;
      return b.score - a.score;
    }).slice(0, limit);

    list.textContent = '';
    sorted.forEach((entry, index) => {
      const li = document.createElement('li');
      if (index === 0) li.className = 'is-top';

      const pos = document.createElement('span');
      pos.className = 'lb-pos';
      pos.textContent = `#${index + 1}`;

      const name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = entry.name;

      const val = document.createElement('span');
      val.className = 'lb-val';
      if (criterion === 'doors') val.textContent = `${entry.doors} PLQ`;
      else if (criterion === 'clicks') val.textContent = `${entry.clicks} TIRS`;
      else if (criterion === 'time') val.textContent = `${entry.time.toFixed(1)}s`;
      else val.textContent = `${entry.score} PTS`;

      li.append(pos, name, val);
      list.appendChild(li);
    });
  }

  function renderLeaderboard() {
    populateLeaderboardList('#leaderboard-list', gameState.activeRankTab, 5);
    populateLeaderboardList('#end-leaderboard', 'score', 3);
  }

  /* =====================================================================
   * GENERATION DU LABYRINTHE 2 ETAGES, ESCALIERS, PLAQUES & BOTS
   * ===================================================================== */
  function buildSingleFloorGrid(floorIndex, wallHp, stairOrientations) {
    const grid = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(TILE.SOLID));
    const floorStairs = STAIR_LINKS.filter((l) => l.fromFloor === floorIndex || l.toFloor === floorIndex);
    const stairSet = new Set(floorStairs.map((s) => `${s.x},${s.y}`));
    const isStairCell = (x, y) => stairSet.has(`${x},${y}`);
    const isAdjToStair = (x, y) => floorStairs.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) === 1);

    /* 1. Creuse un labyrinthe 100% connexe sur toutes les cellules impaires HORS escaliers */
    const stack = [[1, 1]];
    grid[1][1] = TILE.FLOOR;

    while (stack.length > 0) {
      const [cx, cy] = stack[stack.length - 1];
      const neighbors = [
        [cx + 2, cy, cx + 1, cy],
        [cx - 2, cy, cx - 1, cy],
        [cx, cy + 2, cx, cy + 1],
        [cx, cy - 2, cx, cy - 1]
      ].filter(([nx, ny]) => (
        nx > 0 && ny > 0 && nx < GRID_COLS - 1 && ny < GRID_ROWS - 1 &&
        !isStairCell(nx, ny) &&
        grid[ny][nx] === TILE.SOLID
      ));

      if (neighbors.length === 0) {
        stack.pop();
        continue;
      }

      const [nx, ny, wx, wy] = neighbors[Math.floor(Math.random() * neighbors.length)];
      grid[wy][wx] = TILE.FLOOR;
      grid[ny][nx] = TILE.FLOOR;
      stack.push([nx, ny]);
    }

    /* Securite : relie toute cellule impaire non-escalier qui aurait ete isolee */
    const cardinalStep = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 1; y < GRID_ROWS - 1; y += 2) {
      for (let x = 1; x < GRID_COLS - 1; x += 2) {
        if (isStairCell(x, y) || grid[y][x] === TILE.FLOOR) {
          continue;
        }
        for (let i = 0; i < cardinalStep.length; i += 1) {
          const [dx, dy] = cardinalStep[i];
          const nx = x + dx * 2;
          const ny = y + dy * 2;
          if (nx > 0 && ny > 0 && nx < GRID_COLS - 1 && ny < GRID_ROWS - 1 && !isStairCell(nx, ny) && grid[ny][nx] === TILE.FLOOR) {
            grid[y + dy][x + dx] = TILE.FLOOR;
            grid[y][x] = TILE.FLOOR;
            break;
          }
        }
      }
    }

    /* 2. Murs destructibles et raccourcis : JAMAIS adjacents a un escalier (les 3 murs d'alcove restent blindes) */
    for (let y = 1; y < GRID_ROWS - 1; y += 1) {
      for (let x = 1; x < GRID_COLS - 1; x += 1) {
        if (grid[y][x] !== TILE.SOLID || isStairCell(x, y) || isAdjToStair(x, y)) {
          continue;
        }
        const horizontalPass = grid[y][x - 1] === TILE.FLOOR && grid[y][x + 1] === TILE.FLOOR;
        const verticalPass = grid[y - 1][x] === TILE.FLOOR && grid[y + 1][x] === TILE.FLOOR;

        if ((horizontalPass || verticalPass) && Math.random() < 0.24) {
          grid[y][x] = TILE.BREAKABLE;
          wallHp[`${floorIndex},${x},${y}`] = 2;
        } else if ((horizontalPass || verticalPass) && Math.random() < 0.055) {
          grid[y][x] = TILE.FLOOR;
        }
      }
    }

    /* 3. Place chaque escalier en alcove a ACCES UNIQUE : 1 seul cote ouvert, murs solides sur les 3 autres */
    const centerCol = (GRID_COLS - 1) / 2;
    const centerRow = (GRID_ROWS - 1) / 2;

    floorStairs.forEach((link) => {
      const sx = link.x;
      const sy = link.y;
      grid[sy][sx] = link.fromFloor === floorIndex ? TILE.STAIRS_UP : TILE.STAIRS_DOWN;

      /* Ferme strictement les 4 cotes avant d'en ouvrir un seul */
      cardinalStep.forEach(([dx, dy]) => {
        const wx = sx + dx;
        const wy = sy + dy;
        if (wx >= 0 && wy >= 0 && wx < GRID_COLS && wy < GRID_ROWS) {
          grid[wy][wx] = TILE.SOLID;
          delete wallHp[`${floorIndex},${wx},${wy}`];
        }
      });

      /* Choisit le meilleur unique cote ouvrant sur un couloir existant (preferant l'interieur de la carte) */
      const validSides = cardinalStep
        .map(([dx, dy]) => ({ dx, dy, tx: sx + dx * 2, ty: sy + dy * 2 }))
        .filter(({ tx, ty }) => (
          tx > 0 && ty > 0 && tx < GRID_COLS - 1 && ty < GRID_ROWS - 1 &&
          !isStairCell(tx, ty) &&
          grid[ty][tx] === TILE.FLOOR
        ));

      validSides.sort((a, b) => {
        const da = Math.hypot(a.tx - centerCol, a.ty - centerRow);
        const db = Math.hypot(b.tx - centerCol, b.ty - centerRow);
        return da - db + (Math.random() - 0.5) * 3.0;
      });

      const chosen = validSides[0] || { dx: -1, dy: 0 };
      grid[sy + chosen.dy][sx + chosen.dx] = TILE.FLOOR;

      stairOrientations[`${floorIndex},${sx},${sy}`] = {
        entryDx: chosen.dx,
        entryDy: chosen.dy,
        climbDx: -chosen.dx,
        climbDy: -chosen.dy
      };
    });

    if (floorIndex === TOP_FLOOR) {
      grid[GRID_ROWS - 2][GRID_COLS - 2] = TILE.EXIT;
      if (!isAdjToStair(GRID_COLS - 3, GRID_ROWS - 2)) {
        grid[GRID_ROWS - 2][GRID_COLS - 3] = TILE.FLOOR;
      }
      if (!isAdjToStair(GRID_COLS - 2, GRID_ROWS - 3)) {
        grid[GRID_ROWS - 3][GRID_COLS - 2] = TILE.FLOOR;
      }
    }

    return grid;
  }

  function generateTwoFloorMaze() {
    const wallHp = {};
    const stairOrientations = {};
    const floors = [];
    for (let f = 0; f < FLOOR_COUNT; f += 1) {
      floors.push(buildSingleFloorGrid(f, wallHp, stairOrientations));
    }

    const plates = [];
    for (let floorIdx = 0; floorIdx < FLOOR_COUNT; floorIdx += 1) {
      const grid = floors[floorIdx];
      const floorStairs = STAIR_LINKS.filter((l) => l.fromFloor === floorIdx || l.toFloor === floorIdx);
      const candidates = [];

      for (let y = 1; y < GRID_ROWS - 1; y += 1) {
        for (let x = 1; x < GRID_COLS - 1; x += 1) {
          if (grid[y][x] !== TILE.FLOOR) {
            continue;
          }
          if (floorIdx === 0 && ((x <= 2 && y <= 2) || (x <= 2 && y >= GRID_ROWS - 3))) {
            continue;
          }
          if (floorIdx === TOP_FLOOR && x >= GRID_COLS - 3 && y >= GRID_ROWS - 3) {
            continue;
          }
          const nearStairs = floorStairs.some((s) => Math.abs(s.x - x) + Math.abs(s.y - y) <= 1);
          if (nearStairs) {
            continue;
          }
          candidates.push({ x, y });
        }
      }

      const shuffled = candidates.sort(() => Math.random() - 0.5);
      let placed = 0;
      const hiddenChance = floorIdx >= 2 ? 0.38 : 0.26;
      for (const pos of shuffled) {
        if (placed >= 10) {
          break;
        }
        const tooClose = plates.some((p) => p.floor === floorIdx && Math.abs(p.x - pos.x) + Math.abs(p.y - pos.y) < 3);
        if (tooClose) {
          continue;
        }
        const typeDef = PLATE_TYPES[plates.length % PLATE_TYPES.length];
        grid[pos.y][pos.x] = TILE.PLATE;
        plates.push({
          id: plates.length,
          floor: floorIdx,
          x: pos.x,
          y: pos.y,
          type: typeDef.id,
          hidden: typeDef.id === '?' || Math.random() < hiddenChance,
          cooldown: 0,
          usedCount: 0
        });
        placed += 1;
      }
    }

    gameState.floors = floors;
    gameState.wallHp = wallHp;
    gameState.stairOrientations = stairOrientations;
    gameState.plates = plates;
    gameState.mapVersion += 1;
  }

  /* Calcule une orientation de depart dirigee vers le couloir libre le plus degage (jamais face a un mur) */
  function findBestSpawnAngle(floorIdx, startX, startY) {
    if (!gameState.floors || !gameState.floors[floorIdx]) {
      return 0;
    }
    const grid = gameState.floors[floorIdx];
    const dirs = [
      { dx: 1, dy: 0, ang: 0 },
      { dx: 0, dy: 1, ang: Math.PI / 2 },
      { dx: -1, dy: 0, ang: Math.PI },
      { dx: 0, dy: -1, ang: -Math.PI / 2 }
    ];

    const path = computeShortestPath(gameState.floors, floorIdx, startX, startY);
    const nextPath = path && path.length >= 2 && path[1].floor === floorIdx ? path[1] : null;

    let bestAngle = 0;
    let bestScore = -1;

    dirs.forEach(({ dx, dy, ang }) => {
      const nx = startX + dx;
      const ny = startY + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) return;
      const firstTile = grid[ny][nx];
      if (firstTile === TILE.SOLID || firstTile === TILE.BREAKABLE) return;

      /* Mesure la longueur du couloir libre dans cette direction */
      let clearDist = 0;
      let cx = nx;
      let cy = ny;
      while (cx > 0 && cy > 0 && cx < GRID_COLS - 1 && cy < GRID_ROWS - 1) {
        const t = grid[cy][cx];
        if (t === TILE.SOLID || t === TILE.BREAKABLE) break;
        clearDist += 1;
        cx += dx;
        cy += dy;
      }

      let score = clearDist * 2;
      if (nextPath && nextPath.x === nx && nextPath.y === ny) {
        score += 3;
      }
      if (score > bestScore) {
        bestScore = score;
        bestAngle = ang;
      }
    });

    return bestAngle;
  }

  function createPlayer(id, name, startX, startY, floor, color) {
    return {
      id,
      name,
      floor,
      x: startX + 0.5,
      y: startY + 0.5,
      angle: findBestSpawnAngle(floor, startX, startY),
      eyeZ: 0.5,
      radius: 0.26,
      color,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      downed: false,
      heatWarnTimer: 0,
      score: 0,
      platesTriggered: 0,
      shotsFired: 0,
      ammo: MAX_AMMO,
      maxAmmo: MAX_AMMO,
      ammoRechargeTimer: 0,
      shootCooldown: 0,
      stairCooldown: 0,
      awaitingStairExit: false,
      stairTransit: null,
      stairFade: 0,
      stairPitch: 0,
      stairAnimTimer: 0,
      stairAnimDir: 0,
      guidanceCacheKey: '',
      guidancePath: null,
      vx: 0,
      vy: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      dashFovKick: 0,
      streak: 1,
      streakTimer: 0,
      shake: 0,
      pitchKick: 0,
      camRoll: 0,
      damageRollKick: 0,
      walkSwayX: 0,
      recoilRot: 0,
      hitmarkerTimer: 0,
      hitmarkerKill: false,
      damageFlash: 0,
      shieldFlash: 0,
      comboFlash: 0,
      stepIndex: 0,
      recoil: 0,
      muzzleFlash: 0,
      swayX: 0,
      walkPhase: 0,
      shield: false,
      aiTargetAngle: 0,
      effects: {
        invertControls: 0,
        invertPoints: 0,
        doubleScore: 0,
        speedBoost: 0,
        sonar: 0,
        weapon: 'standard',
        weaponTimer: 0
      }
    };
  }

  function spawnBots() {
    const bots = [];
    for (let floorIdx = 0; floorIdx < FLOOR_COUNT; floorIdx += 1) {
      const grid = gameState.floors[floorIdx];
      const candidates = [];
      for (let y = 1; y < GRID_ROWS - 1; y += 1) {
        for (let x = 3; x < GRID_COLS - 1; x += 1) {
          if (grid[y][x] !== TILE.FLOOR) {
            continue;
          }
          if (floorIdx === 0 && x <= 3 && (y <= 3 || y >= GRID_ROWS - 4)) {
            continue;
          }
          candidates.push({ x, y });
        }
      }

      const shuffled = candidates.sort(() => Math.random() - 0.5);
      const chosen = [];
      for (const pos of shuffled) {
        if (chosen.length >= BOTS_PER_FLOOR) {
          break;
        }
        const farEnough = chosen.every((c) => Math.abs(c.x - pos.x) + Math.abs(c.y - pos.y) >= 3);
        if (farEnough) {
          chosen.push(pos);
        }
      }
      for (const pos of shuffled) {
        if (chosen.length >= BOTS_PER_FLOOR) {
          break;
        }
        if (!chosen.includes(pos)) {
          chosen.push(pos);
        }
      }

      chosen.forEach((pos, idx) => {
        const isSniper = (floorIdx === 1 && idx === 0) || (floorIdx >= 2 && idx < 2);
        const baseHp = isSniper
          ? (floorIdx === TOP_FLOOR ? 4 : 3)
          : (floorIdx >= 2 ? 3 : 2);
        bots.push({
          id: isSniper ? `SNIPER-N${floorIdx}-${idx + 1}` : `CH2019-N${floorIdx}-${idx + 1}`,
          floor: floorIdx,
          sniper: isSniper,
          x: pos.x + 0.5,
          y: pos.y + 0.5,
          vx: idx % 2 === 0 ? 1 : 0,
          vy: idx % 2 === 0 ? 0 : 1,
          angle: idx % 2 === 0 ? 0 : Math.PI / 2,
          walkPhase: Math.random() * Math.PI * 2,
          recoil: 0,
          muzzleFlash: 0,
          headScan: 0,
          hitTilt: 0,
          speed: isSniper ? 1.48 : 1.9 + floorIdx * 0.12,
          hp: baseHp,
          maxHp: baseHp,
          shootCooldown: 1.3 + idx * 0.42,
          lockTimer: 0,
          lockTargetId: null,
          hitFlash: 0,
          frozenTimer: 0,
          respawnTimer: 0,
          alert: false
        });
      });
    }
    gameState.bots = bots;
  }

  /* =====================================================================
   * PLAQUES DE PRESSION, ESCALIERS & SEQUENCES CACHEES
   * ===================================================================== */
  function spawnPopup(text, color = '#e5a00d') {
    gameState.floatingPopups.push({
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
      offsetY: 0
    });
    if (gameState.floatingPopups.length > 5) {
      gameState.floatingPopups.shift();
    }
  }

  function boostStreak(player, amount = 0.25) {
    player.streak = clamp(Number((player.streak + amount).toFixed(2)), 1, 3);
    player.streakTimer = 8.5;
  }

  function addScore(player, basePoints, popupLabel = null) {
    let delta = basePoints;
    if (player.effects.invertPoints > 0) {
      delta = -delta;
    }
    if (delta > 0) {
      delta = Math.round(delta * (player.streak || 1));
      if (player.effects.doubleScore > 0) {
        delta *= 2;
      }
    }
    player.score = Math.max(0, player.score + delta);

    if (popupLabel && player.id === 'p1') {
      const sign = delta >= 0 ? '+' : '';
      spawnPopup(`${sign}${delta} ${popupLabel}`, delta >= 0 ? '#22c55e' : '#ef4444');
    }
    return delta;
  }

  function showFloorFlash(text) {
    const flash = select('#floor-flash');
    flash.textContent = text;
    flash.hidden = false;
    gameState.flashTimer = 1.1;
  }

  /* Recherche du plus court chemin BFS multi-etages (NIV 0 -> Escaliers -> NIV 1 -> Portail H) */
  function computeShortestPath(floors, startFloor, startX, startY) {
    if (!floors || floors.length < 2) {
      return [];
    }
    const goalFloor = TOP_FLOOR;
    const goalX = GRID_COLS - 2;
    const goalY = GRID_ROWS - 2;

    const sx = clamp(startX, 0, GRID_COLS - 1);
    const sy = clamp(startY, 0, GRID_ROWS - 1);
    const keyOf = (f, x, y) => `${f},${x},${y}`;

    const startKey = keyOf(startFloor, sx, sy);
    const visited = new Set([startKey]);
    const parent = new Map();
    const queue = [{ floor: startFloor, x: sx, y: sy }];
    let head = 0;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    let found = null;
    while (head < queue.length) {
      const cur = queue[head];
      head += 1;

      if (cur.floor === goalFloor && cur.x === goalX && cur.y === goalY) {
        found = cur;
        break;
      }

      const grid = floors[cur.floor];
      const curTile = grid[cur.y][cur.x];

      for (let i = 0; i < dirs.length; i += 1) {
        const nx = cur.x + dirs[i][0];
        const ny = cur.y + dirs[i][1];
        if (nx < 0 || ny < 0 || nx >= GRID_COLS || ny >= GRID_ROWS) {
          continue;
        }
        const nTile = grid[ny][nx];
        if (nTile === TILE.SOLID || nTile === TILE.BREAKABLE) {
          continue;
        }
        const nk = keyOf(cur.floor, nx, ny);
        if (!visited.has(nk)) {
          visited.add(nk);
          parent.set(nk, cur);
          queue.push({ floor: cur.floor, x: nx, y: ny });
        }
      }

      if (curTile === TILE.STAIRS_UP && cur.floor < TOP_FLOOR) {
        const nextFloor = cur.floor + 1;
        const nk = keyOf(nextFloor, cur.x, cur.y);
        if (!visited.has(nk)) {
          visited.add(nk);
          parent.set(nk, cur);
          queue.push({ floor: nextFloor, x: cur.x, y: cur.y });
        }
      } else if (curTile === TILE.STAIRS_DOWN && cur.floor > 0) {
        const prevFloor = cur.floor - 1;
        const nk = keyOf(prevFloor, cur.x, cur.y);
        if (!visited.has(nk)) {
          visited.add(nk);
          parent.set(nk, cur);
          queue.push({ floor: prevFloor, x: cur.x, y: cur.y });
        }
      }
    }

    if (!found) {
      return [];
    }

    const path = [];
    let node = found;
    while (node) {
      path.push(node);
      node = parent.get(keyOf(node.floor, node.x, node.y)) || null;
    }
    path.reverse();
    return path;
  }

  function getGuidanceForCamera(cam, floors) {
    const tx = Math.floor(cam.x);
    const ty = Math.floor(cam.y);
    const cacheKey = `${cam.floor},${tx},${ty},${gameState.mapVersion}`;

    let fullPath = null;
    if (cam.guidanceCacheKey === cacheKey && Array.isArray(cam.guidancePath)) {
      fullPath = cam.guidancePath;
    } else {
      fullPath = computeShortestPath(floors, cam.floor, tx, ty);
      if ('guidanceCacheKey' in cam) {
        cam.guidanceCacheKey = cacheKey;
        cam.guidancePath = fullPath;
      }
    }

    if (!fullPath || fullPath.length === 0) {
      return null;
    }

    /* Troncon sur l'etage actuel jusqu'a l'escalier (NIV 0) ou le portail H (NIV 1) */
    const floorPath = [];
    for (let i = 0; i < fullPath.length; i += 1) {
      if (fullPath[i].floor !== cam.floor) {
        break;
      }
      floorPath.push(fullPath[i]);
    }

    const lastOnFloor = floorPath[floorPath.length - 1];
    const nextFloorNode = fullPath[floorPath.length] || null;
    const headingToStairs = Boolean(nextFloorNode && nextFloorNode.floor !== cam.floor);
    const nextFloorNum = nextFloorNode ? nextFloorNode.floor : TOP_FLOOR;

    /* Point de visee anticipe de 1 a 2 cases pour une fleche fluide dans les virages */
    let targetNode = floorPath[Math.min(1, floorPath.length - 1)];
    if (floorPath.length >= 3) {
      const n1 = floorPath[1];
      const n2 = floorPath[2];
      const d1 = Math.hypot(n1.x + 0.5 - cam.x, n1.y + 0.5 - cam.y);
      if (d1 < 0.72 || hasLineOfSight(cam.floor, cam.x, cam.y, n2.x + 0.5, n2.y + 0.5)) {
        targetNode = n2;
      }
    }

    const targetX = targetNode.x + 0.5;
    const targetY = targetNode.y + 0.5;
    let relAngle = Math.atan2(targetY - cam.y, targetX - cam.x) - cam.angle;
    while (relAngle < -Math.PI) relAngle += Math.PI * 2;
    while (relAngle > Math.PI) relAngle -= Math.PI * 2;

    const metersLocal = Math.max(1, Math.round((floorPath.length - 1) * 2.5));
    return {
      fullPath,
      floorPath,
      targetNode,
      lastOnFloor,
      relAngle,
      headingToStairs,
      label: headingToStairs ? `ESCALIER -> NIV ${nextFloorNum}` : 'PORTAIL H',
      color: headingToStairs ? '#e5a00d' : '#22c55e',
      meters: metersLocal
    };
  }

  function findBestLandingExit(targetFloor, stairX, stairY) {
    const dirs = [
      { dx: 1, dy: 0, ang: 0 },
      { dx: -1, dy: 0, ang: Math.PI },
      { dx: 0, dy: 1, ang: Math.PI / 2 },
      { dx: 0, dy: -1, ang: -Math.PI / 2 }
    ];
    const openExits = dirs.filter((d) => !isWallAt(targetFloor, stairX + d.dx, stairY + d.dy));
    if (openExits.length === 0) {
      return { dx: 0, dy: 0, ang: 0 };
    }

    const pathToGoal = computeShortestPath(gameState.floors, targetFloor, stairX, stairY);
    if (pathToGoal.length >= 2 && pathToGoal[1].floor === targetFloor) {
      const nextStep = pathToGoal[1];
      const match = openExits.find((e) => stairX + e.dx === nextStep.x && stairY + e.dy === nextStep.y);
      if (match) {
        return match;
      }
    }
    return openExits[0];
  }

  function climbStairs(player, goingUp) {
    if (player.stairTransit) {
      return;
    }
    const stairX = Math.floor(player.x);
    const stairY = Math.floor(player.y);
    const targetFloor = clamp(player.floor + (goingUp ? 1 : -1), 0, TOP_FLOOR);
    if (targetFloor === player.floor) {
      return;
    }

    const orient = gameState.stairOrientations[`${player.floor},${stairX},${stairY}`] || {
      entryDx: 1,
      entryDy: 0,
      climbDx: -1,
      climbDy: 0
    };
    const climbDx = orient.climbDx;
    const climbDy = orient.climbDy;

    const landingExit = findBestLandingExit(targetFloor, stairX, stairY);

    player.stairTransit = {
      fromFloor: player.floor,
      toFloor: targetFloor,
      goingUp,
      stairX,
      stairY,
      startX: clamp(player.x, stairX + 0.28, stairX + 0.72),
      startY: clamp(player.y, stairY + 0.28, stairY + 0.72),
      climbDx,
      climbDy,
      exitDx: landingExit.dx,
      exitDy: landingExit.dy,
      exitAng: landingExit.ang,
      switched: false,
      timer: 0,
      duration: 0.64
    };

    player.vx = 0;
    player.vy = 0;
    player.awaitingStairExit = true;
    player.stairCooldown = 0.85;
    audioFX.stairs(goingUp);
  }

  function updateStairTransit(player, dt) {
    const tr = player.stairTransit;
    if (!tr) {
      return false;
    }

    tr.timer += dt;
    const p = clamp(tr.timer / tr.duration, 0, 1);

    /* Voile de transition fluide centre sur la bascule d'etage (p = 0.5) pour zero saut de texture */
    const distFromMid = Math.abs(p - 0.5);
    player.stairFade = distFromMid < 0.24 ? Math.pow(1 - distFromMid / 0.24, 1.5) * 0.92 : 0;

    if (p < 0.5) {
      /* Phase 1 : montee / descente en gardant une marge securisee loin des 3 murs de l'alcove */
      const localT = p / 0.5;
      const easeT = localT * (2 - localT);
      const stepBob = Math.abs(Math.sin(localT * Math.PI * 3)) * 0.022;

      const targetX = tr.stairX + 0.5 + tr.climbDx * 0.14;
      const targetY = tr.stairY + 0.5 + tr.climbDy * 0.14;

      player.x = tr.startX + (targetX - tr.startX) * easeT;
      player.y = tr.startY + (targetY - tr.startY) * easeT;

      /* eyeZ reste STRICTEMENT dans [0.24, 0.78] : impossible d'inverser les murs ou percer le plafond */
      player.eyeZ = tr.goingUp
        ? clamp(0.5 + easeT * 0.26 + stepBob, 0.22, 0.8)
        : clamp(0.5 - easeT * 0.24 + stepBob, 0.22, 0.8);
      player.stairPitch = (tr.goingUp ? 22 : -22) * easeT;
      player.walkPhase += dt * 10;
    } else {
      /* Bascule propre sur le nouvel etage sous le pic du voile de transition */
      if (!tr.switched) {
        tr.switched = true;
        player.floor = tr.toFloor;
        player.guidanceCacheKey = '';

        /* Positionne directement cote sortie ouverte et oriente face au couloir degage */
        player.x = tr.stairX + 0.5 + tr.exitDx * 0.22;
        player.y = tr.stairY + 0.5 + tr.exitDy * 0.22;
        player.angle = tr.exitAng;
        ensureEntityUnstuck(player);

        player.shake = Math.max(player.shake, 0.12);
        if (player.id === 'p1') {
          gameState.planFloorOverride = null;
          const theme = FLOOR_THEMES[tr.toFloor];
          showFloorFlash(`${tr.goingUp ? 'MONTEE' : 'DESCENTE'} · ${theme.code} (${theme.name})`);
        }
        pushEventLog(`${player.name} : ESCALIER -> NIV ${tr.toFloor}`, 'accent');
      }

      /* Phase 2 : sortie fluide hors de l'alcove vers le couloir ouvert du nouvel etage */
      const localT = (p - 0.5) / 0.5;
      const easeT = 1 - Math.pow(1 - localT, 2);
      const stepBob = Math.abs(Math.sin(localT * Math.PI * 3)) * 0.018;

      const startOutX = tr.stairX + 0.5 + tr.exitDx * 0.22;
      const startOutY = tr.stairY + 0.5 + tr.exitDy * 0.22;
      const endOutX = tr.stairX + 0.5 + tr.exitDx * 0.76;
      const endOutY = tr.stairY + 0.5 + tr.exitDy * 0.76;

      player.x = startOutX + (endOutX - startOutX) * easeT;
      player.y = startOutY + (endOutY - startOutY) * easeT;
      player.eyeZ = tr.goingUp
        ? clamp(0.28 + easeT * 0.22 + stepBob, 0.22, 0.8)
        : clamp(0.72 - easeT * 0.22 + stepBob, 0.22, 0.8);
      player.stairPitch = (tr.goingUp ? 14 : -14) * (1 - easeT);
      player.walkPhase += dt * 9.5;
    }

    if (p >= 1) {
      player.stairTransit = null;
      player.stairFade = 0;
      player.stairPitch = 0;
      player.eyeZ = 0.5;
      ensureEntityUnstuck(player);
    }
    return true;
  }

  function teleportPlayerToFloor1(player) {
    const grid = gameState.floors[TOP_FLOOR];
    const candidates = [];
    for (let y = GRID_ROWS - 5; y < GRID_ROWS - 1; y += 1) {
      for (let x = GRID_COLS - 6; x < GRID_COLS - 2; x += 1) {
        if (grid[y] && grid[y][x] === TILE.FLOOR) {
          candidates.push({ x, y });
        }
      }
    }
    if (candidates.length > 0) {
      const dest = candidates[Math.floor(Math.random() * candidates.length)];
      player.floor = TOP_FLOOR;
      player.x = dest.x + 0.5;
      player.y = dest.y + 0.5;
      player.awaitingStairExit = false;
      player.stairTransit = null;
      player.guidanceCacheKey = '';
      audioFX.teleport();
      if (player.id === 'p1') {
        gameState.planFloorOverride = null;
        showFloorFlash('TELEPORTATION MIRAGE · NIV 3');
      }
    }
  }

  function teleportPlayerRandomPlate(player, originPlate) {
    const others = gameState.plates.filter((p) => p.id !== originPlate.id);
    if (others.length === 0) {
      return;
    }
    const target = others[Math.floor(Math.random() * others.length)];
    target.cooldown = 3.5;
    player.floor = target.floor;
    player.x = target.x + 0.5;
    player.y = target.y + 0.5;
    player.awaitingStairExit = false;
    player.stairTransit = null;
    player.guidanceCacheKey = '';
    audioFX.teleport();
    if (player.id === 'p1') {
      gameState.planFloorOverride = null;
      showFloorFlash(`TELEPORTATION · NIV ${target.floor}`);
    }
  }

  function triggerHiddenSequence(player) {
    const seq = gameState.plateSequence;
    const last3 = seq.slice(-3).join('-');
    const last2 = seq.slice(-2).join('-');

    if (last3 === 'SOL-HYD-RAD') {
      addScore(player, 350);
      gameState.timeLeft = Math.min(RUN_DURATION, gameState.timeLeft + 10);
      currentTelemetry.battery = clamp(currentTelemetry.battery + 25, 0, 100);
      currentTelemetry.groundTemp = Math.max(52, currentTelemetry.groundTemp - 8);
      player.hp = Math.min(player.maxHp, player.hp + 40);
      player.ammo = player.maxAmmo;
      player.shield = true;
      player.comboFlash = 0.55;
      player.shake = 0.4;
      boostStreak(player, 0.5);
      audioFX.combo();
      spawnPopup('COMBO OASIS +350', '#22c55e');
      pushEventLog('COMBO OASIS : +350 PTS · MUN MAX · BOUCLIER', 'good');
      gameState.plateSequence = [];
    } else if (last3 === '?-?-?') {
      addScore(player, 300);
      player.effects.weapon = 'pierce';
      player.effects.weaponTimer = 10;
      teleportPlayerToFloor1(player);
      player.comboFlash = 0.55;
      player.shake = 0.4;
      boostStreak(player, 0.5);
      audioFX.combo();
      spawnPopup('MIRAGE -> NIV 3', '#e5a00d');
      pushEventLog('COMBO MIRAGE : +300 PTS · PERCE-MUR · NIV 3', 'accent');
      gameState.plateSequence = [];
    } else if (last2 === 'SUR-SUR') {
      player.effects.doubleScore = 10;
      player.effects.weapon = 'triple';
      player.effects.weaponTimer = 10;
      player.effects.invertControls = 4;
      player.comboFlash = 0.55;
      boostStreak(player, 0.5);
      audioFX.combo();
      spawnPopup('OVERCLOCK x2', '#e5a00d');
      pushEventLog('COMBO OVERCLOCK : SCORE x2 · TIR TRIPLE', 'accent');
      gameState.plateSequence = [];
    } else if (last2 === 'RAD-SOL') {
      addScore(player, 150);
      player.effects.sonar = 10;
      gameState.bots.forEach((bot) => {
        bot.frozenTimer = 6;
      });
      player.comboFlash = 0.55;
      boostStreak(player, 0.5);
      audioFX.combo();
      spawnPopup('BOTS GELES 6s', '#22c55e');
      pushEventLog('COMBO VERROU CH2019 : BOTS GELES 6s', 'good');
      gameState.plateSequence = [];
    }
    updateSequenceUI();
  }

  function triggerPlateEffect(player, plate) {
    plate.cooldown = 5.0;
    plate.usedCount += 1;
    player.platesTriggered += 1;
    boostStreak(player, 0.15);
    player.comboFlash = Math.max(player.comboFlash, 0.22);

    gameState.plateSequence.push(plate.type);
    if (gameState.plateSequence.length > 3) {
      gameState.plateSequence.shift();
    }
    updateSequenceUI();

    const phaseMod = (gameState.phase + plate.usedCount) % 3;

    if (plate.type === 'SOL') {
      player.ammo = Math.min(player.maxAmmo, player.ammo + 30);
      if (phaseMod === 0) {
        const pts = addScore(player, 120);
        currentTelemetry.battery = clamp(currentTelemetry.battery + 20, 0, 100);
        audioFX.plate();
        pushEventLog(`${player.name} [SOL] ${pts >= 0 ? '+' : ''}${pts} PTS · +30 MUN`, 'good');
      } else if (phaseMod === 1) {
        player.effects.weapon = 'triple';
        player.effects.weaponTimer = 9;
        addScore(player, 80);
        audioFX.plate();
        pushEventLog(`${player.name} [SOL] TIR TRIPLE 9s`, 'accent');
      } else {
        player.effects.speedBoost = 7;
        addScore(player, 90);
        audioFX.plate();
        pushEventLog(`${player.name} [SOL] OVERDRIVE VITESSE 7s`, 'good');
      }
    } else if (plate.type === 'HYD') {
      player.ammo = Math.min(player.maxAmmo, player.ammo + 10);
      player.hp = Math.min(player.maxHp, player.hp + 22);
      currentTelemetry.groundTemp = Math.max(52, currentTelemetry.groundTemp - 6);
      if (player.id === 'p1') spawnPopup('+22 PV · -6°C', '#22c55e');
      if (phaseMod === 0) {
        gameState.timeLeft = Math.min(RUN_DURATION, gameState.timeLeft + 8);
        addScore(player, 100);
        audioFX.plate();
        pushEventLog(`${player.name} [HYD] +22 PV · +8s · -6°C SOL`, 'good');
      } else if (phaseMod === 1) {
        player.shield = true;
        addScore(player, 90);
        audioFX.plate();
        pushEventLog(`${player.name} [HYD] +22 PV · BOUCLIER THERMIQUE`, 'good');
      } else {
        currentTelemetry.humidity = clamp(currentTelemetry.humidity + 6, 6, 30);
        const pts = addScore(player, 140);
        audioFX.plate();
        pushEventLog(`${player.name} [HYD] +22 PV · ${pts >= 0 ? '+' : ''}${pts} PTS`, 'good');
      }
    } else if (plate.type === 'RAD') {
      player.ammo = Math.min(player.maxAmmo, player.ammo + 10);
      if (phaseMod === 0) {
        player.effects.sonar = 10;
        addScore(player, 110);
        audioFX.plate();
        pushEventLog(`${player.name} [RAD] SONAR 4 ETAGES 10s`, 'accent');
      } else if (phaseMod === 1) {
        teleportPlayerRandomPlate(player, plate);
        addScore(player, 130);
        pushEventLog(`${player.name} [RAD] TELEPORTATION INTER-ETAGES`, 'accent');
      } else {
        player.effects.weapon = 'ricochet';
        player.effects.weaponTimer = 10;
        addScore(player, 100);
        audioFX.plate();
        pushEventLog(`${player.name} [RAD] TIR RICOCHET 10s`, 'accent');
      }
    } else if (plate.type === 'SUR') {
      player.ammo = Math.min(player.maxAmmo, player.ammo + 10);
      if (phaseMod === 0) {
        player.effects.invertControls = 6;
        const pts = addScore(player, 180);
        audioFX.surpriseHorn();
        pushEventLog(`${player.name} [SUR] COMMANDES INVERSEES 6s (${pts} PTS)`, 'bad');
      } else if (phaseMod === 1) {
        player.effects.invertPoints = 7;
        audioFX.surpriseHorn();
        pushEventLog(`${player.name} [SUR] POINTS INVERSES 7s`, 'bad');
      } else {
        player.effects.weapon = 'pierce';
        player.effects.weaponTimer = 8;
        currentTelemetry.groundTemp = Math.min(70, currentTelemetry.groundTemp + 6);
        audioFX.plate();
        pushEventLog(`${player.name} [SUR] TIR PERCE-MUR 8s`, 'accent');
      }
    } else {
      const roll = Math.floor(Math.random() * 5);
      if (roll === 0) {
        const pts = addScore(player, 220);
        audioFX.combo();
        pushEventLog(`${player.name} [?] JACKPOT ${pts >= 0 ? '+' : ''}${pts} PTS`, 'good');
      } else if (roll === 1) {
        player.effects.invertControls = 5;
        audioFX.surpriseHorn();
        pushEventLog(`${player.name} [?] PIEGE : AXES INVERSES 5s`, 'bad');
      } else if (roll === 2) {
        teleportPlayerRandomPlate(player, plate);
        pushEventLog(`${player.name} [?] TELEPORTATION MIRAGE`, 'accent');
      } else if (roll === 3) {
        player.effects.weapon = 'pierce';
        player.effects.weaponTimer = 9;
        audioFX.plate();
        pushEventLog(`${player.name} [?] MODULE PERCE-MUR 9s`, 'accent');
      } else {
        player.effects.invertPoints = 6;
        audioFX.surpriseHorn();
        pushEventLog(`${player.name} [?] ANOMALIE : POINTS INVERSES 6s`, 'bad');
      }
    }

    triggerHiddenSequence(player);
  }

  function mutatePlatesPhase() {
    gameState.phase += 1;
    gameState.phaseTimer = PHASE_DURATION;
    gameState.plates.forEach((plate) => {
      if (Math.random() < 0.4) {
        const nextDef = PLATE_TYPES[Math.floor(Math.random() * PLATE_TYPES.length)];
        plate.type = nextDef.id;
        plate.hidden = nextDef.id === '?' || Math.random() < 0.3;
      }
    });
    pushEventLog(`PHASE ${gameState.phase} : MUTATION PLAQUES (4 ETAGES)`, 'accent');
    playTone(320, 0.08, 'triangle', 0.04);
  }

  /* =====================================================================
   * PORTAIL "H" -> ROUTE D'EXTRACTION & EVASION VEHICULE QrX16
   * ===================================================================== */
  function generateNamibStarfield(count = 165) {
    const palette = ['#ffffff', '#e6ebf1', '#fde68a', '#f5c76b', '#cbd5e1'];
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        azimuth: Math.random() * Math.PI * 2,
        elevation: 0.04 + Math.pow(Math.random(), 1.25) * 0.92,
        size: 0.8 + Math.random() * 1.9,
        alpha: 0.35 + Math.random() * 0.65,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 1.5 + Math.random() * 3.5,
        color: palette[i % palette.length],
        bright: i % 11 === 0
      });
    }
    return stars;
  }

  function enterRunwayStage(player) {
    const timeBonus = Math.round(gameState.timeLeft * 10);
    addScore(player, 300 + timeBonus);
    audioFX.portalExit();

    gameState.stage = 'runway';
    gameState.runway = {
      winner: player,
      playerX: 0.5,
      playerY: 0,
      playerAngle: 0,
      playerEyeZ: 0.56,
      walkPhase: 0,
      vehicleX: 11.5,
      vehicleY: 0,
      speed: 0,
      distanceDriven: 0,
      driveTimer: 0,
      nightProgress: 0.36,
      fovBoostDeg: 0,
      overdriveActive: false,
      fadeAlpha: 0,
      stars: generateNamibStarfield(165),
      shootingStars: [],
      roadDust: []
    };

    currentTelemetry.ch2019Alert = false;
    select('#app-root').classList.remove('is-escaping');
    select('#floor-tabs').hidden = true;
    select('#minimap-title').textContent = 'ROUTE 24°S';
    select('#runway-prompt').hidden = false;
    select('#runway-prompt-text').textContent = 'PORTAIL H FRANCHI · REJOIGNEZ LE ROVER QrX16 SUR LA ROUTE';
    select('#fade-curtain').style.opacity = '0';
    showFloorFlash("SORTIE LABYRINTHE · ROUTE D'EXTRACTION");
    pushEventLog(`${player.name} SORT PAR LE PORTAIL H (+${300 + timeBonus} PTS)`, 'good');
  }

  function boardExtractionVehicle() {
    if (gameState.stage !== 'runway') {
      return;
    }
    const rw = gameState.runway;
    gameState.stage = 'escape';
    rw.playerX = rw.vehicleX;
    rw.playerY = rw.vehicleY;
    rw.playerAngle = 0;
    rw.playerEyeZ = 0.94;
    rw.speed = 6.5;
    rw.distanceDriven = 0;
    rw.driveTimer = 0;
    rw.fovBoostDeg = 0;
    rw.overdriveActive = false;
    rw.fadeAlpha = 0;
    rw.roadDust = [];
    rw.shootingStars = [];

    select('#app-root').classList.add('is-escaping');
    select('#runway-prompt').hidden = true;
    showFloorFlash('ROVER QrX16 6x6 · PROPULSION ENGAGEE');
    pushEventLog('EVASION EN COURS · ROVER QrX16 EN ROUTE', 'good');
    audioFX.roverDrive();
  }

  function updateRunwayStage(dt) {
    const rw = gameState.runway;
    const pointerLocked = document.pointerLockElement === viewCanvas;

    if (gameState.stage === 'runway') {
      if (gameState.mode === 'spectator') {
        rw.playerAngle *= 0.88;
        rw.playerX += 4.2 * dt;
        rw.walkPhase += dt * 9;
      } else {
        let forward = 0;
        let strafe = 0;
        let turn = 0;

        if (keysPressed.has('z') || keysPressed.has('w') || keysPressed.has('arrowup')) forward += 1;
        if (keysPressed.has('s') || keysPressed.has('arrowdown')) forward -= 1;

        if (pointerLocked) {
          if (keysPressed.has('q') || keysPressed.has('a')) strafe -= 1;
          if (keysPressed.has('d')) strafe += 1;
        } else {
          if (keysPressed.has('q') || keysPressed.has('a') || keysPressed.has('arrowleft')) turn -= 1;
          if (keysPressed.has('d') || keysPressed.has('arrowright')) turn += 1;
        }

        rw.playerAngle += turn * 2.4 * dt;
        const spd = 4.6;
        const nx = rw.playerX + (Math.cos(rw.playerAngle) * forward - Math.sin(rw.playerAngle) * strafe) * spd * dt;
        const ny = rw.playerY + (Math.sin(rw.playerAngle) * forward + Math.cos(rw.playerAngle) * strafe) * spd * dt;

        rw.playerX = clamp(nx, -0.4, 24);
        rw.playerY = clamp(ny, -4.6, 4.6);

        if (forward !== 0 || strafe !== 0) {
          rw.walkPhase += dt * 9;
        }
      }

      const distToVehicle = Math.hypot(rw.vehicleX - rw.playerX, rw.vehicleY - rw.playerY);
      if (distToVehicle < 4.2) {
        select('#runway-prompt-text').textContent = 'ROVER QrX16 A PORTEE · APPUYEZ SUR [E] OU AVANCEZ POUR PARTIR';
      }
      if (distToVehicle < 2.4 || (distToVehicle < 4.4 && (keysPressed.has('e') || keysPressed.has(' ')))) {
        boardExtractionVehicle();
      }
    } else if (gameState.stage === 'escape') {
      /* Le rover reste plaque sur la route, passe en Overdrive sous la nuit etoilee, puis fondu au noir */
      rw.driveTimer += dt;

      const accel = rw.driveTimer < 1.35 ? 16.0 : 28.5;
      rw.speed = Math.min(72, rw.speed + dt * accel);

      if (rw.driveTimer >= 1.35 && !rw.overdriveActive) {
        rw.overdriveActive = true;
        showFloorFlash('OVERDRIVE 6x6 · HYPER-VITESSE');
      }

      const stepX = rw.speed * dt;
      rw.playerX += stepX;
      rw.distanceDriven += stepX * 2.2;
      rw.playerY *= Math.max(0, 1 - dt * 4.5);
      rw.playerAngle *= Math.max(0, 1 - dt * 5.5);

      /* Transition progressive du crepuscule vers la nuit etoilee du Namib */
      rw.nightProgress = clamp(0.36 + (rw.driveTimer / 2.6) * 0.64, 0.36, 1.0);

      /* Elargissement dynamique de la FOV pour amplifier la sensation de vitesse */
      const speedNorm = clamp((rw.speed - 8) / 64, 0, 1);
      rw.fovBoostDeg = speedNorm * 19;

      /* Vibration realiste de suspension 6x6 sur l'asphalte */
      rw.playerEyeZ = 0.94 + Math.sin(rw.driveTimer * (24 + speedNorm * 22)) * (0.008 + speedNorm * 0.014);

      /* Etoiles filantes occasionnelles dans le ciel nocturne */
      if (rw.nightProgress > 0.55 && Math.random() < dt * 1.45) {
        rw.shootingStars.push({
          x: 0.15 + Math.random() * 0.7,
          y: 0.06 + Math.random() * 0.28,
          vx: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.3),
          vy: 0.12 + Math.random() * 0.14,
          life: 0.55
        });
      }
      for (let i = rw.shootingStars.length - 1; i >= 0; i -= 1) {
        const ss = rw.shootingStars[i];
        ss.life -= dt;
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        if (ss.life <= 0) {
          rw.shootingStars.splice(i, 1);
        }
      }

      /* Poussieres et etincelles de sable soulevees sur les bas-cotes */
      const dustRate = rw.overdriveActive ? 0.95 : 0.65;
      if (Math.random() < dustRate) {
        const side = Math.random() < 0.5 ? -1 : 1;
        rw.roadDust.push({
          x: rw.playerX + 10 + Math.random() * 24,
          y: side * (2.6 + Math.random() * 2.6),
          z: 0.06 + Math.random() * 0.34,
          life: 0.85,
          glow: rw.overdriveActive && Math.random() < 0.45
        });
      }
      for (let i = rw.roadDust.length - 1; i >= 0; i -= 1) {
        rw.roadDust[i].life -= dt;
        rw.roadDust[i].z += dt * 0.22;
        if (rw.roadDust[i].life <= 0 || rw.roadDust[i].x < rw.playerX - 2) {
          rw.roadDust.splice(i, 1);
        }
      }

      /* Fondu cinematique progressif vers ecran noir */
      if (rw.driveTimer > 3.75) {
        const fadeProgress = clamp((rw.driveTimer - 3.75) / 1.6, 0, 1);
        rw.fadeAlpha = fadeProgress * fadeProgress;
        select('#fade-curtain').style.opacity = rw.fadeAlpha.toFixed(3);
      }

      if (rw.driveTimer >= 5.45) {
        select('#fade-curtain').style.opacity = '1';
        audioFX.win();
        finishRun(true, rw.winner);
      }
    }
  }

  /* =====================================================================
   * PHYSIQUE, COLLISIONS & TIRS LASER 3D (LABYRINTHE)
   * ===================================================================== */
  function isWallAt(floorIdx, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) {
      return true;
    }
    const tile = gameState.floors[floorIdx][ty][tx];
    return tile === TILE.SOLID || tile === TILE.BREAKABLE;
  }

  /* Repousse proprement une entite hors des bords de mur si elle chevauche une paroi apres changement d'etage */
  function ensureEntityUnstuck(entity) {
    const r = entity.radius || 0.24;
    const f = entity.floor;
    const tx = Math.floor(entity.x);
    const ty = Math.floor(entity.y);

    if (isWallAt(f, tx, ty)) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let i = 0; i < dirs.length; i += 1) {
        const nx = tx + dirs[i][0];
        const ny = ty + dirs[i][1];
        if (!isWallAt(f, nx, ny)) {
          entity.x = nx + 0.5;
          entity.y = ny + 0.5;
          return;
        }
      }
      return;
    }

    const margin = r + 0.02;
    if (isWallAt(f, tx - 1, ty) && entity.x - tx < margin) {
      entity.x = tx + margin;
    }
    if (isWallAt(f, tx + 1, ty) && (tx + 1) - entity.x < margin) {
      entity.x = tx + 1 - margin;
    }
    if (isWallAt(f, tx, ty - 1) && entity.y - ty < margin) {
      entity.y = ty + margin;
    }
    if (isWallAt(f, tx, ty + 1) && (ty + 1) - entity.y < margin) {
      entity.y = ty + 1 - margin;
    }
  }

  function moveEntity(entity, dx, dy) {
    const r = entity.radius || 0.24;
    const f = entity.floor;
    ensureEntityUnstuck(entity);

    const nx = entity.x + dx;
    if (
      !isWallAt(f, Math.floor(nx - r), Math.floor(entity.y - r)) &&
      !isWallAt(f, Math.floor(nx + r), Math.floor(entity.y - r)) &&
      !isWallAt(f, Math.floor(nx - r), Math.floor(entity.y + r)) &&
      !isWallAt(f, Math.floor(nx + r), Math.floor(entity.y + r))
    ) {
      entity.x = nx;
    }

    const ny = entity.y + dy;
    if (
      !isWallAt(f, Math.floor(entity.x - r), Math.floor(ny - r)) &&
      !isWallAt(f, Math.floor(entity.x + r), Math.floor(ny - r)) &&
      !isWallAt(f, Math.floor(entity.x - r), Math.floor(ny + r)) &&
      !isWallAt(f, Math.floor(entity.x + r), Math.floor(ny + r))
    ) {
      entity.y = ny;
    }
  }

  /* Empeche strictement tout chevauchement ou traversee entre le joueur et les bots ennemis */
  function resolvePlayerBotCollisions(player) {
    if (player.stairTransit) {
      return;
    }
    for (let i = 0; i < gameState.bots.length; i += 1) {
      const bot = gameState.bots[i];
      if (bot.respawnTimer > 0 || bot.floor !== player.floor) {
        continue;
      }
      const dx = player.x - bot.x;
      const dy = player.y - bot.y;
      const dist = Math.hypot(dx, dy);
      if (dist < BOT_HARD_MIN_DIST) {
        const nx = dist > 0.001 ? dx / dist : Math.cos(player.angle + Math.PI);
        const ny = dist > 0.001 ? dy / dist : Math.sin(player.angle + Math.PI);
        const overlap = BOT_HARD_MIN_DIST - dist;

        /* Repousse prioritairement le bot vers l'arriere, puis le joueur pour garantir la separation */
        moveEntity(bot, -nx * overlap * 0.72, -ny * overlap * 0.72);
        const postDist = Math.hypot(player.x - bot.x, player.y - bot.y);
        if (postDist < BOT_HARD_MIN_DIST) {
          const rem = BOT_HARD_MIN_DIST - postDist;
          moveEntity(player, nx * rem, ny * rem);
        }
      }
    }
  }

  function hasLineOfSight(floorIdx, x1, y1, x2, y2) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(dist * 5);
    for (let i = 1; i < steps; i += 1) {
      const px = x1 + ((x2 - x1) * i) / steps;
      const py = y1 + ((y2 - y1) * i) / steps;
      if (isWallAt(floorIdx, Math.floor(px), Math.floor(py))) {
        return false;
      }
    }
    return true;
  }

  function spawn3DSparks(floor, x, y, color, count = 6) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.4;
      gameState.sparks.push({
        floor,
        x,
        y,
        z: 0.45 + (Math.random() - 0.5) * 0.25,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: (Math.random() - 0.3) * 1.4,
        life: 0.32 + Math.random() * 0.22,
        color
      });
    }
  }


  function spawnWallDebris(floor, cx, cy, isShatter, palette = null) {
    const count = isShatter ? 22 : 8;
    const cols = palette || ['#543d22', '#3d2b17', '#6b491c', '#2a241d', '#e5a00d'];

    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (isShatter ? 1.8 : 1.0) + Math.random() * (isShatter ? 3.4 : 1.8);
      const isRebar = isShatter && i % 6 === 0;
      gameState.wallDebris.push({
        floor,
        x: cx + (Math.random() - 0.5) * 0.65,
        y: cy + (Math.random() - 0.5) * 0.65,
        z: 0.14 + Math.random() * 0.78,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: (isShatter ? 1.4 : 0.7) + Math.random() * 2.3,
        sizeW: isRebar ? 0.16 : 0.065 + Math.random() * 0.085,
        sizeH: isRebar ? 0.032 : 0.055 + Math.random() * 0.08,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        color: isRebar ? '#47515c' : cols[i % cols.length],
        edgeColor: i % 4 === 0 ? '#e5a00d' : '#111315',
        life: (isShatter ? 1.15 : 0.65) + Math.random() * 0.5,
        maxLife: isShatter ? 1.65 : 1.05
      });
    }

    if (gameState.wallDebris.length > 90) {
      gameState.wallDebris.splice(0, gameState.wallDebris.length - 90);
    }

    if (isShatter) {
      const puffs = [];
      for (let p = 0; p < 7; p += 1) {
        const a = (Math.PI * 2 * p) / 7 + Math.random() * 0.4;
        puffs.push({
          ox: Math.cos(a) * (0.1 + Math.random() * 0.28),
          oy: Math.sin(a) * (0.1 + Math.random() * 0.28),
          z: 0.15 + Math.random() * 0.65,
          vx: Math.cos(a) * 0.85,
          vy: Math.sin(a) * 0.85,
          vz: 0.35 + Math.random() * 0.45,
          radius: 0.18 + Math.random() * 0.18
        });
      }
      gameState.wallBlasts.push({
        floor,
        x: cx,
        y: cy,
        life: 0.92,
        maxLife: 0.92,
        puffs
      });
    }
  }

  function triggerPlayerDash(player) {
    if (!gameState.running || gameState.stage !== 'maze' || player.downed || player.dashCooldown > 0 || player.dashTimer > 0) {
      return;
    }
    let dirX = Math.cos(player.angle);
    let dirY = Math.sin(player.angle);

    if (Math.hypot(player.vx, player.vy) > 0.6) {
      const len = Math.hypot(player.vx, player.vy);
      dirX = player.vx / len;
      dirY = player.vy / len;
    }

    player.dashDirX = dirX;
    player.dashDirY = dirY;
    player.dashTimer = DASH_DURATION;
    player.dashCooldown = DASH_COOLDOWN;
    player.shake = Math.max(player.shake, 0.18);
    audioFX.dash();
    if (player.id === 'p1') {
      spawnPopup('DASH', '#e5a00d');
    }
  }

  function firePlayerLaser(player) {
    if (!gameState.running || gameState.stage !== 'maze' || player.downed || player.shootCooldown > 0) {
      return;
    }
    if (player.ammo < 1) {
      pushEventLog('MUNITIONS EN RECHARGE SOLAIRE · PLAQUE SOL +30 MUN', 'bad');
      return;
    }

    player.shootCooldown = 0.22;
    player.recoil = 1.0;
    player.recoilRot = 1.0;
    player.muzzleFlash = 0.11;
    player.shake = Math.max(player.shake, 0.26);
    player.pitchKick = clamp(player.pitchKick - 11.5, -24, 18);
    player.shotsFired += 1;
    player.ammo = Math.max(0, player.ammo - 1);
    currentTelemetry.battery = clamp(currentTelemetry.battery - 0.8, 0, 100);

    const weapon = player.effects.weapon;
    const spread = weapon === 'triple' ? [-0.14, 0, 0.14] : [0];

    spread.forEach((offset) => {
      const ang = player.angle + offset;
      gameState.lasers.push({
        owner: player.id,
        fromBot: false,
        floor: player.floor,
        x: player.x + Math.cos(ang) * 0.35,
        y: player.y + Math.sin(ang) * 0.35,
        vx: Math.cos(ang) * 11.5,
        vy: Math.sin(ang) * 11.5,
        bounces: weapon === 'ricochet' ? 2 : 0,
        pierce: weapon === 'pierce',
        color: weapon === 'pierce' ? '#22c55e' : '#e5a00d',
        life: 1.4
      });
    });

    audioFX.laser(weapon);
  }

  function updatePlayerEffects(player, dt) {
    player.shootCooldown = Math.max(0, player.shootCooldown - dt);
    player.stairCooldown = Math.max(0, player.stairCooldown - dt);
    player.recoil = Math.max(0, player.recoil - dt * 4.6);
    player.recoilRot = Math.max(0, player.recoilRot - dt * 5.6);
    player.muzzleFlash = Math.max(0, player.muzzleFlash - dt);
    player.swayX *= Math.max(0, 1 - dt * 8.5);

    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.shake = Math.max(0, player.shake - dt * 2.5);
    player.pitchKick *= Math.max(0, 1 - dt * 11.5);
    player.damageRollKick *= Math.max(0, 1 - dt * 8.5);
    if (!player.stairTransit) {
      player.stairFade = Math.max(0, (player.stairFade || 0) - dt * 4.5);
      player.stairPitch = (player.stairPitch || 0) * Math.max(0, 1 - dt * 10);
    }
    player.hitmarkerTimer = Math.max(0, player.hitmarkerTimer - dt);
    player.damageFlash = Math.max(0, player.damageFlash - dt * 2.2);
    player.shieldFlash = Math.max(0, player.shieldFlash - dt * 2.4);
    player.comboFlash = Math.max(0, player.comboFlash - dt * 2.0);

    const targetFovKick = player.dashTimer > 0 ? 11.5 : (player.effects.speedBoost > 0 ? 5.5 : 0);
    player.dashFovKick += (targetFovKick - player.dashFovKick) * Math.min(1, dt * 14);

    if (player.streakTimer > 0) {
      player.streakTimer = Math.max(0, player.streakTimer - dt);
      if (player.streakTimer === 0) {
        player.streak = 1;
      }
    }

    /* Recharge solaire automatique du condensateur laser (accelere sur les etages superieurs) */
    if (player.ammo < player.maxAmmo) {
      const interval = player.floor === TOP_FLOOR ? AMMO_RECHARGE_TOP : AMMO_RECHARGE_BASE;
      player.ammoRechargeTimer += dt;
      if (player.ammoRechargeTimer >= interval) {
        player.ammoRechargeTimer -= interval;
        player.ammo = Math.min(player.maxAmmo, player.ammo + 1);
      }
    } else {
      player.ammoRechargeTimer = 0;
    }

    if (player.id === 'p1') {
      const chargeRate = player.floor === TOP_FLOOR ? 1.15 : 0.35;
      currentTelemetry.battery = clamp(currentTelemetry.battery + chargeRate * dt, 0, 100);
    }

    if (player.stairAnimTimer > 0) {
      player.stairAnimTimer = Math.max(0, player.stairAnimTimer - dt);
      const t = 1 - player.stairAnimTimer / 0.45;
      const stepBob = Math.sin(t * Math.PI * 3) * 0.04;
      player.eyeZ = 0.5 + (1 - t) * (-0.28 * player.stairAnimDir) + stepBob;
    } else {
      /* Mouvements de camera fluides en marchant (head-bob vertical + balancier horizontal + leger roulis) */
      const speedMag = Math.hypot(player.vx, player.vy);
      const speedRatio = clamp(speedMag / 3.8, 0, 1);
      const bobAmp = speedRatio * 0.032;
      player.eyeZ = 0.5 + Math.sin(player.walkPhase * 2) * bobAmp;
      player.walkSwayX = Math.cos(player.walkPhase) * speedRatio * 5.5;

      /* Roulis subtil en deplacement lateral (strafe) + pas de marche */
      const rightX = -Math.sin(player.angle);
      const rightY = Math.cos(player.angle);
      const lateralSpeed = player.vx * rightX + player.vy * rightY;
      const walkRoll = Math.cos(player.walkPhase) * speedRatio * 0.0055;
      const strafeRoll = clamp(-lateralSpeed * 0.0048, -0.018, 0.018);
      const targetRoll = strafeRoll + walkRoll + player.damageRollKick;
      player.camRoll += (targetRoll - player.camRoll) * Math.min(1, dt * 11);
    }

    const fx = player.effects;
    fx.invertControls = Math.max(0, fx.invertControls - dt);
    fx.invertPoints = Math.max(0, fx.invertPoints - dt);
    fx.doubleScore = Math.max(0, fx.doubleScore - dt);
    fx.speedBoost = Math.max(0, fx.speedBoost - dt);
    fx.sonar = Math.max(0, fx.sonar - dt);

    if (fx.weaponTimer > 0) {
      fx.weaponTimer = Math.max(0, fx.weaponTimer - dt);
      if (fx.weaponTimer === 0) {
        fx.weapon = 'standard';
      }
    }
  }

  function updateAutonomousSpectator(player, dt) {
    const guidance = getGuidanceForCamera(player, gameState.floors);
    if (guidance && guidance.targetNode) {
      player.aiTargetAngle = Math.atan2(guidance.targetNode.y + 0.5 - player.y, guidance.targetNode.x + 0.5 - player.x);
    }

    const diff = Math.atan2(Math.sin(player.aiTargetAngle - player.angle), Math.cos(player.aiTargetAngle - player.angle));
    player.angle += diff * Math.min(1, dt * 7);

    const speed = 3.0;
    moveEntity(player, Math.cos(player.angle) * speed * dt, Math.sin(player.angle) * speed * dt);
    player.walkPhase += dt * 7;

    if (Math.random() < 0.025) {
      firePlayerLaser(player);
    }
  }

  function applyPlayerDamage(player, amount, sourceType) {
    if (!gameState.running || gameState.stage !== 'maze' || player.downed) {
      return;
    }
    player.hp = Math.max(0, player.hp - amount);
    if (player.hp <= 0) {
      player.hp = 0;
      player.downed = true;
      player.vx = 0;
      player.vy = 0;
      player.damageFlash = 1.0;

      const allDowned = gameState.players.every((p) => p.downed);
      if (allDowned) {
        finishRun(false, player, sourceType);
      } else {
        pushEventLog(`${player.name} HORS SERVICE ! CO-EQUIPIER EN COURS`, 'bad');
      }
    }
  }

  function updatePlayers(dt) {
    const heatFactor = currentTelemetry.groundTemp >= 68 ? 0.86 : 1.0;
    const pointerLocked = document.pointerLockElement === viewCanvas;

    for (let idx = 0; idx < gameState.players.length; idx += 1) {
      const player = gameState.players[idx];
      updatePlayerEffects(player, dt);

      if (player.downed) {
        continue;
      }

      /* Montee / descente physique en cours sur un escalier 3D */
      if (updateStairTransit(player, dt)) {
        continue;
      }

      /* Montee thermique progressive selon l'altitude (conditions extremes du Namib) */
      if (player.id === 'p1') {
        const heatRise = player.floor === 0 ? 0.04 : player.floor === 1 ? 0.12 : player.floor === 2 ? 0.24 : 0.34;
        currentTelemetry.groundTemp = clamp(currentTelemetry.groundTemp + dt * heatRise, 52, 70);
        currentTelemetry.airTemp = clamp(42 + ((currentTelemetry.groundTemp - 58) / 12) * 5, 39, 47);
      }

      /* Coup de chaleur critique a +70°C : draine la combinaison jusqu'au refroidissement (plaque HYD) */
      if (currentTelemetry.groundTemp >= 69.5) {
        player.heatWarnTimer = Math.max(0, (player.heatWarnTimer || 0) - dt);
        if (player.heatWarnTimer === 0) {
          player.heatWarnTimer = 2.6;
          if (player.id === 'p1') spawnPopup('COUP DE CHALEUR +70°C', '#ef4444');
          pushEventLog('ALERTE +70°C : COUP DE CHALEUR ! TROUVEZ UNE PLAQUE HYD', 'bad');
        }
        applyPlayerDamage(player, 4.5 * dt, 'heat');
        if (!gameState.running || player.downed) {
          return;
        }
      }

      if (gameState.mode === 'spectator') {
        updateAutonomousSpectator(player, dt);
      } else {
        let forward = 0;
        let strafe = 0;
        let turn = 0;

        if (idx === 0) {
          if (keysPressed.has('z') || keysPressed.has('w') || (gameState.mode === 'solo' && keysPressed.has('arrowup'))) {
            forward += 1;
          }
          if (keysPressed.has('s') || (gameState.mode === 'solo' && keysPressed.has('arrowdown'))) {
            forward -= 1;
          }

          if (gameState.mode === 'solo' && pointerLocked) {
            if (keysPressed.has('q') || keysPressed.has('a')) strafe -= 1;
            if (keysPressed.has('d')) strafe += 1;
          } else {
            if (keysPressed.has('q') || keysPressed.has('a') || (gameState.mode === 'solo' && keysPressed.has('arrowleft'))) {
              turn -= 1;
            }
            if (keysPressed.has('d') || (gameState.mode === 'solo' && keysPressed.has('arrowright'))) {
              turn += 1;
            }
          }
        } else {
          if (keysPressed.has('arrowup')) forward += 1;
          if (keysPressed.has('arrowdown')) forward -= 1;
          if (keysPressed.has('arrowleft')) turn -= 1;
          if (keysPressed.has('arrowright')) turn += 1;
        }

        if (player.effects.invertControls > 0) {
          forward = -forward;
          strafe = -strafe;
          turn = -turn;
        }

        if (turn !== 0) {
          player.angle += turn * 2.55 * dt;
          player.swayX = clamp(player.swayX - turn * 28 * dt, -16, 16);
        }

        const baseSpeed = (player.effects.speedBoost > 0 ? 4.65 : 3.45) * heatFactor;
        const inputLen = Math.hypot(forward, strafe);
        let targetVx = 0;
        let targetVy = 0;

        if (player.dashTimer > 0) {
          targetVx = player.dashDirX * 10.6;
          targetVy = player.dashDirY * 10.6;
          player.vx = targetVx;
          player.vy = targetVy;
        } else if (inputLen > 0) {
          const nf = forward / inputLen;
          const ns = strafe / inputLen;
          targetVx = (Math.cos(player.angle) * nf - Math.sin(player.angle) * ns) * baseSpeed;
          targetVy = (Math.sin(player.angle) * nf + Math.cos(player.angle) * ns) * baseSpeed;
          const accelLerp = Math.min(1, dt * 15);
          player.vx += (targetVx - player.vx) * accelLerp;
          player.vy += (targetVy - player.vy) * accelLerp;
        } else {
          const damp = Math.max(0, 1 - dt * 13);
          player.vx *= damp;
          player.vy *= damp;
        }

        const speedMag = Math.hypot(player.vx, player.vy);
        if (speedMag > 0.04) {
          moveEntity(player, player.vx * dt, player.vy * dt);
          player.walkPhase += dt * (2.6 * speedMag);
          const nextStepIdx = Math.floor(player.walkPhase / Math.PI);
          if (nextStepIdx !== player.stepIndex && player.id === 'p1' && player.dashTimer <= 0) {
            player.stepIndex = nextStepIdx;
            audioFX.footstep();
          }
        }
        resolvePlayerBotCollisions(player);
      }

      const tx = Math.floor(player.x);
      const ty = Math.floor(player.y);
      const tile = gameState.floors[player.floor][ty] && gameState.floors[player.floor][ty][tx];

      if (tile !== TILE.STAIRS_UP && tile !== TILE.STAIRS_DOWN) {
        player.awaitingStairExit = false;
      }

      if (tile === TILE.PLATE) {
        const plate = gameState.plates.find((p) => p.floor === player.floor && p.x === tx && p.y === ty);
        if (plate && plate.cooldown <= 0) {
          triggerPlateEffect(player, plate);
        }
      } else if (tile === TILE.STAIRS_UP && !player.awaitingStairExit && player.stairCooldown <= 0) {
        climbStairs(player, true);
      } else if (tile === TILE.STAIRS_DOWN && !player.awaitingStairExit && player.stairCooldown <= 0) {
        climbStairs(player, false);
      } else if (tile === TILE.EXIT && player.floor === TOP_FLOOR) {
        enterRunwayStage(player);
        return;
      }
    }
  }

  function updateBots(dt) {
    let anyAlert = false;
    const nowSec = performance.now() * 0.001;

    gameState.bots.forEach((bot, botIdx) => {
      bot.hitFlash = Math.max(0, (bot.hitFlash || 0) - dt * 5);
      bot.recoil = Math.max(0, (bot.recoil || 0) - dt * 5.5);
      bot.muzzleFlash = Math.max(0, (bot.muzzleFlash || 0) - dt);
      bot.hitTilt = Math.max(0, (bot.hitTilt || 0) - dt * 4.5);

      if (bot.respawnTimer > 0) {
        bot.respawnTimer = Math.max(0, bot.respawnTimer - dt);
        if (bot.respawnTimer === 0) {
          bot.hp = bot.maxHp || 2;
          bot.lockTimer = 0;
        }
        return;
      }

      if (bot.frozenTimer > 0) {
        bot.frozenTimer = Math.max(0, bot.frozenTimer - dt);
        bot.alert = false;
        bot.lockTimer = 0;
        return;
      }

      bot.shootCooldown = Math.max(0, bot.shootCooldown - dt);

      /* Recherche du joueur le plus proche sur le meme etage */
      let targetPlayer = null;
      let bestVisibleDist = bot.sniper ? 8.5 : 7.2;
      let nearestPlayer = null;
      let nearestDist = Infinity;

      gameState.players.forEach((p) => {
        if (p.floor !== bot.floor || p.stairTransit || p.downed) return;
        const d = Math.hypot(p.x - bot.x, p.y - bot.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestPlayer = p;
        }
        if (d < bestVisibleDist && hasLineOfSight(bot.floor, bot.x, bot.y, p.x, p.y)) {
          bestVisibleDist = d;
          targetPlayer = p;
        }
      });

      const prevX = bot.x;
      const prevY = bot.y;

      /* Gestion des deplacements avec distance de securite stricte (jamais colles au joueur) */
      if (nearestPlayer && nearestDist < BOT_RETREAT_DIST) {
        /* Recul actif pour garder un espacement propre et ne jamais traverser le joueur */
        const awayX = bot.x - nearestPlayer.x;
        const awayY = bot.y - nearestPlayer.y;
        const len = Math.max(0.001, Math.hypot(awayX, awayY));
        const retreatSpd = bot.speed * 1.15;
        moveEntity(bot, (awayX / len) * retreatSpd * dt, (awayY / len) * retreatSpd * dt);
        bot.vx = awayX / len;
        bot.vy = awayY / len;
      } else if (targetPlayer) {
        if (!bot.sniper && bestVisibleDist > BOT_HOLD_DIST) {
          /* Approche controlee sans jamais franchir le seuil de securite */
          const toX = targetPlayer.x - bot.x;
          const toY = targetPlayer.y - bot.y;
          const len = Math.max(0.001, Math.hypot(toX, toY));
          moveEntity(bot, (toX / len) * bot.speed * dt, (toY / len) * bot.speed * dt);
          bot.vx = toX / len;
          bot.vy = toY / len;
        } else {
          /* Strafe tactique leger a distance de combat */
          const toX = targetPlayer.x - bot.x;
          const toY = targetPlayer.y - bot.y;
          const len = Math.max(0.001, Math.hypot(toX, toY));
          const strafeSign = Math.sin(nowSec * 1.4 + botIdx * 2.1) >= 0 ? 1 : -1;
          const sx = (-toY / len) * strafeSign;
          const sy = (toX / len) * strafeSign;
          moveEntity(bot, sx * bot.speed * 0.42 * dt, sy * bot.speed * 0.42 * dt);
        }
      } else {
        /* Patrouille normale */
        const candX = bot.x + bot.vx * bot.speed * dt;
        const candY = bot.y + bot.vy * bot.speed * dt;
        const tooCloseNext = nearestPlayer && Math.hypot(candX - nearestPlayer.x, candY - nearestPlayer.y) < BOT_HARD_MIN_DIST + 0.25;
        if (tooCloseNext) {
          bot.vx = -bot.vx;
          bot.vy = -bot.vy;
        } else {
          moveEntity(bot, bot.vx * bot.speed * dt, bot.vy * bot.speed * dt);
        }

        const stuck = Math.hypot(bot.x - prevX, bot.y - prevY) < 0.008;
        if (stuck || Math.random() < 0.015) {
          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ];
          const tx = Math.floor(bot.x);
          const ty = Math.floor(bot.y);
          const open = dirs.filter(([dx, dy]) => !isWallAt(bot.floor, tx + dx, ty + dy));
          if (open.length > 0) {
            const chosen = open[Math.floor(Math.random() * open.length)];
            bot.vx = chosen[0];
            bot.vy = chosen[1];
          }
        }
      }

      /* Separation douce entre bots sur le meme etage */
      for (let j = 0; j < gameState.bots.length; j += 1) {
        if (j === botIdx) continue;
        const other = gameState.bots[j];
        if (other.respawnTimer > 0 || other.floor !== bot.floor) continue;
        const dBot = Math.hypot(bot.x - other.x, bot.y - other.y);
        if (dBot > 0.001 && dBot < 0.92) {
          const push = (0.92 - dBot) * 0.45;
          moveEntity(bot, ((bot.x - other.x) / dBot) * push, ((bot.y - other.y) / dBot) * push);
        }
      }

      /* Animation 3D : pas des jambes, rotation fluide du corps & scan de la tete */
      const movedDist = Math.hypot(bot.x - prevX, bot.y - prevY);
      if (movedDist > 0.001) {
        bot.walkPhase += movedDist * 5.2;
      }

      const desiredAngle = targetPlayer
        ? Math.atan2(targetPlayer.y - bot.y, targetPlayer.x - bot.x)
        : Math.atan2(bot.vy, bot.vx);
      const angDiff = Math.atan2(Math.sin(desiredAngle - bot.angle), Math.cos(desiredAngle - bot.angle));
      bot.angle += angDiff * Math.min(1, dt * (targetPlayer ? 11 : 6.5));
      bot.headScan = targetPlayer ? 0 : Math.sin(nowSec * 2.4 + botIdx * 1.7) * 0.46;

      /* Verrouillage & tirs */
      bot.alert = Boolean(targetPlayer);
      if (targetPlayer) {
        anyAlert = true;
        if (bot.sniper) {
          if (bot.shootCooldown <= 0) {
            if (bot.lockTimer <= 0) {
              bot.lockTimer = 0.62;
              bot.lockTargetId = targetPlayer.id;
              audioFX.sniperLock();
            } else {
              bot.lockTimer = Math.max(0, bot.lockTimer - dt);
              if (bot.lockTimer === 0) {
                bot.shootCooldown = 2.05;
                bot.recoil = 1.0;
                bot.muzzleFlash = 0.14;
                const ang = Math.atan2(targetPlayer.y - bot.y, targetPlayer.x - bot.x);
                gameState.lasers.push({
                  owner: bot.id,
                  fromBot: true,
                  fromSniper: true,
                  floor: bot.floor,
                  x: bot.x + Math.cos(ang) * 0.36,
                  y: bot.y + Math.sin(ang) * 0.36,
                  vx: Math.cos(ang) * 11.4,
                  vy: Math.sin(ang) * 11.4,
                  bounces: 0,
                  pierce: false,
                  color: '#ef4444',
                  life: 1.7
                });
                audioFX.botAlert();
              }
            }
          }
        } else if (bot.shootCooldown <= 0) {
          bot.shootCooldown = 1.5;
          bot.recoil = 0.9;
          bot.muzzleFlash = 0.12;
          const ang = Math.atan2(targetPlayer.y - bot.y, targetPlayer.x - bot.x);
          gameState.lasers.push({
            owner: bot.id,
            fromBot: true,
            floor: bot.floor,
            x: bot.x + Math.cos(ang) * 0.34,
            y: bot.y + Math.sin(ang) * 0.34,
            vx: Math.cos(ang) * 7.8,
            vy: Math.sin(ang) * 7.8,
            bounces: 0,
            pierce: false,
            color: '#ef4444',
            life: 1.5
          });
          audioFX.botAlert();
        }
      } else {
        bot.lockTimer = 0;
      }
    });

    currentTelemetry.ch2019Alert = anyAlert;
  }

  function updateLasers(dt) {
    for (let i = gameState.lasers.length - 1; i >= 0; i -= 1) {
      const bolt = gameState.lasers[i];
      bolt.life -= dt;
      if (bolt.life <= 0) {
        gameState.lasers.splice(i, 1);
        continue;
      }

      const nextX = bolt.x + bolt.vx * dt;
      const nextY = bolt.y + bolt.vy * dt;
      const tx = Math.floor(nextX);
      const ty = Math.floor(nextY);

      if (tx < 0 || ty < 0 || tx >= GRID_COLS || ty >= GRID_ROWS) {
        gameState.lasers.splice(i, 1);
        continue;
      }

      const grid = gameState.floors[bolt.floor];
      const tile = grid[ty][tx];

      if (tile === TILE.BREAKABLE) {
        if (!bolt.fromBot) {
          const key = `${bolt.floor},${tx},${ty}`;
          const dmg = bolt.pierce ? 2 : 1;
          gameState.wallHp[key] = (gameState.wallHp[key] || 2) - dmg;
          const shooter = gameState.players.find((p) => p.id === bolt.owner);
          if (shooter) {
            shooter.hitmarkerTimer = 0.16;
            shooter.hitmarkerKill = gameState.wallHp[key] <= 0;
          }
          const shattered = gameState.wallHp[key] <= 0;
          spawn3DSparks(bolt.floor, nextX, nextY, '#e5a00d', shattered ? 24 : 10);
          spawnWallDebris(bolt.floor, tx + 0.5, ty + 0.5, shattered);
          if (shattered) {
            audioFX.wallShatter();
            audioFX.hitmarker(true);
            grid[ty][tx] = TILE.FLOOR;
            gameState.mapVersion += 1;
            gameState.timeLeft = Math.min(RUN_DURATION, gameState.timeLeft + 2);
            if (shooter) {
              boostStreak(shooter, 0.2);
              shooter.shake = Math.max(shooter.shake, 0.58);
              shooter.pitchKick = clamp(shooter.pitchKick - 6, -24, 18);
              addScore(shooter, 45, 'RACCOURCI · +2s');
            }
            pushEventLog(`NIV ${bolt.floor} RACCOURCI OUVERT : +2s · +45 PTS`, 'good');
          } else {
            audioFX.wallCrack();
            audioFX.hitmarker(false);
          }
        }
        if (!bolt.pierce) {
          gameState.lasers.splice(i, 1);
          continue;
        }
      } else if (tile === TILE.SOLID) {
        if (bolt.bounces > 0) {
          const prevTx = Math.floor(bolt.x);
          if (prevTx !== tx) bolt.vx = -bolt.vx;
          else bolt.vy = -bolt.vy;
          bolt.bounces -= 1;
          spawn3DSparks(bolt.floor, bolt.x, bolt.y, '#e5a00d', 5);
          audioFX.laser('ricochet');
          continue;
        }

        if (!bolt.fromBot) {
          gameState.timeLeft = Math.max(0, gameState.timeLeft - 2.0);
          currentTelemetry.battery = clamp(currentTelemetry.battery - 4, 0, 100);
          spawn3DSparks(bolt.floor, bolt.x, bolt.y, '#ef4444', 5);
          audioFX.wallDeflect();
          pushEventLog('MUR BLINDE : -2.0s · -4% QrX16', 'bad');
        }
        gameState.lasers.splice(i, 1);
        continue;
      }

      bolt.x = nextX;
      bolt.y = nextY;

      if (!bolt.fromBot) {
        let hit = false;
        for (const bot of gameState.bots) {
          if (bot.respawnTimer > 0 || bot.floor !== bolt.floor) continue;
          if (Math.hypot(bot.x - bolt.x, bot.y - bolt.y) < 0.44) {
            bot.hp -= bolt.pierce ? 2 : 1;
            bot.hitFlash = 1.0;
            bot.hitTilt = 1.0;
            const isKill = bot.hp <= 0;
            const shooter = gameState.players.find((p) => p.id === bolt.owner);
            if (shooter) {
              shooter.hitmarkerTimer = isKill ? 0.28 : 0.16;
              shooter.hitmarkerKill = isKill;
            }
            spawn3DSparks(bolt.floor, bot.x, bot.y, isKill ? '#e5a00d' : '#ef4444', isKill ? 20 : 10);
            audioFX.hitmarker(isKill);
            if (isKill) {
              audioFX.hit();
              spawnWallDebris(bolt.floor, bot.x, bot.y, true, ['#232830', '#1a1d21', '#ef4444', '#e5a00d']);
              bot.respawnTimer = 9;
              bot.lockTimer = 0;
              if (shooter) {
                boostStreak(shooter, 0.35);
                shooter.shake = Math.max(shooter.shake, 0.32);
                const rewardPts = bot.sniper ? 220 : 140;
                shooter.hp = Math.min(shooter.maxHp, shooter.hp + 6);
                addScore(shooter, rewardPts, `${bot.sniper ? 'SNIPER' : 'CH2019'} · +15 MUN`);
                shooter.ammo = Math.min(shooter.maxAmmo, shooter.ammo + 15);
              }
              pushEventLog(`${bot.id} NEUTRALISE · +15 MUN`, 'good');
            }
            hit = true;
            break;
          }
        }
        if (hit) {
          gameState.lasers.splice(i, 1);
          continue;
        }
      } else {
        for (const player of gameState.players) {
          if (player.floor !== bolt.floor || player.downed) continue;
          if (Math.hypot(player.x - bolt.x, player.y - bolt.y) < player.radius + 0.14) {
            if (player.shield) {
              player.shield = false;
              player.shieldFlash = 0.72;
              player.shake = Math.max(player.shake, 0.42);
              player.pitchKick = clamp(player.pitchKick + 8, -24, 24);
              spawn3DSparks(bolt.floor, player.x, player.y, '#22c55e', 12);
              if (player.id === 'p1') spawnPopup('BOUCLIER ABSORBE', '#22c55e');
              pushEventLog(`${player.name} : BOUCLIER ABSORBE LE TIR`, 'good');
            } else {
              const hpDmg = bolt.fromSniper ? 34 : 22;
              const batDmg = bolt.fromSniper ? 14 : 10;
              currentTelemetry.battery = clamp(currentTelemetry.battery - batDmg, 0, 100);
              player.score = Math.max(0, player.score - 90);
              player.streak = 1;
              player.streakTimer = 0;
              player.damageFlash = 0.96;
              player.shake = Math.max(player.shake, bolt.fromSniper ? 1.0 : 0.82);
              player.pitchKick = clamp(player.pitchKick + (bolt.fromSniper ? 20 : 15), -24, 24);
              player.damageRollKick = (Math.random() < 0.5 ? -1 : 1) * (bolt.fromSniper ? 0.055 : 0.04);
              player.recoil = Math.max(player.recoil, 0.55);
              spawn3DSparks(bolt.floor, player.x, player.y, '#ef4444', 16);
              audioFX.hit();
              if (player.id === 'p1') spawnPopup(`-${hpDmg} PV · ${bolt.fromSniper ? 'SNIPER' : 'CH2019'}`, '#ef4444');
              pushEventLog(`${player.name} TOUCHE (${bolt.fromSniper ? 'SNIPER' : 'CH2019'}) : -${hpDmg} PV · -${batDmg}% QrX16`, 'bad');
              applyPlayerDamage(player, hpDmg, 'hp');
            }
            gameState.lasers.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  function updateSparks(dt) {
    for (let i = gameState.sparks.length - 1; i >= 0; i -= 1) {
      const s = gameState.sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vz -= 4.2 * dt;
      s.z += s.vz * dt;
      if (s.z < 0.04) {
        s.z = 0.04;
        s.vz = Math.abs(s.vz) * 0.45;
      }
      if (s.life <= 0) gameState.sparks.splice(i, 1);
    }

    for (let i = gameState.wallDebris.length - 1; i >= 0; i -= 1) {
      const d = gameState.wallDebris[i];
      d.life -= dt;
      if (d.life <= 0) {
        gameState.wallDebris.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vz -= 6.8 * dt;
      d.z += d.vz * dt;
      d.rot += d.vRot * dt;
      if (d.z < 0.045) {
        d.z = 0.045;
        d.vz = Math.abs(d.vz) * 0.38;
        d.vx *= 0.72;
        d.vy *= 0.72;
        d.vRot *= 0.65;
      }
    }

    for (let i = gameState.wallBlasts.length - 1; i >= 0; i -= 1) {
      const b = gameState.wallBlasts[i];
      b.life -= dt;
      if (b.life <= 0) {
        gameState.wallBlasts.splice(i, 1);
        continue;
      }
      b.puffs.forEach((pf) => {
        pf.ox += pf.vx * dt;
        pf.oy += pf.vy * dt;
        pf.z = clamp(pf.z + pf.vz * dt, 0.05, 0.98);
        pf.vx *= Math.max(0, 1 - dt * 2.2);
        pf.vy *= Math.max(0, 1 - dt * 2.2);
        pf.radius += dt * 0.24;
      });
    }

    for (let i = gameState.floatingPopups.length - 1; i >= 0; i -= 1) {
      const p = gameState.floatingPopups[i];
      p.life -= dt;
      p.offsetY -= dt * 36;
      if (p.life <= 0) {
        gameState.floatingPopups.splice(i, 1);
      }
    }
  }

  /* =====================================================================
   * OUTILS DE PROJECTION 3D (CLIPPING PLAN PROCHE + OCCLUSION Z-BUFFER)
   * ===================================================================== */
  function toCameraSpace(wx, wy, wz, cam) {
    const dx = wx - cam.x;
    const dy = wy - cam.y;
    const cosA = Math.cos(cam.angle);
    const sinA = Math.sin(cam.angle);
    return {
      depth: dx * cosA + dy * sinA,
      right: -dx * sinA + dy * cosA,
      z: wz
    };
  }

  /* Decoupe un polygone 3D contre le plan proche depth >= nearZ pour eviter toute inversion de perspective */
  function clipPolygonNearPlane(points, nearZ = 0.14) {
    if (points.length === 0) {
      return [];
    }
    const output = [];
    for (let i = 0; i < points.length; i += 1) {
      const curr = points[i];
      const prev = points[(i + points.length - 1) % points.length];
      const currIn = curr.depth >= nearZ;
      const prevIn = prev.depth >= nearZ;

      if (currIn !== prevIn) {
        const t = (nearZ - prev.depth) / (curr.depth - prev.depth);
        output.push({
          depth: nearZ,
          right: prev.right + t * (curr.right - prev.right),
          z: prev.z + t * (curr.z - prev.z)
        });
      }
      if (currIn) {
        output.push(curr);
      }
    }
    return output;
  }

  function projectCamPoint(pt, vx, vy, vw, vh, tanHalfFov, projHeightScale, camEyeZ, pitchOffset = 0) {
    const sx = vx + (0.5 + pt.right / (2 * pt.depth * tanHalfFov)) * vw;
    const sy = vy + vh / 2 + pitchOffset + ((camEyeZ - pt.z) * projHeightScale) / pt.depth;
    return { x: sx, y: sy, depth: pt.depth };
  }

  function buildZBufferClip(zBuffer, numRays, stripW, vx, vy, vh, minX, maxX, testDepth) {
    const startCol = clamp(Math.floor((minX - vx) / stripW), 0, numRays - 1);
    const endCol = clamp(Math.ceil((maxX - vx) / stripW), 0, numRays - 1);
    let visibleCount = 0;

    vctx.beginPath();
    for (let col = startCol; col <= endCol; col += 1) {
      if (testDepth <= zBuffer[col] + 0.18) {
        vctx.rect(vx + col * stripW, vy, stripW + 0.6, vh);
        visibleCount += 1;
      }
    }
    return visibleCount > 0;
  }

  function drawProjectedWorldPoly(worldPts, cam, viewport, fillStyle, strokeStyle = null, lineWidth = 1.5, zBuffer = null, depthBias = 0) {
    const { vx, vy, vw, vh, tanHalfFov, projHeightScale, stripW, numRays, camEyeZ, pitchOffset } = viewport;
    const camPts = worldPts.map(([wx, wy, wz]) => toCameraSpace(wx, wy, wz, cam));
    const clipped = clipPolygonNearPlane(camPts, 0.14);
    if (clipped.length < 3) {
      return null;
    }

    const screenPts = clipped.map((p) => projectCamPoint(p, vx, vy, vw, vh, tanHalfFov, projHeightScale, camEyeZ, pitchOffset || 0));
    let minX = Infinity;
    let maxX = -Infinity;
    let minDepth = Infinity;

    screenPts.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.depth < minDepth) minDepth = p.depth;
    });

    if (maxX < vx || minX > vx + vw) {
      return null;
    }

    vctx.save();
    if (zBuffer) {
      const anyVisible = buildZBufferClip(zBuffer, numRays, stripW, vx, vy, vh, minX, maxX, minDepth + depthBias);
      if (!anyVisible) {
        vctx.restore();
        return null;
      }
      vctx.clip();
    }

    vctx.beginPath();
    vctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i += 1) {
      vctx.lineTo(screenPts[i].x, screenPts[i].y);
    }
    vctx.closePath();

    if (fillStyle) {
      vctx.fillStyle = fillStyle;
      vctx.fill();
    }
    if (strokeStyle) {
      vctx.strokeStyle = strokeStyle;
      vctx.lineWidth = lineWidth;
      vctx.stroke();
    }
    vctx.restore();
    return screenPts;
  }

  /* =====================================================================
   * RENDU DES PLAQUES DE PRESSION, ESCALIERS 3D, PORTAIL H & ARME REDESIGNEE
   * ===================================================================== */
  function drawFloorPressurePlate(plate, cam, viewport, zBuffer, sonarActive) {
    const typeDef = PLATE_TYPES.find((t) => t.id === plate.type) || PLATE_TYPES[4];
    const reveal = !plate.hidden || sonarActive;
    const isCooling = plate.cooldown > 0;
    const activeColor = isCooling ? '#4b5563' : (reveal ? typeDef.color : '#64748b');

    const padZ = isCooling ? 0.008 : 0.036;
    const x0 = plate.x + 0.14;
    const x1 = plate.x + 0.86;
    const y0 = plate.y + 0.14;
    const y1 = plate.y + 0.86;

    /* Socle metallique exterieur au ras du sol (z = 0.01) */
    drawProjectedWorldPoly(
      [[x0, y0, 0.01], [x1, y0, 0.01], [x1, y1, 0.01], [x0, y1, 0.01]],
      cam,
      viewport,
      '#1a1d21',
      '#2e343b',
      1.5,
      zBuffer,
      -0.12
    );

    /* Plaque de pression centrale lumineuse (s'enfonce quand activee) */
    const ix0 = plate.x + 0.22;
    const ix1 = plate.x + 0.78;
    const iy0 = plate.y + 0.22;
    const iy1 = plate.y + 0.78;
    const screenPad = drawProjectedWorldPoly(
      [[ix0, iy0, padZ], [ix1, iy0, padZ], [ix1, iy1, padZ], [ix0, iy1, padZ]],
      cam,
      viewport,
      isCooling ? 'rgba(46, 52, 59, 0.55)' : 'rgba(26, 29, 33, 0.85)',
      activeColor,
      2,
      zBuffer,
      -0.12
    );

    if (!screenPad) {
      return;
    }

    /* Etiquette ras-du-sol non obstructive (toujours sous l'horizon) */
    const centerCam = toCameraSpace(plate.x + 0.5, plate.y + 0.5, padZ + 0.08, cam);
    if (centerCam.depth > 0.3 && centerCam.depth < 7.5) {
      const p = projectCamPoint(centerCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
      const col = clamp(Math.floor((p.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
      if (centerCam.depth <= zBuffer[col] + 0.15) {
        const fontSize = clamp(Math.round((viewport.projHeightScale / centerCam.depth) * 0.1), 9, 15);
        vctx.fillStyle = activeColor;
        vctx.font = `bold ${fontSize}px ui-monospace, Consolas, monospace`;
        vctx.textAlign = 'center';
        vctx.textBaseline = 'middle';
        vctx.fillText(reveal ? plate.type : '?', p.x, p.y);
      }
    }
  }

  function draw3DStaircase(stairCoord, cam, viewport, zBuffer) {
    const goingUp = stairCoord.goingUp;
    const targetFloor = stairCoord.targetFloor;
    const cx = stairCoord.x + 0.5;
    const cy = stairCoord.y + 0.5;
    /* Ne dessine pas la geometrie de l'escalier quand la camera est deja dedans (evite tout glitch) */
    if (cam.stairTransit && cam.stairTransit.stairX === stairCoord.x && cam.stairTransit.stairY === stairCoord.y) {
      return;
    }
    const dist = Math.hypot(cx - cam.x, cy - cam.y);
    if (dist < 0.58 || dist > 13.5) {
      return;
    }

    /* Escalier strictement a 1 seul acces (les 3 autres cotes sont des murs solides d'alcove) */
    const orientMap = viewport.stairOrientations || gameState.stairOrientations;
    const orient = orientMap[`${cam.floor},${stairCoord.x},${stairCoord.y}`] || {
      entryDx: 1,
      entryDy: 0,
      climbDx: -1,
      climbDy: 0
    };
    const fx = orient.climbDx;
    const fy = orient.climbDy;
    const rx = -fy;
    const ry = fx;

    const pt = (along, across, z) => [
      cx + fx * along + rx * across,
      cy + fy * along + ry * across,
      z
    ];

    const faces = [];
    const halfW = 0.39;
    const steps = 8;
    const railCol = goingUp ? '#e5a00d' : '#94a3b8';

    /* 1. Tremie plafond (montee) ou fosse sol (descente), legerement en retrait des murs d'alcove */
    if (goingUp) {
      faces.push({
        pts: [pt(-0.42, -0.42, 0.96), pt(0.42, -0.42, 0.96), pt(0.42, 0.42, 0.96), pt(-0.42, 0.42, 0.96)],
        fill: '#080a0d',
        stroke: '#e5a00d',
        lineW: 1.4
      });
    } else {
      faces.push({
        pts: [pt(-0.42, -0.42, 0.014), pt(0.42, -0.42, 0.014), pt(0.42, 0.42, 0.014), pt(-0.42, 0.42, 0.014)],
        fill: '#06080b',
        stroke: '#47515c',
        lineW: 1.5
      });
    }

    /* 2. Limons lateraux (poutres diagonales porteuses) */
    [-halfW, halfW].forEach((side) => {
      if (goingUp) {
        faces.push({
          pts: [pt(-0.42, side, 0.0), pt(0.42, side, 0.0), pt(0.42, side, 0.88), pt(-0.42, side, 0.14)],
          fill: '#1a1f26',
          stroke: '#3c4552',
          lineW: 1.2
        });
      } else {
        faces.push({
          pts: [pt(-0.42, side, 0.0), pt(0.42, side, -0.64), pt(0.42, side, 0.0), pt(-0.42, side, 0.0)],
          fill: '#13171d',
          stroke: '#2e343b',
          lineW: 1.1
        });
      }
    });

    /* 3. Huit marches 3D (contremarche + giron metallique + nez de marche securite) */
    for (let s = 0; s < steps; s += 1) {
      const a0 = -0.42 + (s / steps) * 0.84;
      const a1 = -0.42 + ((s + 1) / steps) * 0.84;

      if (goingUp) {
        const zPrev = (s / steps) * 0.88;
        const zTop = ((s + 1) / steps) * 0.88;

        faces.push({
          pts: [pt(a0, -halfW, zPrev), pt(a0, halfW, zPrev), pt(a0, halfW, zTop), pt(a0, -halfW, zTop)],
          fill: s % 2 === 0 ? '#212730' : '#181d24',
          stroke: '#343d48',
          lineW: 1
        });
        faces.push({
          pts: [pt(a0, -halfW, zTop), pt(a0, halfW, zTop), pt(a1, halfW, zTop), pt(a1, -halfW, zTop)],
          fill: s % 2 === 0 ? '#353d47' : '#2c333c',
          stroke: '#505b69',
          lineW: 1
        });
        const noseEnd = a0 + (a1 - a0) * 0.24;
        faces.push({
          pts: [pt(a0, -halfW + 0.02, zTop + 0.004), pt(a0, halfW - 0.02, zTop + 0.004), pt(noseEnd, halfW - 0.02, zTop + 0.004), pt(noseEnd, -halfW + 0.02, zTop + 0.004)],
          fill: '#e5a00d',
          stroke: null,
          lineW: 0
        });
      } else {
        const zTop = -(s / steps) * 0.64;
        const zNext = -((s + 1) / steps) * 0.64;

        faces.push({
          pts: [pt(a1, -halfW, zNext), pt(a1, halfW, zNext), pt(a1, halfW, zTop), pt(a1, -halfW, zTop)],
          fill: '#13171d',
          stroke: '#2c333c',
          lineW: 1
        });
        faces.push({
          pts: [pt(a0, -halfW, zTop), pt(a0, halfW, zTop), pt(a1, halfW, zTop), pt(a1, -halfW, zTop)],
          fill: s % 2 === 0 ? '#272e37' : '#1e242c',
          stroke: '#3c4552',
          lineW: 1
        });
        const noseEnd = a0 + (a1 - a0) * 0.22;
        faces.push({
          pts: [pt(a0, -halfW + 0.02, zTop + 0.004), pt(a0, halfW - 0.02, zTop + 0.004), pt(noseEnd, halfW - 0.02, zTop + 0.004), pt(noseEnd, -halfW + 0.02, zTop + 0.004)],
          fill: '#94a3b8',
          stroke: null,
          lineW: 0
        });
      }
    }

    /* 4. Rambardes & poteaux lateraux le long des 2 parois de l'alcove */
    [-halfW - 0.015, halfW + 0.015].forEach((side) => {
      const zStart = goingUp ? 0.36 : 0.34;
      const zEnd = goingUp ? 0.96 : 0.34;
      faces.push({
        pts: [pt(-0.41, side, zStart), pt(0.41, side, zEnd), pt(0.41, side, zEnd + 0.045), pt(-0.41, side, zStart + 0.045)],
        fill: railCol,
        stroke: '#111315',
        lineW: 0.9
      });
      [-0.38, 0.0, 0.38].forEach((postAlong, idx) => {
        const postBaseZ = goingUp ? idx * 0.38 : 0.0;
        const postTopZ = goingUp ? zStart + (zEnd - zStart) * (idx / 2) : zStart;
        faces.push({
          pts: [pt(postAlong - 0.02, side, postBaseZ), pt(postAlong + 0.02, side, postBaseZ), pt(postAlong + 0.02, side, postTopZ), pt(postAlong - 0.02, side, postTopZ)],
          fill: '#47515c',
          stroke: '#111315',
          lineW: 0.8
        });
      });
    });

    faces.forEach((f) => {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      f.pts.forEach(([x, y, z]) => {
        sx += x;
        sy += y;
        sz += z;
      });
      const n = f.pts.length;
      f.distSq = Math.pow(sx / n - cam.x, 2) + Math.pow(sy / n - cam.y, 2) + Math.pow(sz / n - viewport.camEyeZ, 2);
    });
    faces.sort((a, b) => b.distSq - a.distSq);

    faces.forEach((f) => {
      drawProjectedWorldPoly(f.pts, cam, viewport, f.fill, f.stroke, f.lineW, zBuffer, -0.18);
    });

    /* Panneau directionnel fixe au-dessus de l'entree */
    const signCam = toCameraSpace(cx, cy, goingUp ? 0.88 : 0.52, cam);
    if (signCam.depth > 0.42 && signCam.depth < 10) {
      const sp = projectCamPoint(signCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
      const col = clamp(Math.floor((sp.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
      if (signCam.depth <= zBuffer[col] + 0.18) {
        const fs = clamp(Math.round((viewport.projHeightScale / signCam.depth) * 0.095), 9, 15);
        vctx.fillStyle = 'rgba(13, 16, 20, 0.88)';
        vctx.fillRect(sp.x - fs * 3.8, sp.y - fs * 0.9, fs * 7.6, fs * 1.8);
        vctx.strokeStyle = railCol;
        vctx.lineWidth = 1.25;
        vctx.strokeRect(sp.x - fs * 3.8, sp.y - fs * 0.9, fs * 7.6, fs * 1.8);
        vctx.fillStyle = '#e6ebf1';
        vctx.font = `bold ${fs}px ui-monospace, Consolas, monospace`;
        vctx.textAlign = 'center';
        vctx.textBaseline = 'middle';
        vctx.fillText(`${goingUp ? 'MONTER' : 'DESC'} -> NIV ${targetFloor}`, sp.x, sp.y);
      }
    }
  }

  function drawPortalH(cam, viewport, zBuffer) {
    const cx = GRID_COLS - 1.5;
    const cy = GRID_ROWS - 1.5;
    const angToCam = Math.atan2(cam.y - cy, cam.x - cx);
    const cosR = -Math.sin(angToCam);
    const sinR = Math.cos(angToCam);
    const makePt = (across, z) => [cx + cosR * across, cy + sinR * across, z];

    /* Champ energetique du portail H vers l'exterieur */
    drawProjectedWorldPoly(
      [makePt(-0.34, 0.02), makePt(0.34, 0.02), makePt(0.34, 0.92), makePt(-0.34, 0.92)],
      cam,
      viewport,
      'rgba(34, 197, 94, 0.22)',
      '#22c55e',
      2.2,
      zBuffer,
      -0.15
    );

    /* Piliers gauche et droit du portail */
    drawProjectedWorldPoly(
      [makePt(-0.44, 0), makePt(-0.32, 0), makePt(-0.32, 0.96), makePt(-0.44, 0.96)],
      cam,
      viewport,
      '#1a1d21',
      '#22c55e',
      1.6,
      zBuffer,
      -0.16
    );
    drawProjectedWorldPoly(
      [makePt(0.32, 0), makePt(0.44, 0), makePt(0.44, 0.96), makePt(0.32, 0.96)],
      cam,
      viewport,
      '#1a1d21',
      '#22c55e',
      1.6,
      zBuffer,
      -0.16
    );

    /* Embleme H central */
    const centerCam = toCameraSpace(cx, cy, 0.56, cam);
    if (centerCam.depth > 0.3 && centerCam.depth < 12) {
      const p = projectCamPoint(centerCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
      const col = clamp(Math.floor((p.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
      if (centerCam.depth <= zBuffer[col] + 0.18) {
        const size = clamp(Math.round((viewport.projHeightScale / centerCam.depth) * 0.26), 14, 46);
        vctx.fillStyle = '#22c55e';
        vctx.font = `bold ${size}px ui-monospace, Consolas, monospace`;
        vctx.textAlign = 'center';
        vctx.textBaseline = 'middle';
        vctx.fillText('H', p.x, p.y);
      }
    }
  }

  function drawRedesignedLaserWeapon(cam, vx, vy, vw, vh) {
    const weapon = cam.effects ? cam.effects.weapon : 'standard';
    const railColor = weapon === 'pierce'
      ? '#22c55e'
      : weapon === 'triple'
        ? '#ef4444'
        : '#e5a00d';

    const modeTag = weapon === 'pierce'
      ? 'PRC'
      : weapon === 'triple'
        ? '3X'
        : weapon === 'ricochet'
          ? 'RIC'
          : 'STD';

    const moveRatio = clamp(Math.hypot(cam.vx || 0, cam.vy || 0) / 3.6, 0, 1);
    const bobX = Math.cos(cam.walkPhase || 0) * (7.5 * moveRatio);
    const bobY = Math.abs(Math.sin(cam.walkPhase || 0)) * (8.0 * moveRatio);
    const kick = (cam.recoil || 0) * 26;
    const barrelClimb = (cam.recoilRot || 0) * 0.095;
    const sway = cam.swayX || 0;
    const scale = clamp(vw / 1000, 0.58, 1.15);

    const originX = vx + vw * 0.74 + bobX + sway + kick * 0.65;
    const originY = vy + vh - 22 * scale + bobY + kick * 0.92;

    vctx.save();
    vctx.translate(originX, originY);
    vctx.rotate(barrelClimb);
    vctx.scale(scale, scale);

    /* Flash volumetrique & trace laser au depart du tir */
    if ((cam.muzzleFlash || 0) > 0) {
      const tipX = -126;
      const tipY = -122;
      const targetX = (vx + vw / 2 - originX) / scale;
      const targetY = (vy + vh / 2 - originY) / scale;

      vctx.strokeStyle = railColor;
      vctx.lineWidth = weapon === 'pierce' ? 4 : 2.5;
      vctx.beginPath();
      vctx.moveTo(tipX, tipY);
      vctx.lineTo(targetX, targetY);
      vctx.stroke();

      const flashGrad = vctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, 34);
      flashGrad.addColorStop(0, '#ffffff');
      flashGrad.addColorStop(0.35, railColor);
      flashGrad.addColorStop(1, 'rgba(229, 160, 13, 0)');
      vctx.fillStyle = flashGrad;
      vctx.beginPath();
      vctx.arc(tipX, tipY, 34, 0, Math.PI * 2);
      vctx.fill();
    }

    /* Canon inferieur & garde-main tactique */
    vctx.fillStyle = '#14171b';
    vctx.strokeStyle = '#2e343b';
    vctx.lineWidth = 1.75;
    vctx.beginPath();
    vctx.moveTo(-122, -110);
    vctx.lineTo(-42, -98);
    vctx.lineTo(44, 18);
    vctx.lineTo(-32, 22);
    vctx.closePath();
    vctx.fill();
    vctx.stroke();

    /* Rail magnetique superieur (twin-rail carbine) */
    vctx.fillStyle = '#22272e';
    vctx.beginPath();
    vctx.moveTo(-132, -126);
    vctx.lineTo(-108, -134);
    vctx.lineTo(54, -22);
    vctx.lineTo(24, -6);
    vctx.closePath();
    vctx.fill();
    vctx.stroke();

    /* Noyau energetique central & 4 events de refroidissement */
    vctx.strokeStyle = railColor;
    vctx.lineWidth = 3;
    vctx.beginPath();
    vctx.moveTo(-118, -118);
    vctx.lineTo(14, -26);
    vctx.stroke();

    vctx.fillStyle = railColor;
    for (let i = 0; i < 4; i += 1) {
      const vxVent = -98 + i * 24;
      const vyVent = -108 + i * 16;
      vctx.beginPath();
      vctx.moveTo(vxVent, vyVent);
      vctx.lineTo(vxVent + 12, vyVent + 8);
      vctx.lineTo(vxVent + 7, vyVent + 13);
      vctx.lineTo(vxVent - 5, vyVent + 5);
      vctx.closePath();
      vctx.fill();
    }

    /* Corps culasse arriere biseaute */
    vctx.fillStyle = '#1a1d21';
    vctx.strokeStyle = '#38404a';
    vctx.lineWidth = 1.75;
    vctx.beginPath();
    vctx.moveTo(-36, -68);
    vctx.lineTo(38, -46);
    vctx.lineTo(96, 36);
    vctx.lineTo(-2, 36);
    vctx.closePath();
    vctx.fill();
    vctx.stroke();

    /* Viseur holographique reflex sur le rail superieur */
    vctx.fillStyle = '#111315';
    vctx.strokeStyle = '#4b5563';
    vctx.beginPath();
    vctx.moveTo(-54, -96);
    vctx.lineTo(-16, -108);
    vctx.lineTo(-2, -72);
    vctx.lineTo(-40, -64);
    vctx.closePath();
    vctx.fill();
    vctx.stroke();

    vctx.fillStyle = 'rgba(229, 160, 13, 0.14)';
    vctx.fillRect(-42, -96, 22, 16);
    vctx.fillStyle = railColor;
    vctx.beginPath();
    vctx.arc(-31, -88, 2.2, 0, Math.PI * 2);
    vctx.fill();

    /* Jauge munitions + mode integres sur la culasse */
    vctx.fillStyle = '#0d0f11';
    vctx.fillRect(0, -34, 52, 24);
    vctx.strokeStyle = '#2e343b';
    vctx.lineWidth = 1;
    vctx.strokeRect(0, -34, 52, 24);

    const ammoVal = typeof cam.ammo === 'number' ? cam.ammo : MAX_AMMO;
    const ammoMax = typeof cam.maxAmmo === 'number' ? cam.maxAmmo : MAX_AMMO;
    const ammoRatio = clamp(ammoVal / ammoMax, 0, 1);
    const barCol = ammoVal <= 10 ? '#ef4444' : ammoVal <= 25 ? '#e5a00d' : '#22c55e';
    vctx.fillStyle = barCol;
    vctx.fillRect(4, -20, Math.round(44 * ammoRatio), 6);

    vctx.fillStyle = railColor;
    vctx.font = 'bold 9px ui-monospace, Consolas, monospace';
    vctx.textAlign = 'left';
    vctx.textBaseline = 'middle';
    vctx.fillText(`${String(ammoVal).padStart(2, '0')} ${modeTag}`, 4, -27);

    vctx.restore();
  }

  /* =====================================================================
   * RENDU 3D LABYRINTHE + RENDU 3D ROUTE D'EXTRACTION & EVASION VEHICULE
   * ===================================================================== */
  /* Chevrons directionnels lumineux au sol (aucune obstruction du champ de vision) */
  function drawFloorGuidanceChevrons(guidance, cam, viewport, zBuffer) {
    if (!guidance || !guidance.floorPath || guidance.floorPath.length < 2) {
      return;
    }

    const path = guidance.floorPath;
    const maxSteps = Math.min(path.length - 1, 5);
    const nowPhase = (performance.now() * 0.005) % maxSteps;

    for (let i = 0; i < maxSteps; i += 1) {
      const a = path[i];
      const b = path[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.01) {
        continue;
      }

      const fx = dx / len;
      const fy = dy / len;
      const rx = -fy;
      const ry = fx;

      const cx = a.x + 0.5 + fx * 0.25;
      const cy = a.y + 0.5 + fy * 0.25;
      if (Math.hypot(cx - cam.x, cy - cam.y) < 0.45) {
        continue;
      }

      const wave = 1 - clamp(Math.abs(i - nowPhase) / 2.2, 0, 0.72);
      const alpha = (0.28 + 0.48 * wave).toFixed(2);
      const fillCol = guidance.headingToStairs
        ? `rgba(229, 160, 13, ${alpha})`
        : `rgba(34, 197, 94, ${alpha})`;

      const z = 0.016;
      const tip = [cx + fx * 0.22, cy + fy * 0.22, z];
      const leftWing = [cx - fx * 0.12 + rx * 0.22, cy - fy * 0.12 + ry * 0.22, z];
      const notch = [cx - fx * 0.02, cy - fy * 0.02, z];
      const rightWing = [cx - fx * 0.12 - rx * 0.22, cy - fy * 0.12 - ry * 0.22, z];

      drawProjectedWorldPoly(
        [tip, leftWing, notch, rightWing],
        cam,
        viewport,
        fillCol,
        guidance.color,
        1.1,
        zBuffer,
        -0.14
      );
    }
  }

  /* Fleche tactique directionnelle en haut du viseur 3D */
  function draw3DGuidanceCompass(vx, vy, vw, guidance) {
    if (!guidance) {
      return;
    }

    const deg = (guidance.relAngle * 180) / Math.PI;
    let turnText = 'TOUT DROIT';
    if (deg > 135 || deg < -135) {
      turnText = 'DEMI-TOUR';
    } else if (deg > 28) {
      turnText = 'A DROITE';
    } else if (deg < -28) {
      turnText = 'A GAUCHE';
    }

    const boxW = Math.min(vw - 24, 290);
    const boxH = 38;
    const bx = vx + (vw - boxW) / 2;
    const by = vy + 64;

    vctx.save();
    vctx.fillStyle = 'rgba(17, 19, 21, 0.82)';
    vctx.fillRect(bx, by, boxW, boxH);
    vctx.strokeStyle = guidance.color;
    vctx.lineWidth = 1.5;
    vctx.strokeRect(bx, by, boxW, boxH);

    /* Fleche vectorielle rotative */
    const ax = bx + 24;
    const ay = by + boxH / 2;
    vctx.save();
    vctx.translate(ax, ay);
    vctx.rotate(guidance.relAngle);
    vctx.fillStyle = guidance.color;
    vctx.beginPath();
    vctx.moveTo(0, -11);
    vctx.lineTo(8, 8);
    vctx.lineTo(0, 4);
    vctx.lineTo(-8, 8);
    vctx.closePath();
    vctx.fill();
    vctx.restore();

    /* Indication textuelle courte et distance */
    vctx.fillStyle = '#e6ebf1';
    vctx.font = 'bold 11px ui-monospace, Consolas, monospace';
    vctx.textAlign = 'left';
    vctx.textBaseline = 'middle';
    vctx.fillText(`${turnText} · ${guidance.label}`, bx + 44, by + 13);

    vctx.fillStyle = guidance.color;
    vctx.font = 'bold 10px ui-monospace, Consolas, monospace';
    vctx.fillText(`DISTANCE ${guidance.meters}M`, bx + 44, by + 27);
    vctx.restore();
  }

  function castWallRay(floorGrid, ox, oy, angle) {
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    let mapX = Math.floor(ox);
    let mapY = Math.floor(oy);

    const deltaDistX = Math.abs(1 / (dirX || 1e-6));
    const deltaDistY = Math.abs(1 / (dirY || 1e-6));

    let stepX = 0;
    let stepY = 0;
    let sideDistX = 0;
    let sideDistY = 0;

    if (dirX < 0) {
      stepX = -1;
      sideDistX = (ox - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - ox) * deltaDistX;
    }

    if (dirY < 0) {
      stepY = -1;
      sideDistY = (oy - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - oy) * deltaDistY;
    }

    let side = 0;
    let hitTile = TILE.SOLID;
    let guard = 0;

    while (guard < 36) {
      guard += 1;
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (mapX < 0 || mapY < 0 || mapX >= GRID_COLS || mapY >= GRID_ROWS) {
        hitTile = TILE.SOLID;
        break;
      }

      const cell = floorGrid[mapY][mapX];
      if (cell === TILE.SOLID || cell === TILE.BREAKABLE) {
        hitTile = cell;
        break;
      }
    }

    const rawDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
    const hitU = side === 0 ? (oy + rawDist * dirY) % 1 : (ox + rawDist * dirX) % 1;

    return {
      dist: Math.max(0.08, rawDist),
      side,
      tile: hitTile,
      mapX,
      mapY,
      u: hitU < 0 ? hitU + 1 : hitU
    };
  }

  /* =====================================================================
   * ENNEMIS EN VRAIE 3D HAUTE PRECISION (MECHAS ARTICULES CH2019 & SNIPERS)
   * ===================================================================== */
  function addOrientedBox3D(faces, originX, originY, baseZ, yaw, lx0, lx1, ly0, ly1, lz0, lz1, colors, stroke = '#111315', lineW = 1) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const toW = (lx, ly, lz) => [
      originX + lx * cosY - ly * sinY,
      originY + lx * sinY + ly * cosY,
      baseZ + lz
    ];

    const cTop = colors.top || colors.side;
    const cSide = colors.side;
    const cFront = colors.front || colors.side;
    const cBack = colors.back || colors.side;

    faces.push({ pts: [toW(lx0, ly0, lz1), toW(lx1, ly0, lz1), toW(lx1, ly1, lz1), toW(lx0, ly1, lz1)], fill: cTop, stroke, lineW });
    faces.push({ pts: [toW(lx1, ly0, lz0), toW(lx1, ly1, lz0), toW(lx1, ly1, lz1), toW(lx1, ly0, lz1)], fill: cFront, stroke, lineW });
    faces.push({ pts: [toW(lx0, ly0, lz0), toW(lx0, ly1, lz0), toW(lx0, ly1, lz1), toW(lx0, ly0, lz1)], fill: cBack, stroke, lineW });
    faces.push({ pts: [toW(lx0, ly0, lz0), toW(lx1, ly0, lz0), toW(lx1, ly0, lz1), toW(lx0, ly0, lz1)], fill: cSide, stroke, lineW });
    faces.push({ pts: [toW(lx0, ly1, lz0), toW(lx1, ly1, lz0), toW(lx1, ly1, lz1), toW(lx0, ly1, lz1)], fill: cSide, stroke, lineW });
  }

  /* Prisme 3D biseaute/trapezoidal (pour plastron incline, jambieres profilees et casque angulaire) */
  function addOrientedTaperedBox3D(faces, originX, originY, baseZ, yaw, bX0, bX1, bY0, bY1, tX0, tX1, tY0, tY1, z0, z1, colors, stroke = '#111315', lineW = 1) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const toW = (lx, ly, lz) => [
      originX + lx * cosY - ly * sinY,
      originY + lx * sinY + ly * cosY,
      baseZ + lz
    ];

    const cTop = colors.top || colors.side;
    const cSide = colors.side;
    const cFront = colors.front || colors.side;
    const cBack = colors.back || colors.side;

    faces.push({ pts: [toW(tX0, tY0, z1), toW(tX1, tY0, z1), toW(tX1, tY1, z1), toW(tX0, tY1, z1)], fill: cTop, stroke, lineW });
    faces.push({ pts: [toW(bX1, bY0, z0), toW(bX1, bY1, z0), toW(tX1, tY1, z1), toW(tX1, tY0, z1)], fill: cFront, stroke, lineW });
    faces.push({ pts: [toW(bX0, bY0, z0), toW(bX0, bY1, z0), toW(tX0, tY1, z1), toW(tX0, tY0, z1)], fill: cBack, stroke, lineW });
    faces.push({ pts: [toW(bX0, bY0, z0), toW(bX1, bY0, z0), toW(tX1, tY0, z1), toW(tX0, tY0, z1)], fill: cSide, stroke, lineW });
    faces.push({ pts: [toW(bX0, bY1, z0), toW(bX1, bY1, z0), toW(tX1, tY1, z1), toW(tX0, tY1, z1)], fill: cSide, stroke, lineW });
  }

  function drawEnemyBot3DMesh(bot, cam, viewport, zBuffer) {
    const dist = Math.hypot(bot.x - cam.x, bot.y - cam.y);
    if (dist < 0.28 || dist > 15.8) {
      return;
    }

    const dx = bot.x - cam.x;
    const dy = bot.y - cam.y;
    let relAngle = Math.atan2(dy, dx) - cam.angle;
    while (relAngle < -Math.PI) relAngle += Math.PI * 2;
    while (relAngle > Math.PI) relAngle -= Math.PI * 2;
    const halfFov = Math.atan(viewport.tanHalfFov);
    if (Math.abs(relAngle) > halfFov + 0.36) {
      return;
    }

    const now = performance.now() * 0.001;
    const isFrozen = bot.frozenTimer > 0;
    const isHit = (bot.hitFlash || 0) > 0.2;
    const isSniper = Boolean(bot.sniper);
    const yaw = typeof bot.angle === 'number' ? bot.angle : 0;
    const stride = isFrozen ? 0 : Math.sin(bot.walkPhase || 0);
    const strideCos = isFrozen ? 0 : Math.cos(bot.walkPhase || 0);
    const breath = isFrozen ? 0 : Math.sin(now * 4.2 + bot.x * 2) * 0.015;
    const tiltBack = (bot.hitTilt || 0) * -0.075;
    const gunKick = (bot.recoil || 0) * -0.14;

    /* Palette metallique multi-tons haute lisibilite */
    const cUnder = isHit ? '#e2e8f0' : (isFrozen ? '#1e293b' : '#12161c');
    const cDark = isHit ? '#ffffff' : (isFrozen ? '#334155' : '#1d232c');
    const cMid = isHit ? '#f8fafc' : (isFrozen ? '#475569' : (isSniper ? '#323a46' : '#2a323e'));
    const cLight = isHit ? '#ffffff' : (isFrozen ? '#64748b' : (isSniper ? '#4b5563' : '#3d4756'));
    const cAccent = isHit ? '#ffffff' : (isFrozen ? '#94a3b8' : (isSniper ? '#e5a00d' : '#ef4444'));
    const cSubAccent = isHit ? '#ffffff' : (isFrozen ? '#cbd5e1' : (isSniper ? '#fef08a' : '#f97316'));
    const cVisor = isFrozen ? '#94a3b8' : ((bot.lockTimer || 0) > 0 ? '#ffffff' : '#ef4444');
    const cGun = '#171b22';
    const cGunTop = '#444e5c';

    const faces = [];
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const toWorld = (lx, ly, lz) => [
      bot.x + lx * cosY - ly * sinY,
      bot.y + lx * sinY + ly * cosY,
      lz
    ];

    /* 1. Ombre portee au sol + faible lueur tactique sous le chassis */
    drawProjectedWorldPoly(
      [
        toWorld(-0.3, -0.28, 0.011),
        toWorld(0.3, -0.28, 0.011),
        toWorld(0.3, 0.28, 0.011),
        toWorld(-0.3, 0.28, 0.011)
      ],
      cam,
      viewport,
      'rgba(5, 7, 10, 0.56)',
      null,
      0,
      zBuffer,
      -0.12
    );

    /* 2. Jambes articulees 2 segments : cuisses blindees + genouilleres lumineuses + jambieres + bottes */
    const legSpecs = [
      { yC: -0.115, swing: stride * 0.11, lift: Math.max(0, stride) * 0.042, kneeBend: Math.max(0, strideCos) * 0.035 },
      { yC: 0.115, swing: -stride * 0.11, lift: Math.max(0, -stride) * 0.042, kneeBend: Math.max(0, -strideCos) * 0.035 }
    ];

    legSpecs.forEach(({ yC, swing, lift, kneeBend }) => {
      const footX = swing * 1.15;
      const kneeX = swing * 0.65 + kneeBend;

      /* Botte large ancree au sol */
      addOrientedTaperedBox3D(
        faces, bot.x, bot.y, lift, yaw,
        footX - 0.085, footX + 0.115, yC - 0.068, yC + 0.068,
        footX - 0.068, footX + 0.085, yC - 0.056, yC + 0.056,
        0.0, 0.068,
        { top: cMid, side: cDark, front: cLight, back: cUnder }, '#111315', 0.9
      );

      /* Jambiere / tibia blinde profile */
      addOrientedTaperedBox3D(
        faces, bot.x, bot.y, lift + 0.065, yaw,
        footX - 0.056, footX + 0.058, yC - 0.052, yC + 0.052,
        kneeX - 0.062, kneeX + 0.068, yC - 0.058, yC + 0.058,
        0.0, 0.155,
        { top: cLight, side: cMid, front: cLight, back: cDark }, '#14181f', 0.9
      );

      /* Genouillere mecanique avec bande d'accent */
      addOrientedBox3D(
        faces, bot.x, bot.y, lift + 0.205, yaw,
        kneeX + 0.03, kneeX + 0.082, yC - 0.052, yC + 0.052, 0.0, 0.058,
        { top: cAccent, side: cDark, front: cAccent, back: cDark }, '#111315', 0.85
      );

      /* Cuisse blindee */
      addOrientedTaperedBox3D(
        faces, bot.x, bot.y, lift + 0.22, yaw,
        kneeX - 0.058, kneeX + 0.062, yC - 0.058, yC + 0.058,
        swing * 0.2 - 0.066, swing * 0.2 + 0.068, yC - 0.064, yC + 0.064,
        0.0, 0.155,
        { top: cLight, side: cDark, front: cMid, back: cUnder }, '#111315', 0.9
      );
    });

    /* 3. Bassin blinde & taille hydraulique articulee */
    const waistZ = 0.365 + breath;
    addOrientedTaperedBox3D(
      faces, bot.x, bot.y, waistZ, yaw,
      -0.11, 0.11, -0.175, 0.175,
      -0.095, 0.095, -0.135, 0.135,
      0.0, 0.08,
      { top: cDark, side: cUnder, front: cDark, back: cUnder }, '#2e3642', 0.95
    );
    /* Colonne hydraulique de taille */
    addOrientedBox3D(
      faces, bot.x, bot.y, waistZ + 0.065, yaw,
      -0.075, 0.075, -0.1, 0.1, 0.0, 0.055,
      { top: cUnder, side: cUnder, front: '#3a4350', back: cUnder }, '#111315', 0.85
    );

    /* 4. Torse blinde multi-couches (trapeze elargi aux epaules + plastron avant + col protecteur) */
    const torsoZ = waistZ + 0.11;
    addOrientedTaperedBox3D(
      faces, bot.x, bot.y, torsoZ, yaw,
      -0.115 + tiltBack, 0.125 + tiltBack, -0.155, 0.155,
      -0.145 + tiltBack, 0.165 + tiltBack, -0.225, 0.225,
      0.0, 0.285,
      { top: cLight, side: cMid, front: cMid, back: cDark }, '#151920', 1.05
    );

    /* Plaque pectorale avant en relief + reacteur central lumineux */
    addOrientedTaperedBox3D(
      faces, bot.x, bot.y, torsoZ + 0.08, yaw,
      0.115 + tiltBack, 0.175 + tiltBack, -0.13, 0.13,
      0.135 + tiltBack, 0.195 + tiltBack, -0.165, 0.165,
      0.0, 0.175,
      { top: cLight, side: cDark, front: cDark, back: cDark }, cAccent, 1.1
    );

    /* Noyau energetique pectoral (cadre sombre + coeur incandescent) */
    faces.push({
      pts: [
        toWorld(0.198 + tiltBack, -0.068, torsoZ + 0.13),
        toWorld(0.198 + tiltBack, 0.068, torsoZ + 0.13),
        toWorld(0.198 + tiltBack, 0.068, torsoZ + 0.225),
        toWorld(0.198 + tiltBack, -0.068, torsoZ + 0.225)
      ],
      fill: '#0a0d12',
      stroke: cAccent,
      lineW: 1.1
    });
    faces.push({
      pts: [
        toWorld(0.203 + tiltBack, -0.04, torsoZ + 0.152),
        toWorld(0.203 + tiltBack, 0.04, torsoZ + 0.152),
        toWorld(0.203 + tiltBack, 0.04, torsoZ + 0.203),
        toWorld(0.203 + tiltBack, -0.04, torsoZ + 0.203)
      ],
      fill: cSubAccent,
      stroke: null,
      lineW: 0
    });

    /* Col blinde (gorget) autour de la base du cou */
    addOrientedTaperedBox3D(
      faces, bot.x, bot.y, torsoZ + 0.275, yaw,
      -0.11 + tiltBack, 0.11 + tiltBack, -0.145, 0.145,
      -0.085 + tiltBack, 0.085 + tiltBack, -0.11, 0.11,
      0.0, 0.042,
      { top: cLight, side: cDark, front: cAccent, back: cDark }, '#111315', 0.9
    );

    /* Pack energetique dorsal + double event lumineux */
    addOrientedTaperedBox3D(
      faces, bot.x, bot.y, torsoZ + 0.05, yaw,
      -0.255 + tiltBack, -0.125 + tiltBack, -0.145, 0.145,
      -0.23 + tiltBack, -0.135 + tiltBack, -0.125, 0.125,
      0.0, 0.22,
      { top: cMid, side: cDark, front: cDark, back: cMid }, '#3c4654', 1
    );
    [-0.065, 0.065].forEach((vy) => {
      faces.push({
        pts: [
          toWorld(-0.252 + tiltBack, vy - 0.025, torsoZ + 0.095),
          toWorld(-0.252 + tiltBack, vy + 0.025, torsoZ + 0.095),
          toWorld(-0.252 + tiltBack, vy + 0.025, torsoZ + 0.21),
          toWorld(-0.252 + tiltBack, vy - 0.025, torsoZ + 0.21)
        ],
        fill: cAccent,
        stroke: null,
        lineW: 0
      });
    });

    /* Ailerons stabilisateurs 3D & antenne longue portee pour les Snipers */
    if (isSniper) {
      [-0.2, 0.2].forEach((wingY) => {
        const side = Math.sign(wingY);
        faces.push({
          pts: [
            toWorld(-0.17 + tiltBack, wingY, torsoZ + 0.17),
            toWorld(-0.37 + tiltBack, wingY + side * 0.18, torsoZ + 0.48),
            toWorld(-0.28 + tiltBack, wingY + side * 0.14, torsoZ + 0.08),
            toWorld(-0.15 + tiltBack, wingY, torsoZ + 0.07)
          ],
          fill: cDark,
          stroke: cAccent,
          lineW: 1.25
        });
      });
      /* Antenne de telemetrie dorsale */
      addOrientedBox3D(
        faces, bot.x, bot.y, torsoZ + 0.27, yaw,
        -0.21 + tiltBack, -0.18 + tiltBack, -0.11, -0.08, 0.0, 0.26,
        { top: cAccent, side: '#64748b', front: '#64748b', back: '#475569' }, '#111315', 0.8
      );
    }

    /* 5. Epaulieres blindees inclinees (pauldrons) + bras gauche articule avec bouclier tactique */
    [-1, 1].forEach((side) => {
      const yIn = side * 0.215;
      const yOut = side * 0.335;
      const yMin = Math.min(yIn, yOut);
      const yMax = Math.max(yIn, yOut);
      addOrientedTaperedBox3D(
        faces, bot.x, bot.y, torsoZ + 0.16, yaw,
        -0.125 + tiltBack, 0.135 + tiltBack, yMin, yMax,
        -0.095 + tiltBack, 0.105 + tiltBack, side < 0 ? yMin + 0.025 : yMin, side < 0 ? yMax : yMax - 0.025,
        0.0, 0.145,
        { top: cAccent, side: cMid, front: cLight, back: cDark }, '#111315', 1.05
      );
    });

    /* Bras gauche (bicep + avant-bras balance en opposition aux jambes + plaque bouclier) */
    const leftArmSwing = -stride * 0.08;
    addOrientedBox3D(
      faces, bot.x, bot.y, torsoZ + 0.02, yaw,
      -0.055 + tiltBack + leftArmSwing * 0.4, 0.055 + tiltBack + leftArmSwing * 0.4, -0.31, -0.225, 0.0, 0.15,
      { top: cMid, side: cDark, front: cMid, back: cUnder }, '#111315', 0.9
    );
    addOrientedBox3D(
      faces, bot.x, bot.y, torsoZ - 0.06, yaw,
      -0.04 + tiltBack + leftArmSwing, 0.14 + tiltBack + leftArmSwing, -0.325, -0.225, 0.0, 0.1,
      { top: cLight, side: cMid, front: cAccent, back: cDark }, '#111315', 0.95
    );

    /* 6. Bras droit + Fusil Laser Twin-Rail 3D haute precision (recul au tir) */
    addOrientedBox3D(
      faces, bot.x, bot.y, torsoZ + 0.04, yaw,
      -0.05 + tiltBack, 0.06 + tiltBack, 0.225, 0.31, 0.0, 0.13,
      { top: cMid, side: cDark, front: cMid, back: cUnder }, '#111315', 0.9
    );

    const barrelLen = isSniper ? 0.64 : 0.44;
    const gunZ = torsoZ + 0.08;
    const gx0 = 0.02 + tiltBack + gunKick;

    /* Culasse & corps principal du fusil */
    addOrientedBox3D(
      faces, bot.x, bot.y, gunZ, yaw,
      gx0, gx0 + 0.24, 0.2, 0.31, -0.055, 0.065,
      { top: cGunTop, side: cGun, front: cGunTop, back: cGun }, '#4b5563', 0.95
    );
    /* Canon double rail superieur + noyau energetique */
    addOrientedBox3D(
      faces, bot.x, bot.y, gunZ + 0.015, yaw,
      gx0 + 0.22, gx0 + barrelLen, 0.225, 0.285, 0.0, 0.045,
      { top: cGunTop, side: cGun, front: cVisor, back: cGun }, '#374151', 0.9
    );
    addOrientedBox3D(
      faces, bot.x, bot.y, gunZ - 0.032, yaw,
      gx0 + 0.22, gx0 + barrelLen - 0.06, 0.23, 0.28, 0.0, 0.032,
      { top: cAccent, side: cAccent, front: cVisor, back: cGun }, '#111315', 0.8
    );
    /* Lunette de visee superieure (plus longue sur les Snipers) */
    addOrientedBox3D(
      faces, bot.x, bot.y, gunZ + 0.065, yaw,
      gx0 + 0.06, gx0 + (isSniper ? 0.36 : 0.2), 0.235, 0.275, 0.0, 0.048,
      { top: '#525d6d', side: '#1f242c', front: cVisor, back: '#111315' }, '#111315', 0.85
    );

    /* 7. Casque tactique angulaire 3D pivotant + crete + oreillettes + visiere scanner */
    const headYaw = yaw + (bot.headScan || 0);
    const headZ = torsoZ + 0.315;
    const headCx = bot.x + tiltBack * cosY;
    const headCy = bot.y + tiltBack * sinY;

    /* Tige de cou articulee */
    addOrientedBox3D(
      faces, headCx, headCy, headZ - 0.025, headYaw,
      -0.05, 0.05, -0.055, 0.055, 0.0, 0.04,
      { top: cUnder, side: cUnder, front: cUnder, back: cUnder }, '#111315', 0.8
    );

    /* Calotte du casque biseautee */
    addOrientedTaperedBox3D(
      faces, headCx, headCy, headZ, headYaw,
      -0.125, 0.145, -0.13, 0.13,
      -0.105, 0.115, -0.1, 0.1,
      0.0, 0.2,
      { top: cLight, side: cDark, front: cMid, back: cDark }, cAccent, 1.15
    );

    /* Crete centrale superieure + capteurs lateraux */
    addOrientedBox3D(
      faces, headCx, headCy, headZ + 0.195, headYaw,
      -0.095, 0.095, -0.032, 0.032, 0.0, 0.038,
      { top: cAccent, side: cDark, front: cAccent, back: cDark }, '#111315', 0.85
    );
    [-0.142, 0.12].forEach((earY) => {
      addOrientedBox3D(
        faces, headCx, headCy, headZ + 0.055, headYaw,
        -0.045, 0.045, earY, earY + 0.024, 0.0, 0.08,
        { top: cAccent, side: cLight, front: cDark, back: cDark }, '#111315', 0.8
      );
    });

    /* Visiere optique encastree + scanner lumineux */
    const hCos = Math.cos(headYaw);
    const hSin = Math.sin(headYaw);
    const toHeadW = (lx, ly, lz) => [
      headCx + lx * hCos - ly * hSin,
      headCy + lx * hSin + ly * hCos,
      headZ + lz
    ];
    faces.push({
      pts: [toHeadW(0.14, -0.098, 0.068), toHeadW(0.14, 0.098, 0.068), toHeadW(0.132, 0.088, 0.132), toHeadW(0.132, -0.088, 0.132)],
      fill: '#06080b',
      stroke: cAccent,
      lineW: 0.9
    });

    if (isSniper) {
      /* Double optique de precision luminescente */
      [-0.046, 0.046].forEach((eyeY) => {
        faces.push({
          pts: [
            toHeadW(0.144, eyeY - 0.024, 0.082),
            toHeadW(0.144, eyeY + 0.024, 0.082),
            toHeadW(0.139, eyeY + 0.024, 0.12),
            toHeadW(0.139, eyeY - 0.024, 0.12)
          ],
          fill: cVisor,
          stroke: null,
          lineW: 0
        });
      });
    } else {
      const scanShift = Math.sin(now * 5.6 + bot.y) * 0.044;
      faces.push({
        pts: [
          toHeadW(0.144, scanShift - 0.042, 0.082),
          toHeadW(0.144, scanShift + 0.042, 0.082),
          toHeadW(0.139, scanShift + 0.042, 0.118),
          toHeadW(0.139, scanShift - 0.042, 0.118)
        ],
        fill: cVisor,
        stroke: null,
        lineW: 0
      });
    }

    /* Tri Painter's Algorithm de toutes les faces 3D du robot */
    faces.forEach((f) => {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      f.pts.forEach(([x, y, z]) => {
        sx += x;
        sy += y;
        sz += z;
      });
      const n = f.pts.length;
      f.distSq = Math.pow(sx / n - cam.x, 2) + Math.pow(sy / n - cam.y, 2) + Math.pow(sz / n - viewport.camEyeZ, 2);
    });
    faces.sort((a, b) => b.distSq - a.distSq);

    faces.forEach((f) => {
      drawProjectedWorldPoly(f.pts, cam, viewport, f.fill, f.stroke, f.lineW, zBuffer, -0.14);
    });

    /* 8. Effets lumineux de bouche de canon (verrouillage Sniper ou flash de tir) */
    const muzzleW = toWorld(gx0 + barrelLen + 0.02, 0.255, gunZ + 0.02);
    const muzzleCam = toCameraSpace(muzzleW[0], muzzleW[1], muzzleW[2], cam);
    if (muzzleCam.depth > 0.25) {
      const mp = projectCamPoint(muzzleCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
      const col = clamp(Math.floor((mp.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
      if (muzzleCam.depth <= zBuffer[col] + 0.18) {
        if ((bot.lockTimer || 0) > 0) {
          vctx.save();
          vctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          vctx.lineWidth = 1.8;
          vctx.beginPath();
          vctx.moveTo(mp.x, mp.y);
          vctx.lineTo(viewport.vx + viewport.vw / 2, viewport.vy + viewport.vh * 0.62);
          vctx.stroke();
          vctx.restore();
        }
        if ((bot.muzzleFlash || 0) > 0 || (bot.lockTimer || 0) > 0) {
          const rFlash = clamp((viewport.projHeightScale / muzzleCam.depth) * 0.13, 4, 26);
          const flashG = vctx.createRadialGradient(mp.x, mp.y, 1, mp.x, mp.y, rFlash);
          flashG.addColorStop(0, '#ffffff');
          flashG.addColorStop(0.42, 'rgba(239, 68, 68, 0.9)');
          flashG.addColorStop(1, 'rgba(239, 68, 68, 0)');
          vctx.fillStyle = flashG;
          vctx.beginPath();
          vctx.arc(mp.x, mp.y, rFlash, 0, Math.PI * 2);
          vctx.fill();
        }
      }
    }

    /* 9. Barre de vie tactique au-dessus du casque */
    const hpCam = toCameraSpace(bot.x, bot.y, headZ + 0.3, cam);
    if (hpCam.depth > 0.3 && hpCam.depth < 12.5) {
      const hpPt = projectCamPoint(hpCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
      const col = clamp(Math.floor((hpPt.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
      if (hpCam.depth <= zBuffer[col] + 0.2) {
        const bw = clamp((viewport.projHeightScale / hpCam.depth) * 0.44, 24, 72);
        vctx.fillStyle = 'rgba(13, 16, 20, 0.86)';
        vctx.fillRect(hpPt.x - bw / 2, hpPt.y - 3, bw, 5);
        vctx.fillStyle = cAccent;
        vctx.fillRect(hpPt.x - bw / 2 + 1, hpPt.y - 2, (bw - 2) * clamp(bot.hp / (bot.maxHp || 2), 0, 1), 3);
      }
    }
  }

  /* Rendu 3D des debris de mur en chute libre & ondes de souffle de breche */
  function drawWallDestructionFX(cam, viewport, zBuffer) {
    /* 1. Ondes de souffle & nuages de poussiere a l'endroit du mur brise */
    gameState.wallBlasts.forEach((b) => {
      if (b.floor !== cam.floor) return;
      const t = clamp(b.life / b.maxLife, 0, 1);
      const expand = 1 - t;

      /* Onde de choc circulaire au sol */
      const ringR = 0.16 + expand * 0.82;
      const ringPts = [];
      for (let k = 0; k < 10; k += 1) {
        const a = (Math.PI * 2 * k) / 10;
        ringPts.push([b.x + Math.cos(a) * ringR, b.y + Math.sin(a) * ringR, 0.035]);
      }
      drawProjectedWorldPoly(
        ringPts,
        cam,
        viewport,
        `rgba(229, 160, 13, ${(t * 0.22).toFixed(2)})`,
        `rgba(254, 240, 138, ${(t * 0.72).toFixed(2)})`,
        1.8,
        zBuffer,
        -0.16
      );

      /* Flash lumineux d'ouverture dans les premieres 200ms */
      if (expand < 0.24) {
        const centerCam = toCameraSpace(b.x, b.y, 0.5, cam);
        if (centerCam.depth > 0.25 && centerCam.depth < 14) {
          const sp = projectCamPoint(centerCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
          const col = clamp(Math.floor((sp.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
          if (centerCam.depth <= zBuffer[col] + 0.24) {
            const flashAlpha = (1 - expand / 0.24) * 0.85;
            const rFlash = clamp((viewport.projHeightScale / centerCam.depth) * 0.55, 16, 150);
            const g = vctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, rFlash);
            g.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha.toFixed(2)})`);
            g.addColorStop(0.45, `rgba(229, 160, 13, ${(flashAlpha * 0.7).toFixed(2)})`);
            g.addColorStop(1, 'rgba(229, 160, 13, 0)');
            vctx.fillStyle = g;
            vctx.beginPath();
            vctx.arc(sp.x, sp.y, rFlash, 0, Math.PI * 2);
            vctx.fill();
          }
        }
      }

      /* Volutes de poussiere montantes */
      b.puffs.forEach((pf) => {
        const pCam = toCameraSpace(b.x + pf.ox, b.y + pf.oy, pf.z, cam);
        if (pCam.depth <= 0.22 || pCam.depth > 14) return;
        const sp = projectCamPoint(pCam, viewport.vx, viewport.vy, viewport.vw, viewport.vh, viewport.tanHalfFov, viewport.projHeightScale, viewport.camEyeZ, viewport.pitchOffset || 0);
        const col = clamp(Math.floor((sp.x - viewport.vx) / viewport.stripW), 0, viewport.numRays - 1);
        if (pCam.depth > zBuffer[col] + 0.22) return;
        const r = clamp((viewport.projHeightScale / pCam.depth) * pf.radius, 5, 68);
        const pAlpha = clamp(t * 0.38, 0, 0.38);
        const pg = vctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, r);
        pg.addColorStop(0, `rgba(186, 140, 74, ${pAlpha.toFixed(2)})`);
        pg.addColorStop(1, 'rgba(92, 68, 42, 0)');
        vctx.fillStyle = pg;
        vctx.beginPath();
        vctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        vctx.fill();
      });
    });

    /* 2. Blocs de gravats 3D en rotation qui rebondissent sur le sol */
    const floorDebris = gameState.wallDebris
      .filter((d) => d.floor === cam.floor)
      .sort((a, b) => Math.hypot(b.x - cam.x, b.y - cam.y) - Math.hypot(a.x - cam.x, a.y - cam.y));

    const cosA = Math.cos(cam.angle);
    const sinA = Math.sin(cam.angle);
    const rightX = -sinA;
    const rightY = cosA;

    floorDebris.forEach((d) => {
      const cR = Math.cos(d.rot);
      const sR = Math.sin(d.rot);
      const hw = d.sizeW;
      const hh = d.sizeH;

      const corner = (ux, uz) => {
        const rx = ux * cR - uz * sR;
        const rz = ux * sR + uz * cR;
        return [d.x + rightX * rx, d.y + rightY * rx, clamp(d.z + rz, 0.01, 1.05)];
      };

      drawProjectedWorldPoly(
        [corner(-hw, -hh), corner(hw, -hh), corner(hw, hh), corner(-hw, hh)],
        cam,
        viewport,
        d.color,
        d.edgeColor,
        1,
        zBuffer,
        -0.14
      );
    });
  }

  function render3DViewport(cam, vx, vy, vw, vh, world) {
    const floorGrid = world.floors[cam.floor];
    const theme = FLOOR_THEMES[cam.floor] || FLOOR_THEMES[0];
    const sonarActive = cam.sonar > 0 || (cam.effects && cam.effects.sonar > 0);
    const halfH = vh / 2;
    const dynamicFovDeg = clamp(gameState.fovDeg + (cam.dashFovKick || 0), 75, 118);
    const fovRad = (dynamicFovDeg * Math.PI) / 180;
    const tanHalfFov = Math.tan(fovRad / 2);
    const projHeightScale = (vw * 0.56) / tanHalfFov;
    const camEyeZ = clamp(typeof cam.eyeZ === 'number' ? cam.eyeZ : 0.5, 0.14, 0.86);

    const shakeAmp = (cam.shake || 0) * 14;
    const shakeOffX = shakeAmp > 0.1 ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeOffY = shakeAmp > 0.1 ? (Math.random() - 0.5) * shakeAmp : 0;
    const walkSwayX = cam.walkSwayX || 0;
    const pitchOffset = (cam.pitchKick || 0) + (cam.stairPitch || 0);
    const camRoll = cam.camRoll || 0;
    const horizonY = vy + halfH + pitchOffset;

    vctx.save();
    vctx.beginPath();
    vctx.rect(vx, vy, vw, vh);
    vctx.clip();

    /* Legere rotation de camera (roulis marche/strafe/impact) + shake + balancier */
    if (Math.abs(camRoll) > 0.0005 || Math.abs(shakeOffX) > 0.05 || Math.abs(walkSwayX) > 0.05) {
      const midX = vx + vw / 2;
      const midY = vy + vh / 2;
      vctx.translate(midX + shakeOffX + walkSwayX, midY + shakeOffY);
      if (Math.abs(camRoll) > 0.0005) {
        vctx.rotate(camRoll);
        vctx.scale(1.035, 1.035);
      }
      vctx.translate(-midX, -midY);
    }

    /* Ciel / Plafond adapte a chacun des 4 etages */
    const ceilH = Math.max(20, horizonY - vy);
    const ceilGrad = vctx.createLinearGradient(0, vy - 28, 0, horizonY);
    ceilGrad.addColorStop(0, theme.ceilTop);
    ceilGrad.addColorStop(1, cam.floor === TOP_FLOOR && world.telemetry.groundTemp >= 66 ? '#471e15' : theme.ceilBot);
    vctx.fillStyle = ceilGrad;
    vctx.fillRect(vx - 30, vy - 30, vw + 60, ceilH + 34);

    /* Ciel etoile naissant visible depuis le NIV 3 (toit heliport ouvert) */
    if (cam.floor === TOP_FLOOR && gameState.roofStars.length > 0) {
      gameState.roofStars.forEach((st) => {
        let relAz = st.azimuth - cam.angle;
        while (relAz < -Math.PI) relAz += Math.PI * 2;
        while (relAz > Math.PI) relAz -= Math.PI * 2;
        if (Math.abs(relAz) > fovRad * 0.62) return;
        const sx = vx + vw * (0.5 + relAz / fovRad);
        const sy = horizonY - ceilH * st.elevation;
        vctx.fillStyle = `rgba(246, 236, 216, ${(st.alpha * 0.65).toFixed(2)})`;
        vctx.fillRect(sx, sy, st.size, st.size);
      });
    }

    /* Halo d'eclairage plafond interieur (NIV 0 a NIV 2) pour accentuer la profondeur */
    if (cam.floor < TOP_FLOOR) {
      const ceilGlow = vctx.createRadialGradient(vx + vw / 2, vy + ceilH * 0.45, 10, vx + vw / 2, vy + ceilH * 0.45, vw * 0.52);
      ceilGlow.addColorStop(0, theme.lightCol);
      ceilGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      vctx.fillStyle = ceilGlow;
      vctx.fillRect(vx - 30, vy - 30, vw + 60, ceilH + 34);
    }

    /* Sol texturé avec reflet subtil de lampe frontale + lignes de perspective */
    const floorGrad = vctx.createLinearGradient(0, horizonY, 0, vy + vh + 30);
    floorGrad.addColorStop(0, theme.floorTop);
    floorGrad.addColorStop(0.45, theme.floorBot);
    floorGrad.addColorStop(1, '#101317');
    vctx.fillStyle = floorGrad;
    vctx.fillRect(vx - 30, horizonY, vw + 60, vh - ceilH + 40);

    const floorLamp = vctx.createRadialGradient(vx + vw / 2, vy + vh * 0.78 + pitchOffset * 0.5, 12, vx + vw / 2, vy + vh * 0.78 + pitchOffset * 0.5, vw * 0.48);
    floorLamp.addColorStop(0, theme.lightCol);
    floorLamp.addColorStop(1, 'rgba(0, 0, 0, 0)');
    vctx.fillStyle = floorLamp;
    vctx.fillRect(vx - 30, horizonY, vw + 60, vh - ceilH + 40);

    /* Bandes horizontales subtiles de dallage au sol calees sur la profondeur */
    vctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    vctx.lineWidth = 1;
    for (let rowD = 1.2; rowD <= 7.5; rowD += 0.9) {
      const sy = horizonY + (camEyeZ * projHeightScale) / rowD;
      if (sy > horizonY + 4 && sy < vy + vh + 24) {
        vctx.beginPath();
        vctx.moveTo(vx - 24, sy);
        vctx.lineTo(vx + vw + 24, sy);
        vctx.stroke();
      }
    }

    /* Raycasting ultra-detaille 256x256 (2 variantes par etage) + ombrage directionnel */
    const stripW = 2;
    const numRays = Math.ceil(vw / stripW);
    const zBuffer = new Float32Array(numRays);
    const solidVariants = TEXTURES.solid[cam.floor] || TEXTURES.solid[0];

    for (let i = 0; i < numRays; i += 1) {
      const camX = (2 * i) / numRays - 1;
      const rayAngle = cam.angle + Math.atan(camX * tanHalfFov);
      const hit = castWallRay(floorGrid, cam.x, cam.y, rayAngle);
      const perpDist = hit.dist * Math.cos(rayAngle - cam.angle);
      zBuffer[i] = perpDist;

      const safeDist = Math.max(0.12, perpDist);
      const wallTop = horizonY + ((camEyeZ - 1.0) * projHeightScale) / safeDist;
      const wallBot = horizonY + (camEyeZ * projHeightScale) / safeDist;
      const lineH = wallBot - wallTop;
      const colX = vx + i * stripW;
      const texX = clamp(Math.floor(hit.u * TEX_SIZE), 0, TEX_SIZE - 1);

      let tex = solidVariants[(hit.mapX + hit.mapY) & 1] || solidVariants[0];
      if (hit.tile === TILE.BREAKABLE) {
        const hpKey = `${cam.floor},${hit.mapX},${hit.mapY}`;
        const damaged = (world.wallHp[hpKey] || 2) === 1;
        tex = damaged ? TEXTURES.breakableDamaged : TEXTURES.breakableIntact;
      }

      if (tex) {
        vctx.drawImage(tex, texX, 0, 1, TEX_SIZE, colX, wallTop, stripW + 0.5, lineH);
      }

      /* Voile d'ombrage distance + face laterale (et surbrillance sonar sur murs destructibles) */
      const fogAlpha = clamp((perpDist / 13.8) * 0.8 + (hit.side === 1 ? 0.17 : 0), 0, 0.86);
      if (hit.tile === TILE.BREAKABLE && sonarActive) {
        vctx.fillStyle = `rgba(229, 160, 13, ${(0.34 * (1 - fogAlpha * 0.6)).toFixed(2)})`;
        vctx.fillRect(colX, wallTop, stripW + 0.5, lineH);
      } else if (fogAlpha > 0.02) {
        vctx.fillStyle = `rgba(11, 13, 16, ${fogAlpha.toFixed(2)})`;
        vctx.fillRect(colX, wallTop, stripW + 0.5, lineH);
      }
    }

    const viewport = {
      vx,
      vy,
      vw,
      vh,
      tanHalfFov,
      projHeightScale,
      stripW,
      numRays,
      camEyeZ,
      pitchOffset,
      stairOrientations: world.stairOrientations || gameState.stairOrientations
    };

    const activeGuidance = gameState.guidanceEnabled ? getGuidanceForCamera(cam, world.floors) : null;

    /* 0. Chevrons de guidage GPS au sol */
    if (activeGuidance) {
      drawFloorGuidanceChevrons(activeGuidance, cam, viewport, zBuffer);
    }

    /* 1. Plaques de pression au sol (zero obstruction visuelle) */
    const floorPlates = world.plates
      .filter((p) => p.floor === cam.floor)
      .sort((a, b) => Math.hypot(b.x + 0.5 - cam.x, b.y + 0.5 - cam.y) - Math.hypot(a.x + 0.5 - cam.x, a.y + 0.5 - cam.y));

    floorPlates.forEach((plate) => {
      drawFloorPressurePlate(plate, cam, viewport, zBuffer, sonarActive);
    });

    /* 2. Escaliers 3D montants et descendants de l'etage */
    const floorStairs = [];
    STAIR_LINKS.forEach((link) => {
      if (link.fromFloor === cam.floor) {
        floorStairs.push({ x: link.x, y: link.y, goingUp: true, targetFloor: link.toFloor });
      } else if (link.toFloor === cam.floor) {
        floorStairs.push({ x: link.x, y: link.y, goingUp: false, targetFloor: link.fromFloor });
      }
    });
    floorStairs.sort((a, b) => Math.hypot(b.x + 0.5 - cam.x, b.y + 0.5 - cam.y) - Math.hypot(a.x + 0.5 - cam.x, a.y + 0.5 - cam.y));
    floorStairs.forEach((st) => draw3DStaircase(st, cam, viewport, zBuffer));

    /* 3. Portail H de sortie (uniquement au dernier etage NIV 3) */
    if (cam.floor === TOP_FLOOR) {
      drawPortalH(cam, viewport, zBuffer);
    }

    /* 3b. Explosions & debris 3D de murs brises */
    if (!world.isRemote) {
      drawWallDestructionFX(cam, viewport, zBuffer);
    }

    /* 3c. Robots ennemis en vraie 3D tries du plus loin au plus proche */
    const floorBots = world.bots
      .filter((b) => b.respawnTimer <= 0 && b.floor === cam.floor)
      .sort((a, b) => Math.hypot(b.x - cam.x, b.y - cam.y) - Math.hypot(a.x - cam.x, a.y - cam.y));
    floorBots.forEach((bot) => {
      drawEnemyBot3DMesh(bot, cam, viewport, zBuffer);
    });

    /* 4. Entites dynamiques (Autre joueur, Lasers, Etincelles) */
    const sprites = [];
    world.players.forEach((other) => {
      if (other.id === cam.id || other.floor !== cam.floor) return;
      sprites.push({ kind: 'player', x: other.x, y: other.y, color: other.color });
    });
    world.lasers.forEach((bolt) => {
      if (bolt.floor !== cam.floor) return;
      sprites.push({ kind: 'laser', x: bolt.x, y: bolt.y, color: bolt.color, pierce: bolt.pierce });
    });
    world.sparks.forEach((sp) => {
      if (sp.floor !== cam.floor) return;
      sprites.push({ kind: 'spark', x: sp.x, y: sp.y, z: sp.z, color: sp.color });
    });

    sprites.forEach((sp) => {
      sp.dist = Math.hypot(sp.x - cam.x, sp.y - cam.y);
    });
    sprites.sort((a, b) => b.dist - a.dist);

    sprites.forEach((sp) => {
      if (sp.dist < 0.18 || sp.dist > 16) return;
      const dx = sp.x - cam.x;
      const dy = sp.y - cam.y;
      let relAngle = Math.atan2(dy, dx) - cam.angle;
      while (relAngle < -Math.PI) relAngle += Math.PI * 2;
      while (relAngle > Math.PI) relAngle -= Math.PI * 2;
      if (Math.abs(relAngle) > fovRad * 0.68) return;

      const perpDist = sp.dist * Math.cos(relAngle);
      if (perpDist <= 0.14) return;

      const screenX = vx + (0.5 + Math.tan(relAngle) / (2 * tanHalfFov)) * vw;
      const rayIdx = clamp(Math.floor((screenX - vx) / stripW), 0, numRays - 1);
      if (perpDist > zBuffer[rayIdx] + 0.16) return;

      const size = Math.min(vh * 1.4, projHeightScale / perpDist);
      const centerY = horizonY + ((camEyeZ - 0.5) * projHeightScale) / perpDist;

      if (sp.kind === 'player') {
        const w = size * 0.28;
        const h = size * 0.6;
        vctx.fillStyle = sp.color;
        vctx.fillRect(screenX - w / 2, centerY - h * 0.3, w, h * 0.6);
        vctx.beginPath();
        vctx.arc(screenX, centerY - h * 0.42, w * 0.42, 0, Math.PI * 2);
        vctx.fill();
      } else if (sp.kind === 'laser') {
        const r = Math.max(2.6, size * (sp.pierce ? 0.1 : 0.068));
        const halo = vctx.createRadialGradient(screenX, centerY, r * 0.2, screenX, centerY, r * 2.2);
        halo.addColorStop(0, '#ffffff');
        halo.addColorStop(0.42, sp.color);
        halo.addColorStop(1, 'rgba(229, 160, 13, 0)');
        vctx.fillStyle = halo;
        vctx.beginPath();
        vctx.arc(screenX, centerY, r * 2.2, 0, Math.PI * 2);
        vctx.fill();
      } else if (sp.kind === 'spark') {
        const r = Math.max(1.5, size * 0.024);
        const sy = horizonY + ((camEyeZ - sp.z) * projHeightScale) / perpDist;
        vctx.fillStyle = sp.color;
        vctx.fillRect(screenX - r / 2, sy - r / 2, r, r);
      }
    });

    /* Viseur tactique central */
    const cx = vx + vw / 2;
    const cy = vy + vh / 2;
    vctx.strokeStyle = 'rgba(229, 160, 13, 0.9)';
    vctx.lineWidth = 1.5;
    vctx.beginPath();
    vctx.moveTo(cx - 9, cy);
    vctx.lineTo(cx - 3, cy);
    vctx.moveTo(cx + 3, cy);
    vctx.lineTo(cx + 9, cy);
    vctx.moveTo(cx, cy - 9);
    vctx.lineTo(cx, cy - 3);
    vctx.moveTo(cx, cy + 3);
    vctx.lineTo(cx, cy + 9);
    vctx.stroke();

    /* Hitmarker dynamique sur le viseur (ambre sur touche, double-rouge sur elimination) */
    if ((cam.hitmarkerTimer || 0) > 0) {
      const hmCol = cam.hitmarkerKill ? '#ef4444' : '#e5a00d';
      const spread = cam.hitmarkerKill ? 15 : 11;
      const inner = 5;
      vctx.strokeStyle = hmCol;
      vctx.lineWidth = cam.hitmarkerKill ? 2.5 : 2;
      vctx.beginPath();
      vctx.moveTo(cx - spread, cy - spread);
      vctx.lineTo(cx - inner, cy - inner);
      vctx.moveTo(cx + spread, cy - spread);
      vctx.lineTo(cx + inner, cy - inner);
      vctx.moveTo(cx - spread, cy + spread);
      vctx.lineTo(cx - inner, cy + inner);
      vctx.moveTo(cx + spread, cy + spread);
      vctx.lineTo(cx + inner, cy + inner);
      vctx.stroke();
    }

    /* Lignes de vitesse peripheriques pendant un Dash tactique */
    if ((cam.dashTimer || 0) > 0) {
      vctx.save();
      vctx.strokeStyle = 'rgba(229, 160, 13, 0.42)';
      vctx.lineWidth = 1.6;
      for (let l = 0; l < 12; l += 1) {
        const ang = (Math.PI * 2 * l) / 12;
        const r1 = Math.min(vw, vh) * 0.34;
        const r2 = Math.max(vw, vh) * 0.65;
        vctx.beginPath();
        vctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.78);
        vctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2 * 0.78);
        vctx.stroke();
      }
      vctx.restore();
    }

    drawRedesignedLaserWeapon(cam, vx, vy, vw, vh);

    /* Vignette de feedback bord d'ecran (degats rouge / bouclier vert / combo ambre) */
    const drawEdgeFlash = (alpha, rgb) => {
      if (alpha <= 0.02) return;
      const vig = vctx.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.28, cx, cy, Math.max(vw, vh) * 0.72);
      vig.addColorStop(0, `rgba(${rgb}, 0)`);
      vig.addColorStop(1, `rgba(${rgb}, ${(alpha * 0.48).toFixed(2)})`);
      vctx.fillStyle = vig;
      vctx.fillRect(vx - 16, vy - 16, vw + 32, vh + 32);
    };
    const lowHpPulse = (typeof cam.hp === 'number' && cam.hp <= 30 && !cam.downed)
      ? 0.35 + 0.25 * Math.sin(performance.now() * 0.012)
      : 0;
    const heatPulse = (world.telemetry && world.telemetry.groundTemp >= 69.5)
      ? 0.28 + 0.16 * Math.sin(performance.now() * 0.009)
      : 0;
    drawEdgeFlash(Math.max(cam.damageFlash || 0, lowHpPulse), '239, 68, 68');
    if (heatPulse > 0.05) {
      drawEdgeFlash(heatPulse, '245, 158, 11');
    }
    drawEdgeFlash(cam.shieldFlash || 0, '34, 197, 94');
    drawEdgeFlash(cam.comboFlash || 0, '229, 160, 13');

    if (cam.downed) {
      vctx.fillStyle = 'rgba(20, 6, 8, 0.72)';
      vctx.fillRect(vx - 16, vy - 16, vw + 32, vh + 32);
      vctx.fillStyle = '#ef4444';
      vctx.font = 'bold 18px ui-monospace, Consolas, monospace';
      vctx.textAlign = 'center';
      vctx.textBaseline = 'middle';
      vctx.fillText('COMBINAISON HORS SERVICE', cx, cy);
    }

    /* Voile fluide de changement d'etage dans la cage d'escalier (zero artefact visuel) */
    if ((cam.stairFade || 0) > 0.01) {
      vctx.fillStyle = `rgba(11, 13, 16, ${clamp(cam.stairFade, 0, 0.94).toFixed(3)})`;
      vctx.fillRect(vx - 30, vy - 30, vw + 60, vh + 60);
    }

    /* Popups flottants de score & combos pour J1 */
    if (!world.isRemote && cam.id === 'p1' && gameState.floatingPopups.length > 0) {
      vctx.save();
      vctx.font = 'bold 13px ui-monospace, Consolas, monospace';
      vctx.textAlign = 'center';
      vctx.textBaseline = 'middle';
      gameState.floatingPopups.forEach((pop, idx) => {
        const a = clamp(pop.life / pop.maxLife, 0, 1);
        vctx.globalAlpha = a;
        vctx.fillStyle = '#111315';
        vctx.fillText(pop.text, cx + 1, cy - 34 + pop.offsetY - idx * 18 + 1);
        vctx.fillStyle = pop.color;
        vctx.fillText(pop.text, cx, cy - 34 + pop.offsetY - idx * 18);
      });
      vctx.restore();
    }

    if (activeGuidance) {
      draw3DGuidanceCompass(vx, vy, vw, activeGuidance);
    }

    if (world.players.length === 2) {
      vctx.fillStyle = 'rgba(17, 19, 21, 0.78)';
      vctx.fillRect(vx + 10, vy + 62, 124, 22);
      vctx.strokeStyle = cam.color || '#e5a00d';
      vctx.lineWidth = 1;
      vctx.strokeRect(vx + 10, vy + 62, 124, 22);
      vctx.fillStyle = '#e6ebf1';
      vctx.font = 'bold 11px ui-monospace, Consolas, monospace';
      vctx.textAlign = 'left';
      vctx.textBaseline = 'middle';
      vctx.fillText(`${cam.name} · NIV ${cam.floor}`, vx + 16, vy + 73);
    }

    vctx.restore();
  }

  /* Helpers 3D pour assembler un vrai Rover QrX16 6x6 avec tri de profondeur (Painter's Algorithm) */
  function addRoverBoxFaces(faces, x0, x1, y0, y1, z0, z1, palette, stroke = '#2e343b', lineW = 1.2) {
    const cols = typeof palette === 'string'
      ? { top: palette, side: palette, front: palette, back: palette }
      : palette;

    const defs = [
      { pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], fill: cols.top },
      { pts: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], fill: cols.side },
      { pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], fill: cols.side },
      { pts: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], fill: cols.back },
      { pts: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], fill: cols.front }
    ];

    defs.forEach((f) => {
      faces.push({ pts: f.pts, fill: f.fill, stroke, lineW });
    });
  }

  function addRoverWheel(faces, cx, cy, wheelRadius, wheelWidth) {
    const segs = 8;
    const yIn = cy - wheelWidth / 2;
    const yOut = cy + wheelWidth / 2;
    const outerSide = [];
    const innerSide = [];
    const rimOuter = [];
    const rimInner = [];
    const rimR = wheelRadius * 0.52;

    for (let i = 0; i < segs; i += 1) {
      const a0 = (Math.PI * 2 * i) / segs;
      const a1 = (Math.PI * 2 * (i + 1)) / segs;
      const x0 = cx + Math.cos(a0) * wheelRadius;
      const z0 = wheelRadius + Math.sin(a0) * wheelRadius;
      const x1 = cx + Math.cos(a1) * wheelRadius;
      const z1 = wheelRadius + Math.sin(a1) * wheelRadius;

      outerSide.push([x0, yOut, z0]);
      innerSide.push([x0, yIn, z0]);
      rimOuter.push([cx + Math.cos(a0) * rimR, yOut + 0.015, wheelRadius + Math.sin(a0) * rimR]);
      rimInner.push([cx + Math.cos(a0) * rimR, yIn - 0.015, wheelRadius + Math.sin(a0) * rimR]);

      /* Bande de roulement crantee du pneu */
      faces.push({
        pts: [[x0, yIn, z0], [x0, yOut, z0], [x1, yOut, z1], [x1, yIn, z1]],
        fill: i % 2 === 0 ? '#111315' : '#181c21',
        stroke: '#2b3138',
        lineW: 1
      });
    }

    /* Flancs du pneu + jantes metalliques ambre */
    faces.push({ pts: outerSide, fill: '#15181c', stroke: '#2e343b', lineW: 1.2 });
    faces.push({ pts: innerSide, fill: '#15181c', stroke: '#2e343b', lineW: 1.2 });
    faces.push({ pts: rimOuter, fill: '#2a3038', stroke: '#e5a00d', lineW: 1.4 });
    faces.push({ pts: rimInner, fill: '#2a3038', stroke: '#e5a00d', lineW: 1.4 });
  }

  function drawDetailed3DRover(vx0, vy0, cam, viewport) {
    /* Ombre portee au sol sous le chassis */
    drawProjectedWorldPoly(
      [[vx0 - 2.15, vy0 - 1.38, 0.01], [vx0 + 2.2, vy0 - 1.38, 0.01], [vx0 + 2.2, vy0 + 1.38, 0.01], [vx0 - 2.15, vy0 + 1.38, 0.01]],
      cam,
      viewport,
      'rgba(8, 10, 12, 0.72)'
    );

    const faces = [];
    const wheelXs = [vx0 - 1.32, vx0, vx0 + 1.32];
    const wheelYs = [vy0 - 1.08, vy0 + 1.08];

    /* 1. Six roues tout-terrain 6x6 + essieux & bras de suspension rocker-bogie */
    wheelXs.forEach((wx) => {
      addRoverWheel(faces, wx, wheelYs[0], 0.34, 0.32);
      addRoverWheel(faces, wx, wheelYs[1], 0.34, 0.32);

      /* Essieu traversant reliant les roues gauche et droite */
      addRoverBoxFaces(faces, wx - 0.08, wx + 0.08, vy0 - 0.96, vy0 + 0.96, 0.28, 0.42, '#22272e', '#38404a', 1);
    });

    /* Longerons de suspension lateraux */
    [-0.92, 0.92].forEach((sideY) => {
      addRoverBoxFaces(faces, vx0 - 1.38, vx0 + 1.38, vy0 + sideY - 0.05, vy0 + sideY + 0.05, 0.38, 0.48, '#2e343b', '#4b5563', 1);
    });

    /* 2. Chassis principal sureleve (garde au sol tout-terrain visible) */
    addRoverBoxFaces(
      faces,
      vx0 - 1.85,
      vx0 + 1.85,
      vy0 - 0.86,
      vy0 + 0.86,
      0.46,
      0.84,
      { top: '#252a31', side: '#1c2026', front: '#20252c', back: '#181b20' },
      '#3a424c',
      1.4
    );

    /* Bande tactique ambre sur les flancs et l'arriere du chassis */
    faces.push({
      pts: [[vx0 - 1.86, vy0 - 0.82, 0.62], [vx0 - 1.86, vy0 + 0.82, 0.62], [vx0 - 1.86, vy0 + 0.82, 0.72], [vx0 - 1.86, vy0 - 0.82, 0.72]],
      fill: '#e5a00d',
      stroke: '#111315',
      lineW: 1
    });

    /* 3. Pare-chocs arriere, feux stop rouges & plaque QrX16 */
    addRoverBoxFaces(faces, vx0 - 1.98, vx0 - 1.84, vy0 - 0.92, vy0 + 0.92, 0.44, 0.58, '#14171b', '#2e343b', 1.2);
    [-0.64, 0.64].forEach((ly) => {
      faces.push({
        pts: [
          [vx0 - 1.88, vy0 + ly - 0.14, 0.66],
          [vx0 - 1.88, vy0 + ly + 0.14, 0.66],
          [vx0 - 1.88, vy0 + ly + 0.14, 0.78],
          [vx0 - 1.88, vy0 + ly - 0.14, 0.78]
        ],
        fill: '#ef4444',
        stroke: '#fecaca',
        lineW: 1
      });
    });

    /* 4. Pare-buffle avant & phares longue portee */
    addRoverBoxFaces(faces, vx0 + 1.85, vx0 + 2.02, vy0 - 0.9, vy0 + 0.9, 0.44, 0.62, '#14171b', '#e5a00d', 1.2);
    [-0.58, 0.58].forEach((ly) => {
      faces.push({
        pts: [
          [vx0 + 1.88, vy0 + ly - 0.13, 0.64],
          [vx0 + 1.88, vy0 + ly + 0.13, 0.64],
          [vx0 + 1.88, vy0 + ly + 0.13, 0.76],
          [vx0 + 1.88, vy0 + ly - 0.13, 0.76]
        ],
        fill: '#fef08a',
        stroke: '#e5a00d',
        lineW: 1
      });
    });

    /* 5. Cabine blindee pressurisee (avant) + pare-brise incline */
    addRoverBoxFaces(
      faces,
      vx0 - 0.25,
      vx0 + 1.15,
      vy0 - 0.76,
      vy0 + 0.76,
      0.84,
      1.38,
      { top: '#2b313a', side: '#1f242a', front: '#1a1d21', back: '#1a1d21' },
      '#47515c',
      1.4
    );

    /* Pare-brise avant vitre */
    faces.push({
      pts: [
        [vx0 + 1.16, vy0 - 0.64, 0.92],
        [vx0 + 1.16, vy0 + 0.64, 0.92],
        [vx0 + 1.02, vy0 + 0.58, 1.32],
        [vx0 + 1.02, vy0 - 0.58, 1.32]
      ],
      fill: 'rgba(34, 197, 94, 0.28)',
      stroke: '#22c55e',
      lineW: 1.5
    });

    /* Vitres laterales de la cabine */
    [-0.78, 0.78].forEach((sy) => {
      faces.push({
        pts: [
          [vx0 - 0.08, vy0 + sy, 0.94],
          [vx0 + 0.96, vy0 + sy, 0.94],
          [vx0 + 0.88, vy0 + sy, 1.3],
          [vx0 - 0.08, vy0 + sy, 1.3]
        ],
        fill: 'rgba(34, 197, 94, 0.22)',
        stroke: '#22c55e',
        lineW: 1.2
      });
    });

    /* Vitre arriere cabine */
    faces.push({
      pts: [
        [vx0 - 0.26, vy0 - 0.56, 0.96],
        [vx0 - 0.26, vy0 + 0.56, 0.96],
        [vx0 - 0.26, vy0 + 0.56, 1.28],
        [vx0 - 0.26, vy0 - 0.56, 1.28]
      ],
      fill: 'rgba(34, 197, 94, 0.22)',
      stroke: '#22c55e',
      lineW: 1.2
    });

    /* 6. Caissons scientifiques arriere + panneau solaire photovoltaique incline */
    addRoverBoxFaces(
      faces,
      vx0 - 1.68,
      vx0 - 0.42,
      vy0 - 0.72,
      vy0 + 0.72,
      0.84,
      1.12,
      { top: '#1d2228', side: '#181c21', front: '#1a1d21', back: '#1a1d21' },
      '#e5a00d',
      1.2
    );

    /* Panneau solaire sur le plateau arriere */
    faces.push({
      pts: [
        [vx0 - 1.62, vy0 - 0.68, 1.16],
        [vx0 - 0.48, vy0 - 0.68, 1.28],
        [vx0 - 0.48, vy0 + 0.68, 1.28],
        [vx0 - 1.62, vy0 + 0.68, 1.16]
      ],
      fill: '#162536',
      stroke: '#e5a00d',
      lineW: 1.6
    });

    /* 7. Galerie de toit + mat telemetrie CNES / antenne Star Command */
    addRoverBoxFaces(faces, vx0 - 0.15, vx0 + 0.95, vy0 - 0.64, vy0 + 0.64, 1.38, 1.46, '#262c34', '#e5a00d', 1.2);
    addRoverBoxFaces(faces, vx0 - 1.56, vx0 - 1.46, vy0 - 0.68, vy0 - 0.58, 1.12, 1.88, '#2e343b', '#8b95a5', 1);
    addRoverBoxFaces(faces, vx0 - 1.64, vx0 - 1.38, vy0 - 0.76, vy0 - 0.5, 1.86, 1.98, '#22c55e', '#e6ebf1', 1.2);

    /* Tri par profondeur moyenne (Painter's Algorithm) pour un volume 3D solide */
    faces.forEach((f) => {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      f.pts.forEach(([x, y, z]) => {
        cx += x;
        cy += y;
        cz += z;
      });
      const n = f.pts.length;
      f.distSq = Math.pow(cx / n - cam.x, 2) + Math.pow(cy / n - cam.y, 2) + Math.pow(cz / n - viewport.camEyeZ, 2);
    });

    faces.sort((a, b) => b.distSq - a.distSq);

    faces.forEach((f) => {
      drawProjectedWorldPoly(f.pts, cam, viewport, f.fill, f.stroke, f.lineW);
    });
  }

  function renderStarryNamibSky(rw, vw, vh, horizonY, fovRad) {
    const night = rw.nightProgress;
    const speedNorm = gameState.stage === 'escape' ? clamp((rw.speed - 14) / 58, 0, 1) : 0;

    /* Ciel degrade crepuscule Namib -> nuit astrale profonde */
    const skyGrad = vctx.createLinearGradient(0, 0, 0, horizonY);
    const topR = Math.round(13 - night * 7);
    const topG = Math.round(15 - night * 8);
    const topB = Math.round(20 + night * 6);
    const midR = Math.round(38 - night * 24);
    const midG = Math.round(28 - night * 16);
    const midB = Math.round(22 + night * 8);
    const horR = Math.round(108 - night * 58);
    const horG = Math.round(68 - night * 38);
    const horB = Math.round(22 - night * 6);

    skyGrad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
    skyGrad.addColorStop(0.55, `rgb(${midR}, ${midG}, ${midB})`);
    skyGrad.addColorStop(1, `rgb(${horR}, ${horG}, ${horB})`);
    vctx.fillStyle = skyGrad;
    vctx.fillRect(0, 0, vw, horizonY + 2);

    /* Bande diagonale subtile de Voie Lactee sur le ciel nocturne */
    if (night > 0.35) {
      vctx.save();
      const mwAlpha = (night - 0.35) * 0.16;
      const mwGrad = vctx.createLinearGradient(vw * 0.12, 0, vw * 0.88, horizonY);
      mwGrad.addColorStop(0, 'rgba(229, 160, 13, 0)');
      mwGrad.addColorStop(0.35, `rgba(148, 163, 184, ${mwAlpha.toFixed(3)})`);
      mwGrad.addColorStop(0.55, `rgba(229, 160, 13, ${(mwAlpha * 0.85).toFixed(3)})`);
      mwGrad.addColorStop(1, 'rgba(17, 19, 21, 0)');
      vctx.fillStyle = mwGrad;
      vctx.beginPath();
      vctx.moveTo(vw * 0.08, 0);
      vctx.lineTo(vw * 0.44, 0);
      vctx.lineTo(vw * 0.92, horizonY);
      vctx.lineTo(vw * 0.52, horizonY);
      vctx.closePath();
      vctx.fill();
      vctx.restore();
    }

    /* Croissant lunaire et halo atmospherique discret */
    const moonAz = 0.24 - rw.playerAngle;
    let relMoon = moonAz;
    while (relMoon < -Math.PI) relMoon += Math.PI * 2;
    while (relMoon > Math.PI) relMoon -= Math.PI * 2;
    if (Math.abs(relMoon) < fovRad * 0.65) {
      const mx = vw * (0.5 + relMoon / fovRad);
      const my = horizonY * 0.28;
      const halo = vctx.createRadialGradient(mx, my, 4, mx, my, 46);
      halo.addColorStop(0, `rgba(254, 240, 138, ${(0.28 * night).toFixed(2)})`);
      halo.addColorStop(1, 'rgba(229, 160, 13, 0)');
      vctx.fillStyle = halo;
      vctx.beginPath();
      vctx.arc(mx, my, 46, 0, Math.PI * 2);
      vctx.fill();

      vctx.fillStyle = `rgba(246, 236, 216, ${(0.45 + 0.5 * night).toFixed(2)})`;
      vctx.beginPath();
      vctx.arc(mx, my, 12, 0, Math.PI * 2);
      vctx.fill();

      vctx.fillStyle = `rgb(${topR + 4}, ${topG + 4}, ${topB + 4})`;
      vctx.beginPath();
      vctx.arc(mx + 5, my - 3, 10.5, 0, Math.PI * 2);
      vctx.fill();
    }

    /* Champ d'etoiles scintillantes + etirement stellaire dynamique a haute vitesse */
    const nowSec = performance.now() * 0.001;
    const cx = vw / 2;
    const cy = horizonY;

    rw.stars.forEach((star) => {
      let relAz = star.azimuth - rw.playerAngle;
      while (relAz < -Math.PI) relAz += Math.PI * 2;
      while (relAz > Math.PI) relAz -= Math.PI * 2;
      if (Math.abs(relAz) > fovRad * 0.62) {
        return;
      }

      const sx = vw * (0.5 + relAz / fovRad);
      const sy = horizonY * (1 - star.elevation);
      const twinkle = 0.68 + 0.32 * Math.sin(nowSec * star.twinkleSpeed + star.twinklePhase);
      const opacity = clamp(star.alpha * twinkle * (0.3 + night * 0.85), 0.08, 1);

      vctx.save();
      vctx.globalAlpha = opacity;

      if (speedNorm > 0.22) {
        /* Trainee lumineuse radiale accentuant la vitesse du rover sous les etoiles */
        const dirX = sx - cx;
        const dirY = sy - cy;
        const streakScale = (speedNorm - 0.22) * 0.16;
        vctx.strokeStyle = star.color;
        vctx.lineWidth = star.size * 0.9;
        vctx.beginPath();
        vctx.moveTo(sx, sy);
        vctx.lineTo(sx + dirX * streakScale, sy + dirY * streakScale);
        vctx.stroke();
      } else {
        vctx.fillStyle = star.color;
        vctx.fillRect(sx - star.size / 2, sy - star.size / 2, star.size, star.size);
      }

      if (star.bright) {
        vctx.strokeStyle = star.color;
        vctx.lineWidth = 0.8;
        vctx.beginPath();
        vctx.moveTo(sx - 4, sy);
        vctx.lineTo(sx + 4, sy);
        vctx.moveTo(sx, sy - 4);
        vctx.lineTo(sx, sy + 4);
        vctx.stroke();
      }
      vctx.restore();
    });

    /* Etoiles filantes */
    rw.shootingStars.forEach((ss) => {
      const sx = ss.x * vw;
      const sy = ss.y * horizonY;
      const tailX = sx - ss.vx * vw * 0.14;
      const tailY = sy - ss.vy * horizonY * 0.24;
      const alpha = clamp(ss.life * 1.8, 0, 0.95);

      const grad = vctx.createLinearGradient(sx, sy, tailX, tailY);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
      grad.addColorStop(0.4, `rgba(229, 160, 13, ${(alpha * 0.7).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(229, 160, 13, 0)');
      vctx.strokeStyle = grad;
      vctx.lineWidth = 2;
      vctx.beginPath();
      vctx.moveTo(sx, sy);
      vctx.lineTo(tailX, tailY);
      vctx.stroke();
    });

    /* Double ligne de dunes desertiques en parallaxe a l'horizon */
    vctx.fillStyle = `rgb(${Math.round(42 - night * 20)}, ${Math.round(31 - night * 14)}, ${Math.round(22 - night * 7)})`;
    vctx.beginPath();
    vctx.moveTo(0, horizonY + 2);
    for (let x = 0; x <= vw; x += 48) {
      const wave = Math.sin(x * 0.0065 + rw.playerAngle * 2.0) * 20 + Math.cos(x * 0.015) * 10;
      vctx.lineTo(x, horizonY - 14 - wave);
    }
    vctx.lineTo(vw, horizonY + 2);
    vctx.closePath();
    vctx.fill();

    vctx.fillStyle = `rgb(${Math.round(28 - night * 12)}, ${Math.round(22 - night * 9)}, ${Math.round(17 - night * 5)})`;
    vctx.beginPath();
    vctx.moveTo(0, horizonY + 2);
    for (let x = 0; x <= vw; x += 40) {
      const wave = Math.sin(x * 0.011 + rw.playerAngle * 3.1 + 1.4) * 11 + Math.cos(x * 0.023) * 5;
      vctx.lineTo(x, horizonY - 4 - wave);
    }
    vctx.lineTo(vw, horizonY + 2);
    vctx.closePath();
    vctx.fill();
  }

  function renderRunway3DScene() {
    const rw = gameState.runway;
    const vw = viewCanvas.width;
    const vh = viewCanvas.height;
    const dynamicFovDeg = clamp(gameState.fovDeg + (rw.fovBoostDeg || 0), 75, 118);
    const fovRad = (dynamicFovDeg * Math.PI) / 180;
    const tanHalfFov = Math.tan(fovRad / 2);
    const projHeightScale = (vw * 0.56) / tanHalfFov;
    const horizonY = vh / 2;

    const cam = {
      x: rw.playerX,
      y: rw.playerY,
      angle: rw.playerAngle
    };

    const viewport = {
      vx: 0,
      vy: 0,
      vw,
      vh,
      tanHalfFov,
      projHeightScale,
      stripW: 2,
      numRays: Math.ceil(vw / 2),
      camEyeZ: rw.playerEyeZ,
      pitchOffset: 0
    };

    /* 1. Ciel etoile du Namib + lune + dunes */
    renderStarryNamibSky(rw, vw, vh, horizonY, fovRad);

    /* 2. Sol desertique nocturne */
    const night = rw.nightProgress;
    const desertGrad = vctx.createLinearGradient(0, horizonY, 0, vh);
    desertGrad.addColorStop(0, `rgb(${Math.round(46 - night * 24)}, ${Math.round(35 - night * 18)}, ${Math.round(24 - night * 10)})`);
    desertGrad.addColorStop(1, '#111315');
    vctx.fillStyle = desertGrad;
    vctx.fillRect(0, horizonY, vw, vh - horizonY);

    /* 3. Route d'extraction infinie devant le rover */
    const roadBackX = Math.min(-3, rw.playerX - 18);
    const roadFarX = rw.playerX + 165;

    drawProjectedWorldPoly(
      [[roadBackX, -3.6, 0], [roadFarX, -3.6, 0], [roadFarX, 3.6, 0], [roadBackX, 3.6, 0]],
      cam,
      viewport,
      '#171a1e',
      '#2e343b',
      2
    );

    /* Faisceaux lumineux des phares longue portee projetes sur la route en conduite */
    if (gameState.stage === 'escape') {
      const beamAlpha = (0.08 + night * 0.14).toFixed(3);
      drawProjectedWorldPoly(
        [
          [rw.playerX + 1.2, -0.9, 0.015],
          [rw.playerX + 34, -3.2, 0.015],
          [rw.playerX + 34, 3.2, 0.015],
          [rw.playerX + 1.2, 0.9, 0.015]
        ],
        cam,
        viewport,
        `rgba(254, 240, 138, ${beamAlpha})`
      );
    }

    /* Bandes laterales de rive */
    drawProjectedWorldPoly([[roadBackX, -3.38, 0.01], [roadFarX, -3.38, 0.01], [roadFarX, -3.2, 0.01], [roadBackX, -3.2, 0.01]], cam, viewport, '#47515c');
    drawProjectedWorldPoly([[roadBackX, 3.2, 0.01], [roadFarX, 3.2, 0.01], [roadFarX, 3.38, 0.01], [roadBackX, 3.38, 0.01]], cam, viewport, '#47515c');

    /* Marquages centraux, balises solaires et portiques de vitesse defilants */
    const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.01);
    const startSeg = Math.max(0, Math.floor((rw.playerX - 6) / 4) * 4);
    const endSeg = startSeg + 124;

    for (let segX = startSeg; segX < endSeg; segX += 4) {
      drawProjectedWorldPoly(
        [[segX, -0.12, 0.014], [segX + 2.2, -0.12, 0.014], [segX + 2.2, 0.12, 0.014], [segX, 0.12, 0.014]],
        cam,
        viewport,
        rw.overdriveActive ? '#22c55e' : '#e5a00d'
      );

      if (segX % 8 === 0) {
        [-3.75, 3.75].forEach((sideY) => {
          const base = toCameraSpace(segX + 1, sideY, 0.0, cam);
          const top = toCameraSpace(segX + 1, sideY, 0.56, cam);
          if (base.depth > 0.4 && base.depth < 82) {
            const sb = projectCamPoint(base, 0, 0, vw, vh, tanHalfFov, projHeightScale, viewport.camEyeZ);
            const st = projectCamPoint(top, 0, 0, vw, vh, tanHalfFov, projHeightScale, viewport.camEyeZ);
            vctx.strokeStyle = '#2e343b';
            vctx.lineWidth = clamp(projHeightScale / (base.depth * 36), 1.5, 5);
            vctx.beginPath();
            vctx.moveTo(sb.x, sb.y);
            vctx.lineTo(st.x, st.y);
            vctx.stroke();

            const r = clamp(projHeightScale / (top.depth * 24), 1.5, 6);
            vctx.fillStyle = rw.overdriveActive || segX < 18
              ? `rgba(34, 197, 94, ${pulse})`
              : `rgba(229, 160, 13, ${pulse})`;
            vctx.beginPath();
            vctx.arc(st.x, st.y, r, 0, Math.PI * 2);
            vctx.fill();
          }
        });
      }
    }

    /* Portiques routiers tactiques espaces de 36m (passent au-dessus du rover a pleine vitesse) */
    const firstArch = Math.max(36, Math.ceil(Math.max(0, rw.playerX) / 36) * 36);
    for (let archX = firstArch + 72; archX >= firstArch; archX -= 36) {
      if (archX - rw.playerX > 125 || archX - rw.playerX < 0.8) {
        continue;
      }
      const archCol = rw.overdriveActive ? '#22c55e' : '#e5a00d';
      /* Pilier gauche */
      drawProjectedWorldPoly(
        [[archX, -4.15, 0], [archX, -3.75, 0], [archX, -3.75, 3.1], [archX, -4.15, 3.1]],
        cam,
        viewport,
        '#1a1d21',
        '#2e343b',
        1.5
      );
      /* Pilier droit */
      drawProjectedWorldPoly(
        [[archX, 3.75, 0], [archX, 4.15, 0], [archX, 4.15, 3.1], [archX, 3.75, 3.1]],
        cam,
        viewport,
        '#1a1d21',
        '#2e343b',
        1.5
      );
      /* Traverse superieure lumineuse */
      drawProjectedWorldPoly(
        [[archX, -4.15, 2.85], [archX, 4.15, 2.85], [archX, 4.15, 3.22], [archX, -4.15, 3.22]],
        cam,
        viewport,
        '#1a1d21',
        archCol,
        1.8
      );
      drawProjectedWorldPoly(
        [[archX - 0.04, -2.4, 2.94], [archX - 0.04, 2.4, 2.94], [archX - 0.04, 2.4, 3.06], [archX - 0.04, -2.4, 3.06]],
        cam,
        viewport,
        archCol
      );
    }

    /* Mur de sortie du labyrinthe + Portail H derriere le joueur (quand encore proche) */
    if (rw.playerX < 40) {
      drawProjectedWorldPoly(
        [[-2.2, -4.5, 0], [-2.2, 4.5, 0], [-2.2, 4.5, 2.2], [-2.2, -4.5, 2.2]],
        cam,
        viewport,
        '#1f242a',
        '#2e343b',
        2
      );
      drawProjectedWorldPoly(
        [[-2.15, -0.9, 0], [-2.15, 0.9, 0], [-2.15, 0.9, 1.5], [-2.15, -0.9, 1.5]],
        cam,
        viewport,
        'rgba(34, 197, 94, 0.25)',
        '#22c55e',
        2.5
      );
    }

    if (gameState.stage === 'runway') {
      /* Rover QrX16 6x6 stationne sur la route */
      drawDetailed3DRover(rw.vehicleX, rw.vehicleY, cam, viewport);

      /* Balise d'embarquement au-dessus du Rover */
      const labelCam = toCameraSpace(rw.vehicleX, rw.vehicleY, 2.25, cam);
      if (labelCam.depth > 0.4) {
        const sp = projectCamPoint(labelCam, 0, 0, vw, vh, tanHalfFov, projHeightScale, viewport.camEyeZ);
        vctx.fillStyle = 'rgba(17, 19, 21, 0.88)';
        vctx.fillRect(sp.x - 94, sp.y - 16, 188, 32);
        vctx.strokeStyle = '#22c55e';
        vctx.lineWidth = 1.5;
        vctx.strokeRect(sp.x - 94, sp.y - 16, 188, 32);
        vctx.fillStyle = '#22c55e';
        vctx.font = 'bold 12px ui-monospace, Consolas, monospace';
        vctx.textAlign = 'center';
        vctx.textBaseline = 'middle';
        vctx.fillText('ROVER QrX16 · [E] FUIR', sp.x, sp.y);
      }

      if (rw.winner) {
        drawRedesignedLaserWeapon(rw.winner, 0, 0, vw, vh);
      }

      if (gameState.guidanceEnabled) {
        let relRover = Math.atan2(rw.vehicleY - rw.playerY, rw.vehicleX - rw.playerX) - rw.playerAngle;
        while (relRover < -Math.PI) relRover += Math.PI * 2;
        while (relRover > Math.PI) relRover -= Math.PI * 2;
        draw3DGuidanceCompass(0, 0, vw, {
          relAngle: relRover,
          label: 'ROVER QrX16',
          color: '#22c55e',
          meters: Math.max(1, Math.round(Math.hypot(rw.vehicleX - rw.playerX, rw.vehicleY - rw.playerY) * 2))
        });
      }
    } else if (gameState.stage === 'escape') {
      const speedNorm = clamp((rw.speed - 6) / 66, 0, 1);

      /* Poussieres et etincelles de sable sur les bas-cotes */
      rw.roadDust.forEach((d) => {
        const pt = toCameraSpace(d.x, d.y, d.z, cam);
        if (pt.depth > 0.3 && pt.depth < 40) {
          const sp = projectCamPoint(pt, 0, 0, vw, vh, tanHalfFov, projHeightScale, viewport.camEyeZ);
          const r = clamp(projHeightScale / (pt.depth * 14), 2, 16);
          vctx.fillStyle = d.glow
            ? `rgba(34, 197, 94, ${clamp(d.life * 0.45, 0, 0.45)})`
            : `rgba(229, 160, 13, ${clamp(d.life * 0.28, 0, 0.28)})`;
          vctx.beginPath();
          vctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          vctx.fill();
        }
      });

      /* Lignes de vitesse peripheriques en mode Overdrive */
      if (speedNorm > 0.3) {
        const lineAlpha = (speedNorm - 0.3) * 0.42;
        const lineCount = 18;
        const tWave = performance.now() * 0.012;
        vctx.save();
        for (let i = 0; i < lineCount; i += 1) {
          const ang = (Math.PI * 2 * i) / lineCount + Math.sin(tWave + i) * 0.04;
          const rInner = Math.min(vw, vh) * (0.38 - speedNorm * 0.08);
          const rOuter = Math.max(vw, vh) * 0.72;
          const x1 = vw / 2 + Math.cos(ang) * rInner;
          const y1 = horizonY + Math.sin(ang) * rInner * 0.75;
          const x2 = vw / 2 + Math.cos(ang) * rOuter;
          const y2 = horizonY + Math.sin(ang) * rOuter * 0.75;
          vctx.strokeStyle = i % 3 === 0
            ? `rgba(34, 197, 94, ${lineAlpha.toFixed(2)})`
            : `rgba(229, 160, 13, ${(lineAlpha * 0.85).toFixed(2)})`;
          vctx.lineWidth = 1.4;
          vctx.beginPath();
          vctx.moveTo(x1, y1);
          vctx.lineTo(x2, y2);
          vctx.stroke();
        }
        vctx.restore();
      }

      /* Interieur cockpit Rover QrX16 6x6 avec vibration de suspension */
      const shakeY = Math.sin(rw.driveTimer * (26 + speedNorm * 20)) * (1.2 + speedNorm * 2.2);
      const shakeX = Math.cos(rw.driveTimer * 19) * speedNorm * 1.2;
      const accentCol = rw.overdriveActive ? '#22c55e' : '#e5a00d';

      vctx.save();
      vctx.translate(shakeX, shakeY);

      /* Capot blinde avant + feux de position ambre */
      vctx.fillStyle = '#181c21';
      vctx.strokeStyle = '#2e343b';
      vctx.lineWidth = 2;
      vctx.beginPath();
      vctx.moveTo(vw * 0.16, vh - 82);
      vctx.lineTo(vw * 0.29, vh - 134);
      vctx.lineTo(vw * 0.71, vh - 134);
      vctx.lineTo(vw * 0.84, vh - 82);
      vctx.closePath();
      vctx.fill();
      vctx.stroke();

      /* Nervures lumineuses du capot */
      vctx.strokeStyle = accentCol;
      vctx.lineWidth = 2;
      vctx.beginPath();
      vctx.moveTo(vw * 0.34, vh - 130);
      vctx.lineTo(vw * 0.28, vh - 96);
      vctx.moveTo(vw * 0.66, vh - 130);
      vctx.lineTo(vw * 0.72, vh - 96);
      vctx.stroke();

      /* Montants pare-brise + barre d'arceau superieure */
      vctx.strokeStyle = '#14171b';
      vctx.lineWidth = 20;
      vctx.beginPath();
      vctx.moveTo(0, vh * 0.32);
      vctx.lineTo(vw * 0.13, 0);
      vctx.moveTo(vw, vh * 0.32);
      vctx.lineTo(vw * 0.87, 0);
      vctx.stroke();

      vctx.strokeStyle = accentCol;
      vctx.lineWidth = 2;
      vctx.beginPath();
      vctx.moveTo(vw * 0.13, 5);
      vctx.lineTo(vw * 0.87, 5);
      vctx.stroke();

      /* Console tableau de bord tactique QrX16 */
      vctx.fillStyle = 'rgba(17, 19, 21, 0.96)';
      vctx.beginPath();
      vctx.moveTo(0, vh + 10);
      vctx.lineTo(0, vh - 58);
      vctx.lineTo(vw * 0.2, vh - 102);
      vctx.lineTo(vw * 0.8, vh - 102);
      vctx.lineTo(vw, vh - 58);
      vctx.lineTo(vw, vh + 10);
      vctx.closePath();
      vctx.fill();
      vctx.strokeStyle = accentCol;
      vctx.lineWidth = 2;
      vctx.stroke();

      /* Barre RPM / Boost segmentee */
      const segCount = 18;
      const litSegs = Math.round(speedNorm * segCount);
      const barW = Math.min(vw * 0.44, 380);
      const barX = (vw - barW) / 2;
      const barY = vh - 86;
      const segW = (barW - (segCount - 1) * 4) / segCount;

      for (let s = 0; s < segCount; s += 1) {
        const sx = barX + s * (segW + 4);
        const isLit = s < litSegs;
        if (!isLit) {
          vctx.fillStyle = '#232830';
        } else if (s >= segCount - 4) {
          vctx.fillStyle = '#22c55e';
        } else {
          vctx.fillStyle = '#e5a00d';
        }
        vctx.fillRect(sx, barY, segW, 9);
      }

      /* Compteur vitesse KM/H + statut Overdrive + distance */
      const speedKmh = Math.round(rw.speed * 3.4);
      const distMeters = Math.round(rw.distanceDriven);
      const statusLabel = rw.overdriveActive ? 'OVERDRIVE 6x6 ACTIF' : 'PROPULSION 6x6';

      vctx.fillStyle = '#e6ebf1';
      vctx.font = 'bold 22px ui-monospace, Consolas, monospace';
      vctx.textAlign = 'center';
      vctx.textBaseline = 'middle';
      vctx.fillText(`${speedKmh} KM/H`, vw / 2, vh - 52);

      vctx.fillStyle = accentCol;
      vctx.font = 'bold 11px ui-monospace, Consolas, monospace';
      vctx.fillText(`${statusLabel}   ·   CAP 24°S NAMIB   ·   +${distMeters} M`, vw / 2, vh - 26);

      vctx.restore();
    }
  }

  function render3DScene(snapshot) {
    if (!snapshot && (gameState.stage === 'runway' || gameState.stage === 'escape')) {
      renderRunway3DScene();
      return;
    }

    const world = snapshot || {
      isRemote: false,
      floors: gameState.floors,
      wallHp: gameState.wallHp,
      stairOrientations: gameState.stairOrientations,
      plates: gameState.plates,
      players: gameState.players,
      bots: gameState.bots,
      lasers: gameState.lasers,
      sparks: gameState.sparks,
      telemetry: currentTelemetry
    };

    vctx.fillStyle = '#111315';
    vctx.fillRect(0, 0, viewCanvas.width, viewCanvas.height);

    if (!world.players || world.players.length === 0) {
      return;
    }

    if (world.players.length === 2) {
      const halfW = viewCanvas.width / 2;
      render3DViewport(world.players[0], 0, 0, halfW - 1, viewCanvas.height, world);
      render3DViewport(world.players[1], halfW + 1, 0, halfW - 1, viewCanvas.height, world);
      vctx.fillStyle = '#2e343b';
      vctx.fillRect(halfW - 1, 0, 2, viewCanvas.height);
    } else {
      render3DViewport(world.players[0], 0, 0, viewCanvas.width, viewCanvas.height, world);
    }
  }

  /* =====================================================================
   * MINI-MAP 2D FLOTTANTE (2 ETAGES + ROUTE D'EXTRACTION)
   * ===================================================================== */
  function renderPlan2D(snapshot) {
    if (!snapshot && (gameState.stage === 'runway' || gameState.stage === 'escape')) {
      const rw = gameState.runway;
      pctx.fillStyle = '#0d0f11';
      pctx.fillRect(0, 0, planCanvas.width, planCanvas.height);

      /* Piste horizontale */
      pctx.fillStyle = '#1f242a';
      pctx.fillRect(14, 52, planCanvas.width - 28, 60);
      pctx.strokeStyle = '#e5a00d';
      pctx.setLineDash([6, 6]);
      pctx.beginPath();
      pctx.moveTo(18, 82);
      pctx.lineTo(planCanvas.width - 18, 82);
      pctx.stroke();
      pctx.setLineDash([]);

      /* Portail H */
      pctx.fillStyle = '#22c55e';
      pctx.fillRect(14, 70, 6, 24);

      /* Vehicule QrX16 */
      const mapX = (wx) => clamp(24 + (wx / 22) * (planCanvas.width - 48), 18, planCanvas.width - 18);
      const mapY = (wy) => clamp(82 + wy * 6, 56, 108);

      if (gameState.stage === 'runway') {
        pctx.fillStyle = '#22c55e';
        pctx.fillRect(mapX(rw.vehicleX) - 7, mapY(rw.vehicleY) - 4, 14, 8);
      }

      pctx.fillStyle = '#e5a00d';
      pctx.beginPath();
      pctx.arc(mapX(rw.playerX), mapY(rw.playerY), 4.5, 0, Math.PI * 2);
      pctx.fill();
      return;
    }

    const world = snapshot || {
      floors: gameState.floors,
      plates: gameState.plates,
      players: gameState.players,
      bots: gameState.bots
    };

    const p1 = world.players[0];
    const displayFloor = gameState.planFloorOverride !== null
      ? gameState.planFloorOverride
      : (p1 ? p1.floor : 0);

    selectAll('.floor-tab').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.planFloor) === displayFloor);
    });

    const grid = world.floors[displayFloor];
    if (!grid) {
      return;
    }

    const cw = planCanvas.width / GRID_COLS;
    const ch = planCanvas.height / GRID_ROWS;
    const sonarActive = world.players.some((p) => p.sonar > 0 || (p.effects && p.effects.sonar > 0));
    const fovRad = getActiveFovRad();

    pctx.fillStyle = '#0d0f11';
    pctx.fillRect(0, 0, planCanvas.width, planCanvas.height);

    for (let y = 0; y < GRID_ROWS; y += 1) {
      for (let x = 0; x < GRID_COLS; x += 1) {
        const cell = grid[y][x];
        const px = x * cw;
        const py = y * ch;

        if (cell === TILE.SOLID) {
          pctx.fillStyle = '#232830';
          pctx.fillRect(px + 0.5, py + 0.5, cw - 1, ch - 1);
        } else if (cell === TILE.BREAKABLE) {
          pctx.fillStyle = sonarActive ? '#e5a00d' : '#7a5618';
          pctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
        } else if (cell === TILE.STAIRS_UP || cell === TILE.STAIRS_DOWN) {
          const isUp = cell === TILE.STAIRS_UP;
          pctx.fillStyle = isUp ? 'rgba(229, 160, 13, 0.24)' : 'rgba(139, 149, 165, 0.16)';
          pctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
          pctx.strokeStyle = isUp ? '#e6ebf1' : '#8b95a5';
          pctx.lineWidth = 1;
          for (let s = 1; s <= 3; s += 1) {
            const sy = py + (ch * s) / 4;
            pctx.beginPath();
            pctx.moveTo(px + 2, sy);
            pctx.lineTo(px + cw - 2, sy);
            pctx.stroke();
          }
        } else if (cell === TILE.EXIT) {
          pctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
          pctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
          pctx.strokeStyle = '#22c55e';
          pctx.strokeRect(px + 1.5, py + 1.5, cw - 3, ch - 3);
        }
      }
    }

    world.plates.forEach((plate) => {
      if (plate.floor !== displayFloor) return;
      const typeDef = PLATE_TYPES.find((t) => t.id === plate.type) || PLATE_TYPES[4];
      const reveal = !plate.hidden || sonarActive;
      pctx.fillStyle = plate.cooldown > 0 ? '#3f4752' : (reveal ? typeDef.color : '#64748b');
      pctx.fillRect(plate.x * cw + 3, plate.y * ch + 3, cw - 6, ch - 6);
    });

    world.bots.forEach((bot) => {
      if (bot.respawnTimer > 0 || bot.floor !== displayFloor) return;
      pctx.fillStyle = bot.frozenTimer > 0 ? '#94a3b8' : '#ef4444';
      pctx.beginPath();
      pctx.arc(bot.x * cw, bot.y * ch, 3.6, 0, Math.PI * 2);
      pctx.fill();
    });

    /* Trace GPS pointille sur le radar 2D */
    if (gameState.guidanceEnabled && p1 && p1.floor === displayFloor) {
      const g = getGuidanceForCamera(p1, world.floors);
      if (g && g.floorPath.length >= 2) {
        pctx.save();
        pctx.strokeStyle = g.color;
        pctx.lineWidth = 2;
        pctx.setLineDash([4, 3]);
        pctx.beginPath();
        pctx.moveTo(p1.x * cw, p1.y * ch);
        for (let i = 1; i < g.floorPath.length; i += 1) {
          pctx.lineTo((g.floorPath[i].x + 0.5) * cw, (g.floorPath[i].y + 0.5) * ch);
        }
        pctx.stroke();
        pctx.restore();
      }
    }

    world.players.forEach((p) => {
      if (p.floor !== displayFloor) return;
      const px = p.x * cw;
      const py = p.y * ch;

      pctx.fillStyle = 'rgba(229, 160, 13, 0.24)';
      pctx.beginPath();
      pctx.moveTo(px, py);
      pctx.arc(px, py, 20, p.angle - fovRad / 2, p.angle + fovRad / 2);
      pctx.closePath();
      pctx.fill();

      pctx.fillStyle = p.color || '#e5a00d';
      pctx.beginPath();
      pctx.arc(px, py, 3.8, 0, Math.PI * 2);
      pctx.fill();
    });
  }

  /* =====================================================================
   * SYNCHRONISATION HUD & STREAM VISITEUR
   * ===================================================================== */
  function updateSequenceUI() {
    for (let i = 0; i < 3; i += 1) {
      select(`#seq-${i}`).textContent = gameState.plateSequence[i] || '-';
    }
  }

  function updateHUD() {
    const snap = gameState.mode === 'spectator' && gameState.spectatorLive && gameState.remoteSnapshot
      ? gameState.remoteSnapshot
      : null;

    const tel = snap ? snap.telemetry : currentTelemetry;
    const p1 = snap ? snap.players[0] : gameState.players[0];
    const p2 = snap ? snap.players[1] : gameState.players[1];

    select('#val-ground').textContent = `+${Math.round(tel.groundTemp)}°C`;
    select('#val-air').textContent = `+${Math.round(tel.airTemp)}°C`;
    select('#val-humidity').textContent = `${Math.round(tel.humidity)}%`;
    select('#val-battery').textContent = `${Math.round(tel.battery)}%`;
    select('#val-ch2019').textContent = tel.ch2019Alert ? 'ALERTE' : 'RAS';

    select('#tel-ground').className = 'tel-pill' + (tel.groundTemp >= 66 ? ' is-alert' : tel.groundTemp >= 61 ? ' is-warn' : '');
    select('#tel-air').className = 'tel-pill' + (tel.airTemp >= 46 ? ' is-alert' : '');
    select('#tel-battery').className = 'tel-pill' + (tel.battery < 25 ? ' is-alert' : '');
    select('#tel-ch2019').className = 'tel-pill' + (tel.ch2019Alert ? ' is-alert' : '');

    const timeVal = snap ? snap.timeLeft : gameState.timeLeft;
    const phaseVal = snap ? snap.phase : gameState.phase;
    const phaseSec = snap ? snap.phaseTimer : gameState.phaseTimer;

    select('#hud-timer').textContent = `${Math.max(0, timeVal).toFixed(1)}s`;
    select('#hud-timer').className = 'mono metric-val' + (timeVal < 15 && gameState.stage === 'maze' ? ' danger' : '');
    select('#hud-phase').textContent = `P${phaseVal} · ${Math.ceil(phaseSec)}s`;

    if (gameState.stage === 'runway') {
      select('#hud-floor').textContent = 'ROUTE 24°S';
    } else if (gameState.stage === 'escape') {
      select('#hud-floor').textContent = 'ROVER 6x6';
    } else if (p1) {
      select('#hud-floor').textContent = `NIV ${p1.floor}/${TOP_FLOOR}`;
    }

    if (p1) {
      const hpVal = Math.round(typeof p1.hp === 'number' ? p1.hp : PLAYER_MAX_HP);
      const hpMax = typeof p1.maxHp === 'number' ? p1.maxHp : PLAYER_MAX_HP;
      const hpRatio = clamp(hpVal / hpMax, 0, 1);
      const hpEl = select('#hud-hp');
      hpEl.textContent = `${hpVal}%`;
      hpEl.className = 'mono metric-val ' + (hpVal <= 30 ? 'danger' : hpVal <= 60 ? 'accent' : 'success');

      const hpFill = select('#hud-hp-fill');
      const hpState = select('#hud-hp-state');
      hpFill.style.width = `${Math.round(hpRatio * 100)}%`;
      hpFill.classList.toggle('is-warn', hpVal > 30 && hpVal <= 60);
      hpFill.classList.toggle('is-danger', hpVal <= 30);
      hpState.textContent = `${hpVal}%`;
      hpState.style.color = hpVal <= 30 ? 'var(--danger)' : hpVal <= 60 ? 'var(--accent)' : 'var(--success)';

      select('#hud-score').textContent = p1.score;
      select('#hud-doors').textContent = p1.platesTriggered;
      select('#hud-shots').textContent = p1.shotsFired;

      const ammoEl = select('#hud-ammo');
      const aVal = typeof p1.ammo === 'number' ? p1.ammo : MAX_AMMO;
      const aMax = typeof p1.maxAmmo === 'number' ? p1.maxAmmo : MAX_AMMO;
      ammoEl.textContent = `${aVal}/${aMax}`;
      ammoEl.className = 'mono metric-val ' + (aVal <= 10 ? 'danger' : aVal <= 25 ? 'accent' : 'success');

      const streakVal = typeof p1.streak === 'number' ? p1.streak : 1;
      const streakEl = select('#hud-streak');
      streakEl.textContent = `x${streakVal.toFixed(1)}`;
      streakEl.className = 'mono metric-val ' + (streakVal >= 2 ? 'success' : streakVal > 1 ? 'accent' : '');

      const dashRatio = p1.dashCooldown > 0 ? clamp(1 - p1.dashCooldown / DASH_COOLDOWN, 0, 1) : 1;
      const dashFill = select('#hud-dash-fill');
      const dashState = select('#hud-dash-state');
      dashFill.style.width = `${Math.round(dashRatio * 100)}%`;
      dashFill.classList.toggle('is-ready', dashRatio >= 0.99);
      dashState.textContent = dashRatio >= 0.99 ? 'PRET' : `${p1.dashCooldown.toFixed(1)}s`;
      dashState.style.color = dashRatio >= 0.99 ? 'var(--success)' : 'var(--accent)';
    }

    select('#hud-p2-box').hidden = !p2 || gameState.stage !== 'maze';
    if (p2) {
      select('#hud-score-p2').textContent = p2.score;
    }

    const fxRow = select('#active-effects');
    fxRow.textContent = '';
    const chips = [];
    if (p1 && p1.effects) {
      const fx = p1.effects;
      if (fx.weapon !== 'standard') chips.push({ text: `TIR ${fx.weapon.toUpperCase()} ${Math.ceil(fx.weaponTimer)}s`, cls: 'is-good' });
      if (p1.shield) chips.push({ text: 'BOUCLIER QrX16', cls: 'is-good' });
      if (fx.sonar > 0) chips.push({ text: `SONAR ${Math.ceil(fx.sonar)}s`, cls: '' });
      if (fx.speedBoost > 0) chips.push({ text: `VITESSE ${Math.ceil(fx.speedBoost)}s`, cls: 'is-good' });
      if (fx.doubleScore > 0) chips.push({ text: `SCORE x2 ${Math.ceil(fx.doubleScore)}s`, cls: 'is-good' });
      if (fx.invertControls > 0) chips.push({ text: `AXES INVERSES ${Math.ceil(fx.invertControls)}s`, cls: 'is-bad' });
      if (fx.invertPoints > 0) chips.push({ text: `POINTS INVERSES ${Math.ceil(fx.invertPoints)}s`, cls: 'is-bad' });
    }

    if (chips.length === 0) {
      const idle = document.createElement('span');
      idle.className = 'effect-chip is-idle mono';
      idle.textContent = 'TIR STANDARD';
      fxRow.appendChild(idle);
    } else {
      chips.forEach((c) => {
        const span = document.createElement('span');
        span.className = `effect-chip mono ${c.cls}`;
        span.textContent = c.text;
        fxRow.appendChild(span);
      });
    }
  }

  function broadcastLiveFrame() {
    if (gameState.mode === 'spectator' || gameState.stage !== 'maze') {
      return;
    }
    const p1 = gameState.players[0];
    const lightPayload = {
      playerName: p1 ? p1.name : 'NAMIB-01',
      mode: gameState.mode,
      mapVersion: gameState.mapVersion,
      timeLeft: gameState.timeLeft,
      phase: gameState.phase,
      phaseTimer: gameState.phaseTimer,
      telemetry: { ...currentTelemetry },
      wallHp: gameState.wallHp,
      plates: gameState.plates.map((p) => ({ floor: p.floor, x: p.x, y: p.y, type: p.type, hidden: p.hidden, cooldown: p.cooldown })),
      players: gameState.players.map((p) => ({
        id: p.id,
        name: p.name,
        floor: p.floor,
        x: p.x,
        y: p.y,
        angle: p.angle,
        eyeZ: p.eyeZ,
        color: p.color,
        shield: p.shield,
        hp: p.hp,
        maxHp: p.maxHp,
        downed: p.downed,
        score: p.score,
        platesTriggered: p.platesTriggered,
        shotsFired: p.shotsFired,
        ammo: p.ammo,
        maxAmmo: p.maxAmmo,
        recoil: p.recoil,
        recoilRot: p.recoilRot,
        muzzleFlash: p.muzzleFlash,
        swayX: p.swayX,
        walkPhase: p.walkPhase,
        dashCooldown: p.dashCooldown,
        streak: p.streak,
        stairFade: p.stairFade,
        stairPitch: p.stairPitch,
        sonar: p.effects.sonar,
        effects: { ...p.effects }
      })),
      bots: gameState.bots.map((b) => ({
        floor: b.floor,
        x: b.x,
        y: b.y,
        angle: b.angle,
        walkPhase: b.walkPhase,
        recoil: b.recoil,
        muzzleFlash: b.muzzleFlash,
        headScan: b.headScan,
        hitTilt: b.hitTilt,
        hp: b.hp,
        maxHp: b.maxHp,
        sniper: b.sniper,
        lockTimer: b.lockTimer,
        hitFlash: b.hitFlash,
        alert: b.alert,
        frozenTimer: b.frozenTimer,
        respawnTimer: b.respawnTimer
      })),
      lasers: gameState.lasers.map((l) => ({ floor: l.floor, x: l.x, y: l.y, color: l.color, pierce: l.pierce })),
      sparks: []
    };

    if (netState.wsReady) {
      if (netState.lastSentMapVersion !== gameState.mapVersion) {
        netState.lastSentMapVersion = gameState.mapVersion;
        sendWsMessage({
          type: 'map',
          sessionId: MY_SESSION_ID,
          mapVersion: gameState.mapVersion,
          floors: gameState.floors,
          stairOrientations: gameState.stairOrientations
        });
      }
      sendWsMessage({
        type: 'frame3d',
        sessionId: MY_SESSION_ID,
        payload: lightPayload
      });
    } else if (liveChannel) {
      liveChannel.postMessage({
        type: 'frame3d',
        payload: {
          ...lightPayload,
          floors: gameState.floors,
          stairOrientations: gameState.stairOrientations
        }
      });
    }
  }

  /* =====================================================================
   * CYCLE DE PARTIE & BOUCLE PRINCIPALE
   * ===================================================================== */
  function startRun(mode) {
    ensureAudioContext();
    mode = templeRunId ? 'solo' : ['solo', 'duo', 'spectator'].includes(mode) ? mode : 'solo';
    gameState.mode = mode;
    gameState.stage = 'maze';
    gameState.running = true;
    gameState.spectatorLive = false;
    gameState.remoteSnapshot = null;
    gameState.planFloorOverride = null;
    gameState.timeLeft = RUN_DURATION;
    gameState.elapsed = 0;
    gameState.phase = 1;
    gameState.phaseTimer = PHASE_DURATION;
    gameState.lasers = [];
    gameState.sparks = [];
    gameState.wallDebris = [];
    gameState.wallBlasts = [];
    gameState.floatingPopups = [];
    gameState.plateSequence = [];

    currentTelemetry.groundTemp = 58;
    currentTelemetry.airTemp = 42;
    currentTelemetry.humidity = 14;
    currentTelemetry.battery = 100;
    currentTelemetry.ch2019Alert = false;

    generateTwoFloorMaze();
    spawnBots();

    const rawName = (select('#player-name').value || 'NAMIB-01').trim().toUpperCase().slice(0, 14);
    const p1Name = rawName || 'NAMIB-01';

    if (mode === 'duo') {
      gameState.floors[0][GRID_ROWS - 2][1] = TILE.FLOOR;
      gameState.floors[0][GRID_ROWS - 2][2] = TILE.FLOOR;
      gameState.players = [
        createPlayer('p1', p1Name, 1, 1, 0, '#e5a00d'),
        createPlayer('p2', 'NAMIB-02', 1, GRID_ROWS - 2, 0, '#22c55e')
      ];
    } else {
      gameState.players = [createPlayer('p1', mode === 'spectator' ? 'PILOTE-AUTO' : p1Name, 1, 1, 0, '#e5a00d')];
    }

    select('#arena-overlay').hidden = true;
    select('#overlay-start').hidden = true;
    select('#overlay-end').hidden = true;
    select('#overlay-end').classList.remove('is-defeat');
    select('#tactical-drawer').hidden = true;
    select('#runway-prompt').hidden = true;
    select('#app-root').classList.remove('is-escaping');
    select('#fade-curtain').style.opacity = '0';
    select('#floor-tabs').hidden = false;
    select('#minimap-title').textContent = 'RADAR 2D';
    select('#btn-drawer').setAttribute('aria-expanded', 'false');
    select('#spectator-banner').hidden = mode !== 'spectator';
    updateSpectatorUI();
    syncPlayerRoleWithServer();

    select('#event-log').textContent = '';
    pushEventLog('4 ETAGES : NIV 0 -> NIV 3 -> PORTAIL H · SHIFT DASH', 'accent');
    if (mode === 'duo') pushEventLog('DUO LOCAL · P1 ZQSD + ESPACE · P2 FLÈCHES + ENTRÉE', 'good');
    updateSequenceUI();
    updateHUD();
    startSoundtrack();
  }

  function finishRun(extracted, winner, failReason = 'time') {
    if (!gameState.running) {
      return;
    }
    gameState.running = false;
    stopSoundtrack();
    select('#runway-prompt').hidden = true;
    select('#app-root').classList.remove('is-escaping');

    if (document.pointerLockElement === viewCanvas) {
      document.exitPointerLock();
    }

    if (!extracted) {
      audioFX.defeat();
    }

    const p1 = winner || gameState.players[0];
    const runTime = Number(gameState.elapsed.toFixed(1));

    if (gameState.mode !== 'spectator') {
      sendWsMessage({ type: 'stopStream', sessionId: MY_SESSION_ID });
    }
    if (gameState.mode !== 'spectator' && p1) {
      const scoreEntry = {
        name: p1.name,
        score: p1.score,
        doors: p1.platesTriggered,
        clicks: p1.shotsFired,
        time: extracted ? runTime : RUN_DURATION,
        extracted: Boolean(extracted)
      };
      if (extracted && templeRunId && window.parent !== window) {
        saveLeaderboardEntry(scoreEntry).then(() => {
          window.parent.postMessage({
            type: 'namib:temple-laser-result',
            templeId: templeRunId,
            outcome: 'extracted',
            score: scoreEntry.score,
            name: scoreEntry.name,
          }, window.location.origin);
        });
      } else {
        saveLeaderboardEntry(scoreEntry);
      }
    }

    const endCard = select('#overlay-end');
    endCard.classList.toggle('is-defeat', !extracted);

    if (extracted) {
      select('#end-tag').textContent = 'EVASION ROVER QrX16 · EXTRACTION REUSSIE';
      select('#end-title').textContent = `${p1.name} · ${p1.score} PTS`;
    } else if (failReason === 'hp') {
      select('#end-tag').textContent = 'COMBINAISON HORS SERVICE · ECHEC MISSION';
      select('#end-title').textContent = 'NEUTRALISE PAR CH2019';
    } else if (failReason === 'heat') {
      select('#end-tag').textContent = 'ALERTE PHYSIOLOGIQUE · +70°C NAMIB';
      select('#end-title').textContent = 'COUP DE CHALEUR CRITIQUE';
    } else if (failReason === 'battery') {
      select('#end-tag').textContent = 'BATTERIE QrX16 A 0% · ECHEC MISSION';
      select('#end-title').textContent = "PANNE D'EXTRACTION QrX16";
    } else {
      select('#end-tag').textContent = "FENETRE D'EXTRACTION MANQUEE";
      select('#end-title').textContent = 'TEMPS ECOULE';
    }

    const metrics = select('#end-metrics');
    metrics.textContent = '';
    const stats = [
      ['SCORE FINAL', `${p1.score} PTS`],
      ['CHRONO', `${runTime.toFixed(1)}s`],
      ['VIE / QrX16', `${Math.round(p1.hp || 0)}% / ${Math.round(currentTelemetry.battery)}%`],
      ['PLAQUES / TIRS', `${p1.platesTriggered} / ${p1.shotsFired}`]
    ];
    stats.forEach(([label, val]) => {
      const cell = document.createElement('div');
      cell.className = 'end-metric-cell';
      const s = document.createElement('span');
      s.textContent = label;
      const b = document.createElement('strong');
      b.textContent = val;
      cell.append(s, b);
      metrics.appendChild(cell);
    });

    renderLeaderboard();
    select('#arena-overlay').hidden = false;
    select('#overlay-start').hidden = true;
    select('#overlay-end').hidden = false;
  }

  let lastFrameTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (gameState.flashTimer > 0) {
      gameState.flashTimer = Math.max(0, gameState.flashTimer - dt);
      if (gameState.flashTimer === 0) {
        select('#floor-flash').hidden = true;
      }
    }

    if (gameState.running) {
      if (gameState.stage === 'runway' || gameState.stage === 'escape') {
        updateRunwayStage(dt);
        render3DScene(null);
        renderPlan2D(null);
        updateHUD();
      } else if (gameState.mode === 'spectator' && gameState.spectatorLive) {
        if (now - gameState.lastRemoteFrameAt > 3500) {
          gameState.spectatorLive = false;
          gameState.remoteSnapshot = null;
          updateSpectatorUI();
        }
        render3DScene(gameState.remoteSnapshot);
        renderPlan2D(gameState.remoteSnapshot);
        updateHUD();
      } else if (gameState.mode === 'spectator') {
        // En attente d'une partie : ne simule pas une fausse run locale.
        render3DScene(null);
        renderPlan2D(null);
        updateHUD();
      } else {
        gameState.timeLeft -= dt;
        gameState.elapsed += dt;
        gameState.phaseTimer -= dt;

        if (gameState.phaseTimer <= 0) {
          mutatePlatesPhase();
        }

        gameState.plates.forEach((plate) => {
          if (plate.cooldown > 0) {
            plate.cooldown = Math.max(0, plate.cooldown - dt);
          }
        });

        updatePlayers(dt);
        if (gameState.stage === 'maze') {
          updateBots(dt);
          updateLasers(dt);
          updateSparks(dt);

          if (currentTelemetry.battery <= 0) {
            currentTelemetry.battery = 0;
            finishRun(false, gameState.players[0], 'battery');
          } else if (gameState.timeLeft <= 0) {
            gameState.timeLeft = 0;
            finishRun(false, gameState.players[0], 'time');
          }

          if (netState.wsReady || liveChannel) {
            gameState.broadcastTick += dt;
            if (gameState.broadcastTick >= 0.06) {
              gameState.broadcastTick = 0;
              broadcastLiveFrame();
            }
          }
        }

        render3DScene(null);
        renderPlan2D(null);
        updateHUD();
      }
    }

    requestAnimationFrame(gameLoop);
  }

  /* =====================================================================
   * PLEIN ECRAN, TIROIR, FOV, SOURIS & CLAVIER
   * ===================================================================== */
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const rootEl = select('#app-root');
      if (rootEl.requestFullscreen) {
        rootEl.requestFullscreen().catch(() => {
          /* Plein ecran refuse */
        });
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {
        /* Sortie plein ecran ignoree */
      });
    }
  }

  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);
    select('#btn-fullscreen').setAttribute('aria-pressed', String(active));
    resizeViewport();
  });

  function toggleDrawer(forceState) {
    const drawer = select('#tactical-drawer');
    const nextOpen = typeof forceState === 'boolean' ? forceState : drawer.hidden;
    drawer.hidden = !nextOpen;
    select('#btn-drawer').setAttribute('aria-expanded', String(nextOpen));
    if (nextOpen && document.pointerLockElement === viewCanvas) {
      document.exitPointerLock();
    }
  }

  function toggleGuidance() {
    gameState.guidanceEnabled = !gameState.guidanceEnabled;
    select('#btn-gps').setAttribute('aria-pressed', String(gameState.guidanceEnabled));
    if (!gameState.running) {
      render3DScene(null);
      renderPlan2D(null);
    }
  }

  select('#btn-gps').addEventListener('click', toggleGuidance);
  select('#btn-fullscreen').addEventListener('click', toggleFullscreen);
  select('#btn-drawer').addEventListener('click', () => toggleDrawer());
  select('#btn-close-drawer').addEventListener('click', () => toggleDrawer(false));

  select('#fov-slider').addEventListener('input', (event) => {
    gameState.fovDeg = Number(event.target.value);
    select('#val-fov').textContent = `${gameState.fovDeg}°`;
    if (!gameState.running) {
      render3DScene(null);
      renderPlan2D(null);
    }
  });

  function chooseMode(mode) {
    gameState.selectedMode = templeRunId ? 'solo' : ['solo', 'duo', 'spectator'].includes(mode) ? mode : 'solo';
    selectAll('.mode-btn').forEach((button) => {
      const selected = button.dataset.mode === gameState.selectedMode;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-checked', String(selected));
    });
    select('#mode-controls-hint').textContent = gameState.selectedMode === 'duo'
      ? 'DUO LOCAL : P1 ZQSD / ESPACE · P2 FLÈCHES / ENTRÉE · 2 JOUEURS AU MÊME CLAVIER'
      : gameState.selectedMode === 'spectator'
        ? 'SPECTATEUR : OBSERVE UNE PARTIE EN DIRECT · CHOISIS LE PILOTE DANS LE BANDEAU'
        : 'SOLO : ZQSD · SOURIS / ESPACE TIR · SHIFT DASH';
    select('.key-hints').children[1].textContent = gameState.selectedMode === 'duo'
      ? 'PARTIE À 2 SUR LE MÊME CLAVIER · EXTRACTION ET SCORE DU VAINQUEUR ENREGISTRÉS AU CLASSEMENT'
      : gameState.selectedMode === 'spectator'
        ? 'OBSERVATION EN LIGNE · LES PARTIES ACTIVES APPARAISSENT AUTOMATIQUEMENT'
        : 'RUN INDIVIDUEL · SCORE ENREGISTRÉ DANS L’ARCHIVE PARTAGÉE';
  }

  selectAll('.mode-btn').forEach((button) => {
    button.addEventListener('click', () => chooseMode(button.dataset.mode));
  });
  chooseMode(initialMode);
  if (templeRunId) {
    const duoMode = select('.mode-btn[data-mode="duo"]');
    const spectatorMode = select('.mode-btn[data-mode="spectator"]');
    if (duoMode) duoMode.hidden = true;
    if (spectatorMode) spectatorMode.hidden = true;
    select('.mode-selector').classList.add('is-solo-only');
  }

  select('#btn-launch').addEventListener('click', () => startRun(gameState.selectedMode));
  select('#btn-replay').addEventListener('click', () => startRun(gameState.mode));
  select('#btn-restart-quick').addEventListener('click', () => {
    if (gameState.running) startRun(gameState.mode);
  });

  function returnToMenu() {
    gameState.running = false;
    gameState.stage = 'maze';
    stopSoundtrack();
    if (document.pointerLockElement === viewCanvas) {
      document.exitPointerLock();
    }
    select('#arena-overlay').hidden = false;
    select('#overlay-start').hidden = false;
    select('#overlay-end').hidden = true;
    select('#spectator-banner').hidden = true;
    sendWsMessage({ type: 'stopStream', sessionId: MY_SESSION_ID });
    sendWsMessage({ type: 'hello', role: 'menu', sessionId: MY_SESSION_ID });
    gameState.spectatorLive = false;
    gameState.remoteSnapshot = null;
    select('#runway-prompt').hidden = true;
    select('#app-root').classList.remove('is-escaping');
    select('#fade-curtain').style.opacity = '0';
  }

  select('#btn-exit-spectator').addEventListener('click', returnToMenu);

  select('#btn-menu').addEventListener('click', returnToMenu);
  select('#btn-music').addEventListener('click', (event) => {
    gameState.musicEnabled = !gameState.musicEnabled;
    event.currentTarget.setAttribute('aria-pressed', String(gameState.musicEnabled));
    if (gameState.musicEnabled && gameState.running) startSoundtrack();
    else stopSoundtrack();
  });

  select('#btn-sfx').addEventListener('click', (event) => {
    gameState.sfxEnabled = !gameState.sfxEnabled;
    event.currentTarget.setAttribute('aria-pressed', String(gameState.sfxEnabled));
  });

  select('#btn-help').addEventListener('click', () => {
    if (document.pointerLockElement === viewCanvas) {
      document.exitPointerLock();
    }
    select('#help-modal').hidden = false;
  });

  select('#btn-close-help').addEventListener('click', () => {
    select('#help-modal').hidden = true;
  });

  select('#help-modal').addEventListener('click', (event) => {
    if (event.target.id === 'help-modal') select('#help-modal').hidden = true;
  });

  selectAll('.floor-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      gameState.planFloorOverride = Number(btn.dataset.planFloor);
      renderPlan2D(gameState.spectatorLive ? gameState.remoteSnapshot : null);
    });
  });

  selectAll('.rank-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      gameState.activeRankTab = tab.dataset.rank;
      selectAll('.rank-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
      renderLeaderboard();
    });
  });

  selectAll('.sim-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sim = btn.dataset.sim;
      if (sim === 'heat') {
        currentTelemetry.groundTemp = 70;
        currentTelemetry.airTemp = 47;
        currentTelemetry.humidity = 7;
        pushEventLog('TELEMETRIE : +70°C SOL / +47°C AIR', 'bad');
      } else if (sim === 'alert') {
        currentTelemetry.ch2019Alert = true;
        audioFX.botAlert();
        pushEventLog('TELEMETRIE : ALERTE PERIMETRE CH2019', 'bad');
      } else if (sim === 'phase') {
        if (gameState.running && gameState.stage === 'maze') mutatePlatesPhase();
      } else if (sim === 'nominal') {
        currentTelemetry.groundTemp = 58;
        currentTelemetry.airTemp = 42;
        currentTelemetry.humidity = 14;
        currentTelemetry.battery = 100;
        currentTelemetry.ch2019Alert = false;
        pushEventLog('TELEMETRIE : RETOUR NOMINAL', 'good');
      }
      updateHUD();
    });
  });

  viewCanvas.addEventListener('contextmenu', (event) => {
    if (gameState.running) {
      event.preventDefault();
    }
  });

  viewCanvas.addEventListener('mousedown', (event) => {
    if (!gameState.running || (gameState.mode !== 'solo' && gameState.stage !== 'runway')) {
      return;
    }
    if (event.button === 2 && gameState.stage === 'maze') {
      event.preventDefault();
      triggerPlayerDash(gameState.players[0]);
      return;
    }
    if (event.button === 0) {
      if (gameState.stage === 'maze') {
        firePlayerLaser(gameState.players[0]);
      } else if (gameState.stage === 'runway') {
        const rw = gameState.runway;
        if (Math.hypot(rw.vehicleX - rw.playerX, rw.vehicleY - rw.playerY) < 4.5) {
          boardExtractionVehicle();
        }
      }

      if (viewCanvas.requestPointerLock && document.pointerLockElement !== viewCanvas) {
        try {
          viewCanvas.requestPointerLock();
        } catch (error) {
          /* Pointer Lock optionnel */
        }
      }
      isDraggingView = true;
      lastDragX = event.clientX;
    }
  });

  window.addEventListener('mouseup', () => {
    isDraggingView = false;
  });

  window.addEventListener('mousemove', (event) => {
    if (!gameState.running) {
      return;
    }

    if (gameState.stage === 'runway') {
      if (document.pointerLockElement === viewCanvas) {
        gameState.runway.playerAngle += event.movementX * 0.0028;
      } else if (isDraggingView) {
        const dx = event.clientX - lastDragX;
        lastDragX = event.clientX;
        gameState.runway.playerAngle += dx * 0.005;
      }
      return;
    }

    if (gameState.mode !== 'solo' || !gameState.players[0]) {
      return;
    }
    const p1 = gameState.players[0];
    const invertSign = p1.effects.invertControls > 0 ? -1 : 1;

    if (document.pointerLockElement === viewCanvas) {
      p1.angle += event.movementX * 0.0028 * invertSign;
      p1.swayX = clamp(p1.swayX - event.movementX * 0.35, -18, 18);
    } else if (isDraggingView) {
      const dx = event.clientX - lastDragX;
      lastDragX = event.clientX;
      p1.angle += dx * 0.005 * invertSign;
      p1.swayX = clamp(p1.swayX - dx * 0.45, -18, 18);
    }
  });

  document.addEventListener('keydown', (event) => {
    const tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') {
      return;
    }

    const key = event.key.toLowerCase();
    keysPressed.add(key);

    if (key === 'escape') {
      select('#help-modal').hidden = true;
      toggleDrawer(false);
      return;
    }

    if (key === 'tab') {
      event.preventDefault();
      toggleDrawer();
      return;
    }

    if (key === 'f' && select('#arena-overlay').hidden) {
      toggleFullscreen();
      return;
    }

    if (key === 'g' && select('#arena-overlay').hidden) {
      toggleGuidance();
      return;
    }

    if (!gameState.running || gameState.mode === 'spectator') {
      return;
    }

    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }

    if (gameState.stage === 'maze') {
      if (key === ' ') {
        firePlayerLaser(gameState.players[0]);
      }

      if (event.code === 'ShiftLeft' || (gameState.mode === 'solo' && key === 'shift')) {
        triggerPlayerDash(gameState.players[0]);
      }

      if (gameState.mode === 'duo' && (key === 'enter' || event.code === 'ShiftRight')) {
        if (gameState.players[1]) {
          firePlayerLaser(gameState.players[1]);
        }
      }
    }
  });

  document.addEventListener('keyup', (event) => {
    keysPressed.delete(event.key.toLowerCase());
  });

  window.addEventListener('resize', resizeViewport);

  const spectatorSelectEl = select('#spectator-select');
  spectatorSelectEl.addEventListener('change', (event) => {
    const targetId = event.target.value;
    if (!targetId) return;
    netState.watchedSessionId = targetId;
    sendWsMessage({ type: 'watch', sessionId: targetId });
  });

  window.addEventListener('beforeunload', () => {
    sendWsMessage({ type: 'stopStream', sessionId: MY_SESSION_ID });
  });

  /* Demarrage initial plein ecran */
  if (templeRunId) {
    const templeName = templeRunId === 'T1' ? 'TEMPLE DES ÉCLATS' : 'TEMPLE DU VENT';
    select('#overlay-start .overlay-tag').textContent = `${templeRunId} · ÉPREUVE SOLO · CLASSEMENT CH2019`;
    select('#overlay-start .overlay-title').textContent = templeName;
    select('#btn-launch span').textContent = 'ENTRER DANS LE TEMPLE';
    select('.key-hints').children[0].textContent = 'ZQSD · SOURIS / ESPACE TIR · SHIFT DASH';
    document.title = `${templeName} — Mission Namib`;
  }
  buildProceduralTextures();
  gameState.roofStars = generateNamibStarfield(80);
  generateTwoFloorMaze();
  gameState.players = [createPlayer('p1', 'NAMIB-01', 1, 1, 0, '#e5a00d')];
  resizeViewport();
  render3DScene(null);
  renderPlan2D(null);
  updateLeaderboardHeading();
  renderLeaderboard();
  updateHUD();
  fetchServerLeaderboard();
  connectLiveSocket();
  if (searchParams.get('launch') === '1') startRun(initialMode);
  requestAnimationFrame(gameLoop);
})();
