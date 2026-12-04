const startGame = function startGame() {
    const newRaid = !hasExpeditionProgress || missionStep >= missionTargets.length;
    window.NuitJournal?.record('Le raid démarre', 'QrX16 sort du camp · le journal suit les contrats et transmissions de cette expédition.', 'signal');
    if (missionStep >= missionTargets.length) resetCompletedMission();
    if (newRaid) window.dispatchEvent(new CustomEvent('raid:new'));
    hasExpeditionProgress = true;
    hideAnimated($('home-screen'));
    showAnimated($('game-view'));
    $('home-return').hidden = false;
    document.body.classList.remove('home-mode');
    if (!gameLoopRunning) {
      gameLoopRunning = true;
      lastFrame = 0;
      sampleAccumulator = 0;
      updateMissionHud();
      updateTelemetry();
      updateResources();
      resizeAll();
      const viewport = worldCanvas.getBoundingClientRect();
      camera.x = clamp(player.x - viewport.width * 0.5, 0, WORLD.width - viewport.width);
      camera.y = clamp(player.y - viewport.height * 0.52, 0, WORLD.height - viewport.height);
      lastMapDraw = performance.now();
      renderWorldSafely(lastMapDraw, 0);
      drawMiniMap();
      drawMiniMap(previewMapCanvas, previewMapContext);
      requestAnimationFrame(updateFrame);
      saveProgress();
    }
    $('start-game').blur();
    $('world-stage').focus();
};

const returnHome = function returnHome() {
    gameLoopRunning = false;
    keys.clear();
    player.vx = 0;
    player.vy = 0;
    hideAnimated($('quest-modal'));
    if (questAnimationFrame) cancelAnimationFrame(questAnimationFrame);
    questAnimationFrame = 0;
    hideAnimated($('tablet-screen'));
    $('tablet-dock').classList.remove('open');
    $('tablet-toggle').setAttribute('aria-expanded', 'false');
    $('tablet-toggle').innerHTML = 'CARTE <span>↗</span>';
    hideAnimated($('game-view'));
    showAnimated($('home-screen'));
    $('home-return').hidden = true;
    document.body.classList.remove('quest-open');
    document.body.classList.add('home-mode');
    updateLaunchButton();
    saveProgress();
    $('start-game').focus();
};

const initializeMission = function initializeMission() {
    savedEvents.slice().reverse().forEach((event) => addEvent(event.message));
    addEvent('Liaison CH2019 établie.');
    addEvent('QrX16 prêt au départ.');
    updateMissionHud();
    updateResources();
};

  const resumedProgress = restoreProgress();
  hasExpeditionProgress = resumedProgress;
  initializeMission();
  updateLaunchButton();
  updateTelemetry();
  syncSoundButtons();
  window.addEventListener('pagehide', saveProgress);
  window.setInterval(() => {
    if (gameLoopRunning) return;
    gameSeconds += 2;
    updateTelemetry();
  }, 2000);
