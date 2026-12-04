(() => {
  'use strict';

  const root = document.querySelector('#slot-root');
  if (!root) {
    return;
  }

  const select = (selector, scope = document) => scope.querySelector(selector);

  /* Icones SVG inline (trait 1.75px, zero emoji) */
  const ICONS = {
    solar: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>',
    eco: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="16" height="10" rx="2"></rect><line x1="22" y1="11" x2="22" y2="13"></line><line x1="6" y1="11" x2="6" y2="13"></line><line x1="10" y1="11" x2="10" y2="13"></line></svg>',
    tow: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="13" height="8" rx="1"></rect><path d="M16 12h4l2 2v2h-6"></path><circle cx="7" cy="18" r="2"></circle><circle cx="18" cy="18" r="2"></circle></svg>',
    boost: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>',
    wild1: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"></rect><rect x="9" y="9" width="6" height="6"></rect><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"></path></svg>',
    hydra: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path></svg>',
    shade: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18M4 20L12 4l8 16M12 12l-3 8"></path></svg>',
    elec: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>',
    ration: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v16H6z"></path><line x1="6" y1="9" x2="18" y2="9"></line><line x1="10" y1="14" x2="14" y2="14"></line></svg>',
    scatter: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5M19.1 4.9C23 8.8 23 15.1 19.1 19"></path><circle cx="12" cy="12" r="2"></circle></svg>',
    radar: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle><line x1="12" y1="12" x2="19" y2="5"></line></svg>',
    storm: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"></path><polyline points="13 11 9 17 15 17 11 23"></polyline></svg>',
    beacon: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
    passive: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>',
    wild3: '<svg class="slot-symbol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><polyline points="9 12 11 14 15 10"></polyline></svg>',
    audioOn: '<svg class="slot-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>',
    audioOff: '<svg class="slot-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>',
    compass: '<svg class="slot-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>'
  };

  const REEL_SYMBOLS = [
    [
      { id: 'solar', label: 'Solaire', tag: null, wild: false, scatter: false },
      { id: 'eco', label: 'Mode Éco', tag: null, wild: false, scatter: false },
      { id: 'tow', label: 'QrX16', tag: null, wild: false, scatter: false },
      { id: 'boost', label: 'Boost 4x4', tag: null, wild: false, scatter: false },
      { id: 'wild1', label: 'Pilote IA', tag: 'WILD', wild: true, scatter: false }
    ],
    [
      { id: 'hydra', label: 'Hydra Max', tag: null, wild: false, scatter: false },
      { id: 'shade', label: 'Abri', tag: null, wild: false, scatter: false },
      { id: 'elec', label: 'Électro', tag: null, wild: false, scatter: false },
      { id: 'ration', label: 'Ration', tag: null, wild: false, scatter: false },
      { id: 'scatter', label: 'QG Star', tag: 'BONUS', wild: false, scatter: true }
    ],
    [
      { id: 'radar', label: 'Radar', tag: null, wild: false, scatter: false },
      { id: 'storm', label: 'Orage', tag: null, wild: false, scatter: false },
      { id: 'beacon', label: 'Balise', tag: null, wild: false, scatter: false },
      { id: 'passive', label: 'Veille', tag: null, wild: false, scatter: false },
      { id: 'wild3', label: 'Bouclier', tag: 'WILD', wild: true, scatter: false }
    ]
  ];

  const DEFAULT_TELEMETRY = {
    groundTemp: 58,
    airTemp: 42,
    humidity: 14,
    battery: 80,
    water: 70,
    snake: false
  };

  const AI_STORAGE_KEY = 'slot_namib_ai_profile_v1';
  const CASINO_STORAGE_KEY = 'slot_namib_casino_state_v1';

  const createDefaultAIProfile = () => ({
    spins: 0,
    applied: 0,
    busts: 0,
    allInSpins: 0,
    gamblesWon: 0,
    gamblesLost: 0,
    reactionMsAvg: 3200,
    symbolQ: {},
    lastSuggestedHold: null
  });

  function loadAIProfile() {
    try {
      const raw = window.localStorage.getItem(AI_STORAGE_KEY);
      if (!raw) {
        return createDefaultAIProfile();
      }
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultAIProfile(),
        ...parsed,
        symbolQ: parsed && typeof parsed.symbolQ === 'object' && parsed.symbolQ !== null ? parsed.symbolQ : {}
      };
    } catch (error) {
      return createDefaultAIProfile();
    }
  }

  function saveAIProfile(profile) {
    try {
      window.localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(profile));
    } catch (error) {
      /* Stockage local indisponible */
    }
  }

  let currentTelemetry = { ...DEFAULT_TELEMETRY };
  let aiProfile = loadAIProfile();

  const state = {
    currentSymbols: [REEL_SYMBOLS[0][0], REEL_SYMBOLS[1][0], REEL_SYMBOLS[2][0]],
    heldReels: [false, false, false],
    tokens: { en: 8, wa: 8 },
    streak: 1,
    isSpinning: false,
    isGambling: false,
    isMuted: false,
    fatigueMode: false,
    slowResponseCount: 0,
    lastReadyTimestamp: Date.now(),
    lastAnalysis: null,
    displayedScore: 0,
    protocolPending: false,
    gambleUsed: false,
    gambleArmed: false,
    gambleJackpotWonThisRaid: false,
    lastVigilanceRewardAt: 0
  };

  function saveCasinoState() {
    try {
      window.localStorage.setItem(CASINO_STORAGE_KEY, JSON.stringify({ tokens: state.tokens, streak: state.streak, gambleJackpotWonThisRaid: state.gambleJackpotWonThisRaid }));
    } catch (error) {
      /* Stockage local indisponible */
    }
  }

  function restoreCasinoState() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(CASINO_STORAGE_KEY) || 'null');
      const energy = Number(saved?.tokens?.en);
      const water = Number(saved?.tokens?.wa);
      const streak = Number(saved?.streak);
      if (Number.isFinite(energy)) state.tokens.en = Math.max(0, Math.min(15, energy));
      if (Number.isFinite(water)) state.tokens.wa = Math.max(0, Math.min(15, water));
      if (Number.isFinite(streak)) state.streak = Math.max(1, Math.min(5, Math.trunc(streak)));
      state.gambleJackpotWonThisRaid = Boolean(saved?.gambleJackpotWonThisRaid);
    } catch (error) {
      /* Sauvegarde absente ou illisible */
    }
  }

  restoreCasinoState();

  const emitEvent = (eventName, detail) => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  };

  const getVolatility = () => {
    const selected = root.querySelector('input[name="slot-vol"]:checked');
    return selected ? selected.value : 'prudent';
  };

  const prefersReducedMotion = () => {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const sigmoid = (x) => 1 / (1 + Math.exp(-x));

  /* ---------- Synthese audio casino & desert ---------- */
  let audioContext = null;

  function playTone(frequency, duration = 0.08, waveType = 'triangle', volume = 0.05, delay = 0) {
    if (state.isMuted) {
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioContext = audioContext || new AudioCtx();
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }

      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      const startTime = audioContext.currentTime + delay;

      oscillator.type = waveType;
      oscillator.frequency.setValueAtTime(frequency, startTime);
      gainNode.gain.setValueAtTime(volume, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + duration);
    } catch (error) {
      /* Audio bloque */
    }
  }

  const audioFeedback = {
    tick: () => playTone(190 + Math.random() * 55, 0.028, 'square', 0.018),
    reelStop: (isSpecial) => {
      if (isSpecial) {
        playTone(587, 0.09, 'triangle', 0.08, 0);
        playTone(880, 0.14, 'sine', 0.08, 0.06);
      } else {
        playTone(145, 0.065, 'triangle', 0.09);
      }
    },
    teaseBeat: (step) => playTone(260 + step * 35, 0.07, 'sine', 0.065),
    holdToggle: () => playTone(720, 0.035, 'sine', 0.055),
    jackpot: () => {
      [523, 659, 784, 1046, 1318].forEach((freq, i) => {
        playTone(freq, 0.17, 'triangle', 0.085, i * 0.075);
      });
    },
    bust: () => {
      [300, 230, 155].forEach((freq, i) => {
        playTone(freq, 0.2, 'sawtooth', 0.065, i * 0.13);
      });
    }
  };

  function speakReadout(text) {
    if (state.isMuted || !state.fatigueMode || !window.speechSynthesis) {
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'fr-FR';
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      /* Synthese vocale indisponible */
    }
  }

  function setModuleMuted(muted) {
    state.isMuted = Boolean(muted);
    const button = select('#slot-mute');
    button.setAttribute('aria-pressed', String(state.isMuted));
    button.setAttribute('aria-label', state.isMuted ? 'Activer les sons S.L.O.T.' : 'Couper les sons S.L.O.T.');
    button.innerHTML = state.isMuted ? ICONS.audioOff : ICONS.audioOn;
    if (state.isMuted && window.speechSynthesis) window.speechSynthesis.cancel();
  }

  window.addEventListener('cockpit:sound-toggle', (event) => {
    setModuleMuted(event.detail?.enabled === false);
  });

  /* ---------- Effets visuels (particules, jetons flottants, compteur) ---------- */
  function spawnJackpotSparks(count = 22) {
    if (prefersReducedMotion()) {
      return;
    }

    const container = select('#slot-particles');
    container.innerHTML = '';

    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement('span');
      spark.className = 'slot-spark';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const distance = 70 + Math.random() * 140;
      spark.style.setProperty('--dx', `${Math.round(Math.cos(angle) * distance)}px`);
      spark.style.setProperty('--dy', `${Math.round(Math.sin(angle) * distance)}px`);
      spark.style.background = i % 3 === 0 ? 'var(--slot-oasis)' : 'var(--slot-sand)';
      container.appendChild(spark);
    }

    setTimeout(() => {
      container.innerHTML = '';
    }, 900);
  }

  function animateTokenDelta(type, delta) {
    if (!delta) {
      return;
    }

    const chipEl = select(type === 'en' ? '#slot-chip-en' : '#slot-chip-wa');
    const floatEl = select(type === 'en' ? '#slot-float-en' : '#slot-float-wa');

    floatEl.textContent = delta > 0 ? `+${delta}` : `${delta}`;
    floatEl.className = 'slot-chip-float';
    chipEl.classList.remove('slot-chip-pop');
    void floatEl.offsetWidth;

    floatEl.classList.add(delta > 0 ? 'slot-float-up' : 'slot-float-down');
    chipEl.classList.add('slot-chip-pop');
  }

  function animateScoreValue(targetScore) {
    const scoreEl = select('#slot-score');
    if (prefersReducedMotion()) {
      state.displayedScore = targetScore;
      scoreEl.textContent = `${targetScore}%`;
      return;
    }

    const startScore = state.displayedScore;
    const startTime = performance.now();
    const duration = 480;

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startScore + (targetScore - startScore) * eased);
      scoreEl.textContent = `${current}%`;

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        state.displayedScore = targetScore;
      }
    };

    requestAnimationFrame(tick);
  }

  function triggerImpactJolt() {
    if (prefersReducedMotion()) {
      return;
    }
    const deckEl = select('#slot-deck');
    deckEl.classList.remove('slot-deck-impact');
    void deckEl.offsetWidth;
    deckEl.classList.add('slot-deck-impact');
  }

  /* ---------- IA adaptative : renforcement simplifié, score logistique & Croupier ---------- */
  function updateSymbolReinforcement(symbols, rewardSignal) {
    const alpha = 0.28;
    symbols.forEach((symbol) => {
      const currentQ = typeof aiProfile.symbolQ[symbol.id] === 'number' ? aiProfile.symbolQ[symbol.id] : 0;
      aiProfile.symbolQ[symbol.id] = Number(clamp(currentQ + alpha * (rewardSignal - currentQ), -1.5, 1.5).toFixed(3));
    });
    saveAIProfile(aiProfile);
  }

  function getPlayerRiskStyle() {
    if (aiProfile.spins < 2) {
      return 'calibrage';
    }
    const allInRate = aiProfile.allInSpins / aiProfile.spins;
    if (allInRate >= 0.55) {
      return 'audacieux';
    }
    if (allInRate <= 0.2) {
      return 'prudent';
    }
    return 'équilibré';
  }

  function computeSymbolWeights(reelIndex) {
    const weights = {};
    const riskStyle = getPlayerRiskStyle();

    REEL_SYMBOLS[reelIndex].forEach((symbol) => {
      const base = (symbol.wild || symbol.scatter) ? 0.65 : 1.0;
      const learnedQ = typeof aiProfile.symbolQ[symbol.id] === 'number' ? aiProfile.symbolQ[symbol.id] : 0;
      /* Pondération de type bandit : favorise les protocoles qui ont été utiles */
      const adaptiveFactor = Math.exp(learnedQ * 0.45);
      weights[symbol.id] = base * adaptiveFactor;
    });

    const scale = (id, factor) => {
      if (Object.prototype.hasOwnProperty.call(weights, id)) {
        weights[id] *= factor;
      }
    };

    const extremeHeat = currentTelemetry.groundTemp >= 65 || currentTelemetry.airTemp >= 45;
    if (extremeHeat) {
      scale('hydra', 3.0);
      scale('shade', 2.8);
      scale('elec', 2.1);
      scale('boost', 0.25);
      scale('ration', 0.3);
    }

    if (currentTelemetry.humidity <= 10) {
      scale('hydra', 1.7);
      scale('elec', 1.5);
    }

    if (currentTelemetry.battery < 25) {
      scale('solar', 3.2);
      scale('eco', 2.7);
      scale('boost', 0.2);
    }

    if (currentTelemetry.water < 25) {
      scale('hydra', 2.8);
      scale('elec', 2.3);
      scale('ration', 0.35);
    }

    if (currentTelemetry.snake) {
      scale('radar', 4.0);
      scale('wild3', 2.3);
      scale('passive', 0.12);
    }

    if (getVolatility() === 'allin') {
      scale('boost', 2.0);
      scale('wild1', 2.1);
      scale('wild3', 2.1);
      scale('scatter', 2.0);
    } else {
      scale('eco', 1.4);
      scale('shade', 1.4);
      scale('solar', 1.3);
    }

    /* Contre-equilibrage IA si joueur trop audacieux en zone critique */
    if (riskStyle === 'audacieux' && (extremeHeat || currentTelemetry.battery < 25 || currentTelemetry.water < 25)) {
      scale('shade', 1.25);
      scale('eco', 1.25);
    }

    return weights;
  }

  function pickWeightedSymbol(reelIndex) {
    const weights = computeSymbolWeights(reelIndex);
    const pool = REEL_SYMBOLS[reelIndex];
    const total = pool.reduce((sum, s) => sum + weights[s.id], 0);
    let cursor = Math.random() * total;

    for (const symbol of pool) {
      cursor -= weights[symbol.id];
      if (cursor <= 0) {
        return symbol;
      }
    }

    return pool[0];
  }

  function computeGambleWinChance(analysis) {
    if (state.gambleJackpotWonThisRaid) return 0;
    const score = analysis ? analysis.score : 50;
    const heatPenalty = (currentTelemetry.groundTemp >= 56 || currentTelemetry.airTemp >= 46) ? -0.01 : 0;
    const riskPenalty = getVolatility() === 'allin' ? -0.01 : 0;
    // At most one jackpot per expedition; the advertised odds remain a real, independent draw.
    const prob = 0.03 + ((score - 50) / 100) * 0.02 + heatPenalty + riskPenalty;
    return clamp(Number(prob.toFixed(2)), 0.01, 0.04);
  }

  /* Evaluation d'un symbole sur un rouleau pour recommander un HOLD tactique */
  function evaluateSuggestedHold(combo, telemetry) {
    let bestIndex = null;
    let bestUtility = 0;

    combo.forEach((symbol, index) => {
      if (state.heldReels[index]) {
        return;
      }
      let utility = 0;
      if (symbol.wild) {
        utility += 3.2;
      }
      if (telemetry.snake && symbol.id === 'radar') {
        utility += 3.5;
      }
      if ((telemetry.groundTemp >= 65 || telemetry.airTemp >= 45) && ['hydra', 'shade', 'elec'].includes(symbol.id)) {
        utility += 2.6;
      }
      if (telemetry.battery < 25 && ['solar', 'eco'].includes(symbol.id)) {
        utility += 2.8;
      }
      if (telemetry.water < 25 && ['hydra', 'elec'].includes(symbol.id)) {
        utility += 2.6;
      }
      if (symbol.id === 'solar' || symbol.id === 'shade') {
        utility += 1.0;
      }
      if (utility > bestUtility) {
        bestUtility = utility;
        bestIndex = index;
      }
    });

    return bestUtility >= 2.2 ? bestIndex : null;
  }

  function finalizeAnalysis(scoreInput, textInput, context) {
    const { alertBadge, volatility, customTitle } = context;
    let score = clamp(Math.round(scoreInput), 5, 99);
    if (alertBadge) {
      score = Math.min(score, 24);
    }

    let status = 'ok';
    if (alertBadge || score < 30) {
      status = 'bust';
    } else if (score >= 80) {
      status = 'jackpot';
    }

    const baseMult = volatility === 'allin' ? 2.5 : 1.0;
    const streakBonus = state.streak > 1 ? 1 + (state.streak - 1) * 0.5 : 1;
    const totalMult = status === 'bust' ? 'BUST' : `x${(baseMult * streakBonus).toFixed(1)}`;
    const title = customTitle || alertBadge || (status === 'jackpot' ? 'JACKPOT' : status === 'bust' ? 'RISQUE' : 'VIABLE');

    return {
      score,
      status,
      title,
      multiplier: totalMult,
      text: textInput,
      alertBadge
    };
  }

  /* Modele probabiliste logistique (survie) + regles metier critiques Namib */
  function calculateSurvivalOdds(combo, telemetry, volatility) {
    const ids = combo.map((s) => s.id);
    const has = (...targets) => targets.some((id) => ids.includes(id));
    const wilds = combo.filter((s) => s.wild).length;
    const extremeHeat = telemetry.groundTemp >= 65 || telemetry.airTemp >= 45;

    /* Combinaison lineaire de variables normalisees -> probabilite sigmoide */
    let logit = 0.15;
    logit -= ((telemetry.groundTemp - 55) / 20) * 0.55;
    logit -= ((telemetry.airTemp - 40) / 15) * 0.35;
    logit -= ((20 - Math.min(20, telemetry.humidity)) / 20) * 0.25;
    logit += ((telemetry.battery - 50) / 50) * 0.35;
    logit += ((telemetry.water - 50) / 50) * 0.35;

    let verdict = 'Équilibre opérationnel validé pour ce secteur.';
    let alertBadge = null;

    if (has('boost') && has('ration') && extremeHeat) {
      alertBadge = 'COUP DE CHALEUR';
      verdict = `4x4 + Ration sous ${telemetry.groundTemp}°C : risque vital.`;
      logit -= 2.2;
    } else if (has('boost') && telemetry.battery < 20) {
      alertBadge = 'PANNE QrX16';
      verdict = `Batterie ${telemetry.battery}% : le boost vide QrX16.`;
      logit -= 2.0;
    } else if (telemetry.snake && has('passive') && !has('radar', 'wild3')) {
      alertBadge = 'ALERTE SERPENT';
      verdict = 'CH2019 signale un serpent : activez le radar.';
      logit -= 2.1;
    }

    if (extremeHeat && has('hydra', 'elec', 'shade')) {
      logit += 1.05;
      verdict = 'Protection thermique validée face au Namib.';
    } else if (extremeHeat && !has('wild1', 'wild3')) {
      logit -= 0.75;
      if (!alertBadge) {
        verdict = 'Exposition thermique élevée : privilégiez Abri ou Hydra.';
      }
    }

    if (telemetry.battery < 25 && has('solar', 'eco')) {
      logit += 0.95;
      verdict = 'Sauvegarde batterie QrX16 optimale.';
    }

    if (telemetry.water < 25 && has('hydra', 'elec')) {
      logit += 0.85;
      verdict = 'Réserve hydrique sécurisée.';
    }

    if (telemetry.snake && has('radar', 'wild3')) {
      logit += 1.2;
      verdict = 'Menace serpent verrouillée par CH2019.';
    }

    if (has('solar') && has('shade')) {
      logit += 0.65;
      verdict = 'Combo stationnaire : recharge solaire à l’ombre.';
    }

    if (has('beacon', 'storm')) {
      logit += 0.32;
    }

    logit += wilds * 0.72;
    logit += volatility === 'allin' ? -0.28 : 0.2;

    const score = Math.round(sigmoid(logit) * 94 + 5);
    return finalizeAnalysis(score, verdict, { alertBadge, volatility });
  }

  function buildAICroupierGuidance(analysis, combo) {
    const suggestedHold = evaluateSuggestedHold(combo, currentTelemetry);
    aiProfile.lastSuggestedHold = suggestedHold;

    const gambleProb = computeGambleWinChance(analysis);
    const gamblePct = Math.round(gambleProb * 100);
    const riskStyle = getPlayerRiskStyle();

    if (state.gambleJackpotWonThisRaid) {
      return { tag: 'IA · GAIN SÉCURISÉ', isBluff: false, text: 'Jackpot déjà remporté sur ce raid. Encaissez et gardez vos réserves.', suggestedHold };
    }

    if (analysis.status === 'bust') {
      if (suggestedHold !== null) {
        return {
          tag: 'IA · CONSEIL',
          isBluff: false,
          text: `Verrouillez HOLD ${suggestedHold + 1} (${combo[suggestedHold].label}) avant de relancer.`,
          suggestedHold
        };
      }
      return {
        tag: 'IA · ALERTE',
        isBluff: false,
        text: `Profil ${riskStyle} détecté : basculez en PRUDENT pour sécuriser la survie.`,
        suggestedHold: null
      };
    }

    /* Le Croupier IA peut conseiller rationnellement OU tenter un bluff tactique sur le Quitte ou Double */
    const evPositive = gambleProb >= 0.5;
    const shouldBluff = !evPositive && riskStyle !== 'prudent' && Math.random() < 0.35;

    if (shouldBluff) {
      return {
        tag: 'CROUPIER · BLUFF ?',
        isBluff: true,
        text: `Cote réelle ${gamblePct}%… « Tapis sur le Quitte ou Double ? » (attention : espérance négative).`,
        suggestedHold
      };
    }

    if (evPositive) {
      return {
        tag: 'IA · COTE EV+',
        isBluff: false,
        text: `Quitte ou Double favorable (${gamblePct}% estimés) · ou encaissez pour la série x${Math.min(5, state.streak + 1)}.`,
        suggestedHold
      };
    }

    return {
      tag: 'IA · PRUDENCE',
      isBluff: false,
      text: `Quitte ou Double risqué (${gamblePct}%). Encaisser le protocole reste l'option optimale.`,
      suggestedHold
    };
  }

  function setAIBar(tag, text, isBluff = false) {
    const bar = select('#slot-ai-bar');
    const tagEl = select('#slot-ai-tag');
    const hintEl = select('#slot-ai-hint');
    if (!bar || !tagEl || !hintEl) {
      return;
    }

    bar.classList.toggle('slot-ai-bluff', Boolean(isBluff));
    tagEl.textContent = tag;
    hintEl.textContent = text;
  }

  function highlightSuggestedHold(index) {
    root.querySelectorAll('.slot-hold').forEach((button) => {
      const isSuggested = index !== null && Number(button.dataset.i) === index && !state.heldReels[index];
      button.classList.toggle('slot-hold-suggested', isSuggested);
    });
  }

  async function getAIAnalysis(combo, telemetry) {
    const volatility = getVolatility();
    const localResult = calculateSurvivalOdds(combo, telemetry, volatility);

    if (!window.SLOT_LLM_ENDPOINT || !navigator.onLine) {
      return { ...localResult, source: 'local-logistic' };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const response = await fetch(window.SLOT_LLM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          combo: combo.map((s) => s.label),
          telemetry,
          volatility,
          playerProfile: {
            spins: aiProfile.spins,
            riskStyle: getPlayerRiskStyle(),
            reactionMsAvg: Math.round(aiProfile.reactionMsAvg)
          }
        })
      });

      clearTimeout(timeoutId);
      if (!response.ok) {
        return { ...localResult, source: 'local-logistic' };
      }

      const data = await response.json();
      const mergedScore = Number.isFinite(Number(data.score)) ? Number(data.score) : localResult.score;
      const mergedText = data.text ? String(data.text).slice(0, 180) : localResult.text;
      const customTitle = data.title ? String(data.title).slice(0, 24).toUpperCase() : null;

      /* Recalcul coherent du statut, badge et multiplicateur apres reponse LLM */
      const finalized = finalizeAnalysis(mergedScore, mergedText, {
        alertBadge: localResult.alertBadge,
        volatility,
        customTitle
      });

      return {
        ...finalized,
        advice: data.advice ? String(data.advice).slice(0, 160) : null,
        source: 'llm'
      };
    } catch (error) {
      return { ...localResult, source: 'local-logistic' };
    }
  }

  /* ---------- Cylindres 3-lignes & animation d'anticipation ---------- */
  function getNeighborSymbol(reelIndex, symbol, offset) {
    const pool = REEL_SYMBOLS[reelIndex];
    const index = pool.findIndex((item) => item.id === symbol.id);
    const safeIndex = index === -1 ? 0 : index;
    return pool[(safeIndex + offset + pool.length) % pool.length];
  }

  function buildSymbolMarkup(symbol) {
    const variantClass = symbol.wild
      ? ' slot-symbol-wild'
      : symbol.scatter
        ? ' slot-symbol-scatter'
        : '';

    const tagMarkup = symbol.tag
      ? `<span class="slot-symbol-tag">${symbol.tag}</span>`
      : '';

    return `
      <div class="slot-symbol${variantClass}">
        ${ICONS[symbol.id] || ''}
        <span class="slot-symbol-label">${symbol.label}</span>
        ${tagMarkup}
      </div>
    `;
  }

  function renderStaticReel(reelIndex, centerSymbol) {
    const reelEl = select(`#slot-reel-${reelIndex}`);
    const stripEl = select(`#slot-strip-${reelIndex}`);
    const above = getNeighborSymbol(reelIndex, centerSymbol, -1);
    const below = getNeighborSymbol(reelIndex, centerSymbol, 1);

    stripEl.style.transition = 'none';
    stripEl.innerHTML = [above, centerSymbol, below].map(buildSymbolMarkup).join('');
    stripEl.style.transform = 'translateY(calc(var(--slot-offset) - 1 * var(--slot-item-h)))';
    reelEl.setAttribute('aria-label', centerSymbol.label);
  }

  function animateReel(reelIndex, targetSymbol, durationMs, isTease) {
    return new Promise((resolve) => {
      const reelEl = select(`#slot-reel-${reelIndex}`);
      const stripEl = select(`#slot-strip-${reelIndex}`);

      if (prefersReducedMotion()) {
        renderStaticReel(reelIndex, targetSymbol);
        audioFeedback.reelStop(targetSymbol.wild || targetSymbol.scatter);
        resolve();
        return;
      }

      const pool = REEL_SYMBOLS[reelIndex];
      const current = state.currentSymbols[reelIndex];
      const steps = isTease ? 24 : 13 + reelIndex * 3;
      const sequence = [getNeighborSymbol(reelIndex, current, -1), current];

      for (let i = 0; i < steps; i += 1) {
        sequence.push(pool[Math.floor(Math.random() * pool.length)]);
      }
      sequence.push(targetSymbol);
      sequence.push(getNeighborSymbol(reelIndex, targetSymbol, 1));

      stripEl.style.transition = 'none';
      stripEl.innerHTML = sequence.map(buildSymbolMarkup).join('');
      stripEl.style.transform = 'translateY(calc(var(--slot-offset) - 1 * var(--slot-item-h)))';
      void stripEl.offsetHeight;

      reelEl.classList.add('slot-spinning');
      if (isTease) {
        reelEl.classList.add('slot-tease');
      }

      const targetIndex = sequence.length - 2;
      const curve = isTease
        ? 'cubic-bezier(0.08, 0.92, 0.2, 1.04)'
        : 'cubic-bezier(0.14, 0.86, 0.28, 1.05)';

      stripEl.style.transition = `transform ${durationMs}ms ${curve}`;
      stripEl.style.transform = `translateY(calc(var(--slot-offset) - ${targetIndex} * var(--slot-item-h)))`;

      let teaseTimer = null;
      if (isTease) {
        let beatStep = 0;
        teaseTimer = setInterval(() => {
          beatStep += 1;
          audioFeedback.teaseBeat(beatStep);
        }, 190);
      }

      let finished = false;
      const finish = () => {
        if (finished) {
          return;
        }
        finished = true;
        if (teaseTimer) {
          clearInterval(teaseTimer);
        }
        reelEl.classList.remove('slot-spinning', 'slot-tease');
        renderStaticReel(reelIndex, targetSymbol);

        const isSpecial = targetSymbol.wild || targetSymbol.scatter;
        audioFeedback.reelStop(isSpecial);
        if (isSpecial) {
          triggerImpactJolt();
        }
        resolve();
      };

      stripEl.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, durationMs + 90);
    });
  }

  /* ---------- Rendu UI & telemetrie (securise XSS) ---------- */
  function setVerdict(badge, text, status = '') {
    const box = select('#slot-result');
    box.className = 'slot-verdict' + (status === 'jackpot' ? ' slot-jackpot' : status === 'bust' ? ' slot-bust' : '');
    box.textContent = '';

    const badgeEl = document.createElement('span');
    badgeEl.className = 'slot-verdict-badge';
    badgeEl.textContent = String(badge);

    const textEl = document.createElement('span');
    textEl.className = 'slot-verdict-text';
    textEl.textContent = String(text);

    box.append(badgeEl, textEl);
  }

  function formatRewardTag(reward) {
    const parts = [];
    if (reward.energy !== 0) {
      parts.push(`${reward.energy > 0 ? '+' : ''}${reward.energy} EN`);
    }
    if (reward.water !== 0) {
      parts.push(`${reward.water > 0 ? '+' : ''}${reward.water} EAU`);
    }
    return parts.length ? ` (${parts.join(' · ')})` : '';
  }

  function computeProtocolReward() {
    const ids = state.currentSymbols.map((s) => s.id);
    let energy = 0;
    let water = 0;

    if (ids.includes('solar') || ids.includes('eco')) {
      energy += 2;
    } else if (ids.includes('wild1')) {
      energy += 1;
    }

    if (ids.includes('boost')) {
      energy -= 1;
    }

    if (ids.includes('hydra') || ids.includes('shade') || ids.includes('elec')) {
      water += 1;
    }

    if (ids.includes('radar') || ids.includes('wild3')) {
      if (currentTelemetry.snake) {
        energy += 1;
      }
    }

    if (state.lastAnalysis && state.lastAnalysis.status === 'jackpot') {
      energy += 1;
    }

    /* Bonus de serie concret (aligne avec le badge serie affiche) */
    if (state.streak >= 3) {
      if (state.tokens.wa < state.tokens.en || currentTelemetry.water < 35) {
        water += 1;
      } else {
        energy += 1;
      }
    }

    if (getVolatility() === 'allin') {
      energy = energy > 0 ? energy + 1 : energy;
      water = water > 0 ? water + 1 : water;
    }

    /* Garantit qu'un protocole viable apporte au moins +1 sur la ressource la plus basse */
    if (state.lastAnalysis && state.lastAnalysis.status !== 'bust' && energy <= 0 && water <= 0) {
      if (state.tokens.wa < state.tokens.en) {
        water = 1;
      } else {
        energy = 1;
      }
    }

    return { energy, water };
  }

  function renderUI() {
    select('#slot-val-heat').textContent = `${currentTelemetry.groundTemp}°/${currentTelemetry.airTemp}°`;
    select('#slot-val-battery').textContent = `${currentTelemetry.battery}%`;
    select('#slot-val-water').textContent = `${currentTelemetry.water}%`;
    select('#slot-val-snake').textContent = currentTelemetry.snake ? 'SERPENT' : 'RAS';

    const heatAlert = currentTelemetry.groundTemp >= 65 || currentTelemetry.airTemp >= 46;
    const heatWarn = currentTelemetry.groundTemp >= 60;
    select('#slot-pill-heat').className = 'slot-pill' + (heatAlert ? ' slot-pill-alert' : heatWarn ? ' slot-pill-warn' : '');
    select('#slot-pill-bat').className = 'slot-pill' + (currentTelemetry.battery < 25 ? ' slot-pill-alert' : '');
    select('#slot-pill-water').className = 'slot-pill' + (currentTelemetry.water < 25 ? ' slot-pill-alert' : '');
    select('#slot-pill-snake').className = 'slot-pill' + (currentTelemetry.snake ? ' slot-pill-alert' : '');

    root.classList.toggle('slot-heatwave', heatAlert);
    root.classList.toggle('slot-mode-allin', getVolatility() === 'allin');
    root.classList.toggle('slot-fatigue', state.fatigueMode);

    select('#slot-en').textContent = state.tokens.en;
    select('#slot-wa').textContent = state.tokens.wa;
    select('#slot-streak-val').textContent = `x${state.streak}`;
    select('#slot-streak').classList.toggle('slot-streak-hot', state.streak >= 2);
    select('#slot-fatigue-badge').hidden = !state.fatigueMode;

    const isAllIn = getVolatility() === 'allin';
    const lackWaterForAllIn = isAllIn && state.tokens.wa < 1;
    const canSpin = state.tokens.en >= 1 && !lackWaterForAllIn;
    select('#slot-spin').disabled = state.isSpinning || state.isGambling || !canSpin;
    root.querySelectorAll('input[name="slot-vol"]').forEach((input) => { input.disabled = state.isSpinning || state.isGambling || state.protocolPending; });
    select('#slot-recharge').hidden = state.tokens.en > 0;

    const showDecisions = state.protocolPending && !state.isSpinning && !state.isGambling;
    select('#slot-decision-row').hidden = !showDecisions;

    if (showDecisions) {
      const preview = computeProtocolReward();
      const hasPositiveGain = preview.energy > 0 || preview.water > 0;
      const winChance = Math.round(computeGambleWinChance(state.lastAnalysis) * 100);
      const terms = select('#slot-gamble-terms');
      terms.hidden = !hasPositiveGain || !state.gambleArmed;
      const stake = getVolatility() === 'allin' ? '1 Énergie + 1 Eau (ALL-IN), déjà dépensés' : '1 jeton Énergie, déjà dépensé';
      const doubled = { energy: Math.max(0, preview.energy) * 2, water: Math.max(0, preview.water) * 2 };
      terms.textContent = `MISE : ${stake}. CHANCE : ${winChance}%. Un seul jackpot est possible par expédition. SÛR : ${formatRewardTag(preview) || 'aucun gain positif'}. Pari gagné : ${formatRewardTag(doubled) || 'gain x2'}; perdu : protocole annulé, −18% batterie, −12% eau, mise conservée par la maison et série remise à zéro. 1 EN = +3% batterie; 1 EAU = +2% eau.`;
      select('#slot-validate').textContent = `ENCAISSER${formatRewardTag(preview)}`;
      select('#slot-gamble-btn').disabled = state.gambleUsed || state.gambleJackpotWonThisRaid || !hasPositiveGain;
      select('#slot-gamble-btn').textContent = state.gambleJackpotWonThisRaid ? 'JACKPOT DU RAID DÉJÀ PRIS' : !hasPositiveGain ? 'PAS DE BONUS x2' : state.gambleArmed ? `CONFIRMER LE RISQUE · ${winChance}%` : 'AFFICHER CHANCE ET PERTE';
    } else {
      select('#slot-gamble-terms').hidden = true;
      select('#slot-gamble-btn').disabled = state.gambleUsed || state.gambleJackpotWonThisRaid;
      if (state.gambleJackpotWonThisRaid) select('#slot-gamble-btn').textContent = 'JACKPOT DU RAID DÉJÀ PRIS';
    }

    const aiMetaEl = select('#slot-ai-meta');
    if (aiMetaEl) {
      const modeLabel = window.SLOT_LLM_ENDPOINT ? 'IA hybride (LLM + adaptatif)' : 'IA locale adaptative';
      aiMetaEl.textContent = `${modeLabel} · ${aiProfile.spins} tirage${aiProfile.spins > 1 ? 's' : ''} · profil ${getPlayerRiskStyle()}`;
    }
  }

  function setFatigueMode(enabled, reason) {
    if (enabled === state.fatigueMode) {
      return;
    }

    state.fatigueMode = enabled;
    renderUI();

    if (enabled) {
      setVerdict('FATIGUE', `Mode haute visibilité activé (${reason}).`, 'bust');
      speakReadout(`Mode fatigue extrême activé. ${reason}.`);
    }
  }

  function evaluateFatigue() {
    const heatCritical = currentTelemetry.groundTemp >= 65 || currentTelemetry.airTemp >= 46;
    const slowCritical = state.slowResponseCount >= 2 || aiProfile.reactionMsAvg > 9500;
    const reason = heatCritical ? 'chaleur critique' : 'réaction lente';
    setFatigueMode(heatCritical || slowCritical, reason);
  }

  /* ---------- Lancement du Spin avec anticipation (Tease) ---------- */
  async function spin() {
    if (state.isSpinning || state.isGambling) {
      return;
    }

    const volatility = getVolatility();
    if (state.tokens.en < 1) {
      setVerdict('ÉNERGIE 0', 'Lancez Solaire +3 pour recharger.', 'bust');
      return;
    }

    if (volatility === 'allin' && state.tokens.wa < 1) {
      setVerdict('EAU 0', 'Repassez en Prudent pour économiser.', 'bust');
      return;
    }

    const activeReels = [0, 1, 2].filter((index) => !state.heldReels[index]);
    if (activeReels.length === 0) {
      setVerdict('BLOQUÉ', 'Libérez au moins un rouleau HOLD.');
      return;
    }

    if (state.lastAnalysis) {
      const reactionMs = Date.now() - state.lastReadyTimestamp;
      aiProfile.reactionMsAvg = Math.round(aiProfile.reactionMsAvg * 0.7 + Math.min(reactionMs, 20000) * 0.3);
      if (reactionMs > 8000) {
        state.slowResponseCount += 1;
      } else {
        state.slowResponseCount = Math.max(0, state.slowResponseCount - 1);
      }
      evaluateFatigue();
    }

    aiProfile.spins += 1;
    if (volatility === 'allin') {
      aiProfile.allInSpins += 1;
    }
    saveAIProfile(aiProfile);

    state.isSpinning = true;
    state.protocolPending = false;
    state.gambleUsed = false;
    state.gambleArmed = false;
    highlightSuggestedHold(null);
    select('#slot-gamble-panel').hidden = true;
    select('#slot-deck').className = 'slot-deck';

    state.tokens.en -= 1;
    animateTokenDelta('en', -1);
    if (volatility === 'allin') {
      state.tokens.wa = Math.max(0, state.tokens.wa - 1);
      animateTokenDelta('wa', -1);
    }

    setVerdict(volatility === 'allin' ? 'ALL-IN' : 'SIMULATION', 'Estimation logistique locale selon la télémétrie Namib...');
    setAIBar('IA · CALCUL', 'Analyse télémétrie Namib et historique explorateur...');
    renderUI();

    /* Tirage pre-calcule pour declencher l'anticipation si gros combo en vue */
    const nextSymbols = [...state.currentSymbols];
    activeReels.forEach((index) => {
      nextSymbols[index] = pickWeightedSymbol(index);
    });

    const hasTeaseCondition = !state.heldReels[2] && (
      nextSymbols[0].wild
      || nextSymbols[1].scatter
      || volatility === 'allin'
      || (nextSymbols[0].id === 'solar' && nextSymbols[1].id === 'shade')
    );

    const tickInterval = setInterval(() => {
      audioFeedback.tick();
    }, 95);

    const spinTasks = activeReels.map((reelIndex, order) => {
      const isTeaseReel = reelIndex === 2 && hasTeaseCondition;
      const baseDuration = 850 + order * 340;
      const durationMs = isTeaseReel ? baseDuration + 850 : baseDuration;

      return animateReel(reelIndex, nextSymbols[reelIndex], durationMs, isTeaseReel).then(() => {
        state.currentSymbols[reelIndex] = nextSymbols[reelIndex];
      });
    });

    await Promise.all(spinTasks);
    clearInterval(tickInterval);

    const analysis = await getAIAnalysis(state.currentSymbols, currentTelemetry);
    state.lastAnalysis = analysis;
    state.isSpinning = false;
    state.protocolPending = analysis.status !== 'bust';
    state.lastReadyTimestamp = Date.now();

    if (analysis.status === 'bust') {
      state.streak = 1;
      aiProfile.busts += 1;
      updateSymbolReinforcement(state.currentSymbols, -0.7);
      saveCasinoState();
    }

    const guidance = buildAICroupierGuidance(analysis, state.currentSymbols);
    const aiText = analysis.advice || guidance.text;
    const aiTag = analysis.source === 'llm' ? 'IA · LLM' : guidance.tag;
    setAIBar(aiTag, aiText, guidance.isBluff);
    highlightSuggestedHold(guidance.suggestedHold);

    const deckEl = select('#slot-deck');
    deckEl.className = 'slot-deck' + (
      analysis.status === 'jackpot'
        ? ' slot-deck-jackpot'
        : analysis.status === 'bust'
          ? ' slot-deck-bust'
          : ''
    );

    animateScoreValue(analysis.score);
    select('#slot-multiplier').textContent = analysis.multiplier;

    const barEl = select('#slot-bar');
    barEl.style.width = `${analysis.score}%`;
    barEl.style.background = analysis.status === 'jackpot'
      ? 'var(--slot-oasis)'
      : analysis.status === 'bust'
        ? 'var(--slot-danger)'
        : 'linear-gradient(90deg, var(--slot-ochre), var(--slot-sand))';

    setVerdict(analysis.title, analysis.text, analysis.status);

    if (analysis.status === 'jackpot') {
      audioFeedback.jackpot();
      spawnJackpotSparks(26);
    } else if (analysis.status === 'bust') {
      audioFeedback.bust();
    }

    speakReadout(`${analysis.title}. Survie ${analysis.score} pour cent. ${analysis.text}`);
    renderUI();

    if (state.currentSymbols.some((symbol) => symbol.scatter)) {
      startVigilanceCheck();
    }
  }

  /* ---------- Application du protocole & Quitte ou Double ---------- */
  function applyProtocol(multiplier = 1) {
    if (!state.lastAnalysis || !state.protocolPending) {
      return;
    }

    const baseReward = computeProtocolReward();
    const finalEnergy = baseReward.energy > 0 ? baseReward.energy * multiplier : baseReward.energy;
    const finalWater = baseReward.water > 0 ? baseReward.water * multiplier : baseReward.water;

    state.tokens.en = clamp(state.tokens.en + finalEnergy, 0, 15);
    state.tokens.wa = clamp(state.tokens.wa + finalWater, 0, 15);
    state.streak = Math.min(5, state.streak + 1);
    state.protocolPending = false;
    state.gambleArmed = false;
    saveCasinoState();

    aiProfile.applied += 1;
    updateSymbolReinforcement(state.currentSymbols, state.lastAnalysis.status === 'jackpot' ? 1.0 : 0.55);

    animateTokenDelta('en', finalEnergy);
    animateTokenDelta('wa', finalWater);

    emitEvent('slot:protocol-applied', {
      protocols: state.currentSymbols.map((s) => s.id),
      labels: state.currentSymbols.map((s) => s.label),
      survivalScore: state.lastAnalysis.score,
      status: state.lastAnalysis.status,
      volatility: getVolatility(),
      reward: { energy: finalEnergy, water: finalWater },
      isDoubled: multiplier > 1,
      tokens: { ...state.tokens },
      timestamp: Date.now()
    });

    const rewardSummary = formatRewardTag({ energy: finalEnergy, water: finalWater });
    const summary = multiplier > 1
      ? `Surcharge x2 encaissée${rewardSummary} et transmise au cockpit.`
      : `Protocole transmis au cockpit${rewardSummary}.`;

    setVerdict('APPLIQUÉ', summary, 'jackpot');
    setAIBar('IA · APPRIS', 'Pondération des protocoles renforcée d’après votre validation.');
    highlightSuggestedHold(null);
    speakReadout(summary);

    state.heldReels = [false, false, false];
    root.querySelectorAll('.slot-hold').forEach((button) => {
      button.setAttribute('aria-pressed', 'false');
      select(`#slot-reel-${button.dataset.i}`).classList.remove('slot-held');
    });

    renderUI();
  }

  function startDoubleOrNothing() {
    if (state.gambleJackpotWonThisRaid) {
      setVerdict('JACKPOT DÉJÀ PRIS', 'Un seul jackpot est possible par expédition. Sécurisez vos réserves.');
      return;
    }
    if (!state.protocolPending || state.isGambling || state.gambleUsed) {
      return;
    }

    if (!state.gambleArmed) {
      state.gambleArmed = true;
      audioFeedback.holdToggle();
      renderUI();
      select('#slot-gamble-terms').scrollIntoView?.({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }

    const preview = computeProtocolReward();
    if (preview.energy <= 0 && preview.water <= 0) {
      setVerdict('INUTILE', 'Aucun gain positif à doubler sur ce protocole.');
      return;
    }

    state.isGambling = true;
    state.gambleUsed = true;
    state.gambleArmed = false;
    renderUI();

    const panel = select('#slot-gamble-panel');
    const cursor = select('#slot-gamble-cursor');
    const statusEl = select('#slot-gamble-status');
    panel.hidden = false;

    const winChance = computeGambleWinChance(state.lastAnalysis);
    statusEl.textContent = `SURCHARGE THERMIQUE · CHANCE ${Math.round(winChance * 100)}%...`;

    cursor.style.transition = 'none';
    cursor.style.left = '50%';
    void cursor.offsetWidth;

    const won = Math.random() < winChance;
    const targetLeft = won
      ? 14 + Math.random() * 26
      : 60 + Math.random() * 26;

    let pulseStep = 0;
    const pulseAudio = setInterval(() => {
      pulseStep += 1;
      audioFeedback.teaseBeat(pulseStep);
    }, 150);

    cursor.style.transition = 'left 1.15s cubic-bezier(0.14, 0.88, 0.24, 1)';
    cursor.style.left = `${targetLeft}%`;

    setTimeout(() => {
      clearInterval(pulseAudio);
      state.isGambling = false;

      if (won) {
        state.gambleJackpotWonThisRaid = true;
        saveCasinoState();
        emitEvent('slot:gamble-result', { won: true, winChance, status: state.lastAnalysis.status, timestamp: Date.now() });
        aiProfile.gamblesWon += 1;
        saveAIProfile(aiProfile);
        statusEl.textContent = 'JACKPOT x2 · GAINS DOUBLÉS';
        audioFeedback.jackpot();
        spawnJackpotSparks(32);
        applyProtocol(2);
      } else {
        emitEvent('slot:gamble-result', { won: false, winChance, status: state.lastAnalysis.status, timestamp: Date.now() });
        aiProfile.gamblesLost += 1;
        saveAIProfile(aiProfile);
        statusEl.textContent = 'SURCHAUFFE · BONUS PERDU';
        state.protocolPending = false;
        state.gambleArmed = false;
        state.streak = 1;
        saveCasinoState();
        select('#slot-deck').className = 'slot-deck slot-deck-bust';
        setVerdict('SURCHAUFFE', 'Quitte ou double perdu. Série réinitialisée.', 'bust');
        setAIBar('IA · ANALYSE', 'Risque excessif enregistré. Recommandation : encaisser en chaleur haute.');
        audioFeedback.bust();
        renderUI();
      }

      setTimeout(() => {
        panel.hidden = true;
      }, 1500);
    }, 1220);
  }

  window.addEventListener('raid:new', () => {
    state.gambleJackpotWonThisRaid = false;
    saveCasinoState();
    renderUI();
  });

  /* ---------- Bonus Round : Star Command ---------- */
  function startVigilanceCheck() {
    if (select('.slot-overlay')) {
      return;
    }

    const previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'slot-overlay';
    overlay.innerHTML = `
      <div class="slot-dialog" role="dialog" aria-modal="true" aria-label="Contrôle de vigilance">
        <div class="slot-radar-ring">${ICONS.scatter}</div>
        <h3>STAR COMMAND</h3>
        <p id="slot-vigilance-msg" aria-live="assertive">Attendez le signal...</p>
        <button type="button" class="slot-btn slot-react" disabled>STAND-BY</button>
      </div>
    `;

    document.body.appendChild(overlay);
    const actionBtn = overlay.querySelector('.slot-react');
    const messageEl = overlay.querySelector('#slot-vigilance-msg');

    let signalAt = 0;
    let done = false;
    let signalTimer = null;
    let expireTimer = null;

    const closeModal = () => {
      overlay.remove();
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        previousFocus.focus();
      }
    };

    const finish = (ok) => {
      if (done) {
        return;
      }
      done = true;
      clearTimeout(signalTimer);
      clearTimeout(expireTimer);

      const ms = signalAt ? Math.round(performance.now() - signalAt) : null;
      const grantBonus = Date.now() - state.lastVigilanceRewardAt > 15000;

      if (ok) {
        if (grantBonus) {
          state.tokens.en = Math.min(15, state.tokens.en + 1);
          state.tokens.wa = Math.min(15, state.tokens.wa + 1);
          state.lastVigilanceRewardAt = Date.now();
          saveCasinoState();
          animateTokenDelta('en', 1);
          animateTokenDelta('wa', 1);
          messageEl.textContent = `OK (${ms} ms) · +1 Énergie, +1 Eau.`;
        } else {
          messageEl.textContent = `Vigilance OK (${ms} ms).`;
        }
        audioFeedback.jackpot();
        renderUI();
      } else {
        messageEl.textContent = 'Aucune réponse · Alerte QG.';
        audioFeedback.bust();
      }

      speakReadout(messageEl.textContent);
      emitEvent('slot:vigilance-result', { ok, ms, rewarded: Boolean(ok && grantBonus) });
      setTimeout(closeModal, 1500);
    };

    signalTimer = setTimeout(() => {
      if (done) {
        return;
      }
      signalAt = performance.now();
      actionBtn.disabled = false;
      actionBtn.textContent = 'CONFIRMER';
      actionBtn.focus();
      messageEl.textContent = 'SIGNAL REÇU !';
      playTone(1180, 0.14, 'sine', 0.09);
      expireTimer = setTimeout(() => finish(false), 3000);
    }, 1000 + Math.random() * 1400);

    actionBtn.addEventListener('click', () => finish(true));
  }

  /* ---------- Interactions ---------- */
  function toggleHold(reelIndex) {
    if (state.isSpinning || state.isGambling) {
      return;
    }

    state.heldReels[reelIndex] = !state.heldReels[reelIndex];
    audioFeedback.holdToggle();

    const button = root.querySelector(`.slot-hold[data-i="${reelIndex}"]`);
    button.setAttribute('aria-pressed', String(state.heldReels[reelIndex]));
    button.classList.remove('slot-hold-suggested');
    select(`#slot-reel-${reelIndex}`).classList.toggle('slot-held', state.heldReels[reelIndex]);
  }

  function toggleVegasMode() {
    const active = root.classList.toggle('slot-vegas');
    audioFeedback.jackpot();
    setVerdict(
      active ? 'VEGAS NAMIB' : 'NAMIB STANDARD',
      active ? 'Easter egg casino activé : néons du désert déverrouillés.' : 'Retour au thème cockpit Namib.',
      active ? 'jackpot' : ''
    );
  }

  root.querySelectorAll('.slot-hold').forEach((button) => {
    button.addEventListener('click', () => toggleHold(Number(button.dataset.i)));
  });

  root.querySelectorAll('input[name="slot-vol"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      audioFeedback.holdToggle();
      if (getVolatility() === 'allin' && state.tokens.wa < 1) {
        setVerdict('EAU 0', 'Mode All-In bloqué sans jeton Eau : repassez en Prudent.', 'bust');
      }
      renderUI();
    });
  });

  select('#slot-spin').addEventListener('click', spin);
  select('#slot-validate').addEventListener('click', () => applyProtocol(1));
  select('#slot-gamble-btn').addEventListener('click', startDoubleOrNothing);
  select('#slot-bonus-test')?.addEventListener('click', startVigilanceCheck);
  select('#slot-404-test')?.addEventListener('click', show404);

  select('#slot-ai-reset')?.addEventListener('click', () => {
    aiProfile = createDefaultAIProfile();
    saveAIProfile(aiProfile);
    highlightSuggestedHold(null);
    setAIBar('IA · RESET', 'Mémoire adaptative réinitialisée pour une nouvelle session.');
    audioFeedback.holdToggle();
    renderUI();
  });

  select('#slot-recharge').addEventListener('click', () => {
    const request = { accepted: false };
    emitEvent('slot:solar-recharge-request', request);
    if (!request.accepted) {
      setVerdict('BATTERIE TROP BASSE', 'La recharge solaire demande 5% de batterie réelle à QrX16.');
      return;
    }
    state.tokens.en = Math.min(15, state.tokens.en + 3);
    saveCasinoState();
    animateTokenDelta('en', 3);
    audioFeedback.holdToggle();
    setVerdict('SOLAIRE', '+3 jetons d’énergie restaurés.');
    renderUI();
  });

  select('#slot-mute').addEventListener('click', (event) => {
    setModuleMuted(!state.isMuted);
  });

  /* ---------- Clavier & Easter Egg ---------- */
  let cheatBuffer = '';

  document.addEventListener('keydown', (event) => {
    const overlay = select('.slot-overlay');
    if (overlay ? event.key !== 'Escape' : (!root.getClientRects().length || !root.contains(document.activeElement))) {
      return;
    }
    const tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') {
      return;
    }

    if (event.key === ' ' && tag !== 'button' && !select('.slot-overlay')) {
      event.preventDefault();
      spin();
    }

    if (['1', '2', '3'].includes(event.key) && !select('.slot-overlay')) {
      toggleHold(Number(event.key) - 1);
    }

    if (event.key === 'Escape') {
      const dismissible = select('.slot-overlay[data-dismissible="true"]');
      if (dismissible) {
        const closeBtn = dismissible.querySelector('button');
        if (closeBtn) {
          closeBtn.click();
        } else {
          dismissible.remove();
        }
      }
    }

    if (event.key.length === 1) {
      cheatBuffer = (cheatBuffer + event.key.toLowerCase()).slice(-5);
      if (cheatBuffer === 'allin') {
        toggleVegasMode();
      }
    }
  });

  let titleClicks = 0;
  let titleTimer = null;
  select('#slot-title').addEventListener('click', () => {
    clearTimeout(titleTimer);
    titleTimer = setTimeout(() => {
      titleClicks = 0;
    }, 1500);
    titleClicks += 1;
    if (titleClicks >= 5) {
      titleClicks = 0;
      toggleVegasMode();
    }
  });

  /* ---------- Bus d'evenements & Capteurs ---------- */
  function mergeTelemetry(payload) {
    if (!payload || typeof payload !== 'object') {
      return;
    }

    if (typeof payload.temp === 'number' && typeof payload.groundTemp !== 'number') {
      currentTelemetry.groundTemp = payload.temp;
      if (typeof payload.airTemp !== 'number') {
        currentTelemetry.airTemp = Math.round(payload.temp * 0.67);
      }
    }

    ['groundTemp', 'airTemp', 'humidity', 'battery', 'water'].forEach((key) => {
      if (typeof payload[key] === 'number') {
        currentTelemetry[key] = payload[key];
      }
    });

    if (typeof payload.snake === 'boolean') {
      currentTelemetry.snake = payload.snake;
    }
  }

  window.addEventListener('cockpit:telemetry-update', (event) => {
    mergeTelemetry(event.detail);
    evaluateFatigue();
    renderUI();
  });

  window.addEventListener('cockpit:route-not-found', show404);

  /* ---------- Modale 404 (auto-branchee sur #404 / ?404 / evenement) ---------- */
  function show404() {
    if (select('.slot-overlay')) {
      return;
    }

    const previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'slot-overlay';
    overlay.dataset.dismissible = 'true';
    overlay.innerHTML = `
      <div class="slot-dialog" role="alertdialog" aria-modal="true" aria-label="Erreur 404">
        <div class="slot-radar-ring">${ICONS.compass}</div>
        <h3>404 · MIRAGE DU NAMIB</h3>
        <p>Vous avez fait tapis hors secteur. Coordonnées introuvables sur le cockpit.</p>
        <button type="button" class="slot-btn slot-spin">RETOUR AU CAMP</button>
      </div>
    `;

    const closeBtn = overlay.querySelector('button');
    const closeModal = () => {
      overlay.remove();
      const currentUrl = new URL(window.location.href);
      if (currentUrl.hash === '#404' || currentUrl.searchParams.has('404')) {
        if (currentUrl.hash === '#404') currentUrl.hash = '';
        currentUrl.searchParams.delete('404');
        window.history.replaceState(null, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
      }
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        previousFocus.focus();
      }
    };

    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        closeModal();
      }
    });

    document.body.appendChild(overlay);
    closeBtn.focus();
  }

  function check404Route() {
    const params = new URLSearchParams(window.location.search);
    if (window.location.hash === '#404' || params.has('404')) {
      show404();
    }
  }

  window.addEventListener('hashchange', check404Route);

  /* ---------- API publique & demarrage ---------- */
  window.SLOT = {
    show404,
    spin,
    getAIAnalysis,
    triggerVigilance: startVigilanceCheck,
    getAIProfile: () => ({ ...aiProfile, symbolQ: { ...aiProfile.symbolQ }, riskStyle: getPlayerRiskStyle() }),
    resetAIProfile: () => {
      aiProfile = createDefaultAIProfile();
      saveAIProfile(aiProfile);
      renderUI();
    },
    getTelemetry: () => ({
      ...currentTelemetry,
      temp: currentTelemetry.groundTemp
    })
  };

  state.currentSymbols.forEach((symbol, index) => {
    renderStaticReel(index, symbol);
  });

  renderUI();
  check404Route();
})();
