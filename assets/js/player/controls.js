  document.addEventListener('keydown', (event) => {
    unlockAudio();
    const key = event.key.toLowerCase();
    if (!$('quest-modal').hidden) {
      if (key === 'escape' && !event.repeat) closeQuestModal();
      if (key === 'tab') {
        const controls = [...$('quest-modal').querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[inert]'));
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (!$('market-modal').hidden) {
      if (key === 'escape' && !event.repeat) closeOasisMarket();
      if (key === 'tab') {
        const controls = [...$('market-modal').querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[inert]'));
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (!$('cache-quest-modal').hidden) {
      if (key === 'escape' && !event.repeat) closeCacheQuest();
      if (key === 'tab') {
        const controls = [...$('cache-quest-modal').querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[inert]'));
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (!$('wind-quest-modal').hidden) {
      if (key === 'escape' && !event.repeat) closeFieldTechQuest();
      if (key === 'tab') {
        const controls = [...$('wind-quest-modal').querySelectorAll('button:not(:disabled)')].filter((button) => !button.closest('[inert]'));
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (!$('temple-laser-modal').hidden) {
      if (key === 'escape' && !event.repeat) closeTempleLaser();
      return;
    }
    if (event.target.closest?.('.slot-overlay') || document.querySelector('.slot-overlay')) return;
    if (document.body.classList.contains('dialogue-speaking')) { event.preventDefault(); return; }
    if (key === 'escape' && !event.repeat && !$('tablet-screen').hidden) {
      event.preventDefault();
      $('tablet-toggle').click();
      return;
    }
    if (key !== 'escape' && event.target.closest?.('#slot-root')) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (!gameLoopRunning) return;
    if (movementMap[key]) { keys.add(movementMap[key]); event.preventDefault(); }
    if (key === 'shift') keys.add('boost');
    if (key === 'e' && !event.repeat) beginQuestChallenge();
    if (key === 'f' && !event.repeat) toggleVehicle();
  });
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (movementMap[key]) keys.delete(movementMap[key]);
    if (key === 'shift') keys.delete('boost');
  });
  window.addEventListener('blur', () => { keys.clear(); document.querySelectorAll('[data-drive]').forEach((button) => button.classList.remove('active')); });
  window.addEventListener('resize', resizeAll);

  $('boost').addEventListener('pointerdown', (event) => { event.preventDefault(); $('boost').setPointerCapture?.(event.pointerId); keys.add('boost'); $('boost').setAttribute('aria-pressed', 'true'); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => $('boost').addEventListener(name, () => { keys.delete('boost'); $('boost').setAttribute('aria-pressed', 'false'); }));
  $('interact-touch').addEventListener('click', () => {
    const oasis = OASIS.find((point) => distanceTo(point) < 125);
    if (oasis) {
      if (!onFoot) toggleVehicle();
      else beginQuestChallenge();
      return;
    }
    if (distanceTo(CACHE) < 92) {
      if (!onFoot) toggleVehicle();
      else beginQuestChallenge();
      return;
    }
    if (distanceTo(FIELD_TECH) < 112 || TEMPLES.some((site) => distanceTo(site) < 105)) {
      if (!onFoot) toggleVehicle();
      else beginQuestChallenge();
      return;
    }
    if (SUPPLY_DROPS.some((drop, index) => !supplyDropsCollected[index] && distanceTo(drop) < 95) || IOT_STATIONS.some((site, index) => !iotStationsScanned[index] && distanceTo(site) < 100)) {
      if (!onFoot) toggleVehicle();
      else beginQuestChallenge();
      return;
    }
    const target = currentTarget();
    if (target && missionStep >= 2 && missionStep < missionTargets.length && !onFoot && distanceTo(target) < 110) toggleVehicle();
    else beginQuestChallenge();
  });
  document.querySelectorAll('[data-use-item]').forEach((button) => button.addEventListener('click', () => useInventoryItem(button.dataset.useItem)));
  $('vehicle-toggle').addEventListener('click', toggleVehicle);
  $('quest-game-content').addEventListener('click', handleQuestGameClick);
  $('quest-action').addEventListener('click', handleQuestAction);
  $('quest-close').addEventListener('click', closeQuestModal);
  $('quest-modal').addEventListener('click', (event) => {
    if (event.target.closest('[data-quest-close]')) closeQuestModal();
  });
  $('assistant-hint').addEventListener('click', () => {
    const message = $('assistant-message').textContent;
    $('assistant-voice-state').hidden = false;
    showToast(`NIA · ${message}`, 3600);
    speakDialogue(message, { speaker: 'NIA', button: $('assistant-hint'), statusElement: $('assistant-voice-state') });
    playTone(570, 0.06);
  });
  $('start-game').addEventListener('click', () => startGame());
  $('simulate-home').addEventListener('click', () => { startGame(); triggerAlertDemo(); });
  $('home-return').addEventListener('click', () => returnHome());
  document.querySelector('.brand').addEventListener('click', (event) => {
    if (gameLoopRunning) { event.preventDefault(); returnHome(); }
  });

