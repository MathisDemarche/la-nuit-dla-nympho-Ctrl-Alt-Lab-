const triggerAlertDemo = function triggerAlertDemo() {
    demoUntil = gameSeconds + DEMO_SECONDS;
    addEvent('Alerte CH2019 · serpent détecté au périmètre pendant un pic de chaleur.');
    updateTelemetry();
    openTabletPage('telemetry');
    showToast('ALERTE DE DÉMONSTRATION · consigne de sécurité affichée dans la tablette', 3500);
    playTone(230, 0.24, 'sawtooth');
};
  $('simulate').addEventListener('click', triggerAlertDemo);

  $('sound-toggle').addEventListener('click', toggleSound);
  $('quest-sound-toggle').addEventListener('click', toggleSound);

const resetCompletedMission = function resetCompletedMission() {
    missionStep = 0;
    missionScore = 0;
    player.x = BASE.x + 38; player.y = BASE.y + 13;
    player.vx = 0; player.vy = 0; player.angle = -Math.PI / 2;
    rover.x = BASE.x + 88; rover.y = BASE.y + 8; rover.angle = -Math.PI / 2;
    onFoot = true;
    walkCycle = 0;
    trail.length = 0;
    events.length = 0;
    savedEvents = [];
    temperatureHistory.length = 0;
    Object.keys(renderedResources).forEach((name) => delete renderedResources[name]);
    Object.assign(resources, { health: 100, water: 100, battery: 100 });
    Object.assign(inventory, { medical: 2, water: 2, battery: 1, seal: 0 });
    demoUntil = 0;
    questState = {};
    oasisPumpDone = [false, false];
    cacheQuestDone = false;
    fieldTechDone = false;
    fieldTechProgress = 0;
    supplyDropsCollected = [false, false, false];
    iotStationsScanned = [false, false, false];
    marketQuestProgress = [0, 0];
    activeMarketQuest = -1;
    marketPumpProgress = [0, 0];
    $('toast').hidden = true;
    initializeMission();
    updateResources();
    updateTelemetry();
    $('start-game').innerHTML = '<span>▶</span> ENTRER DANS L’EXPÉDITION';
    hasExpeditionProgress = false;
    updateLaunchButton();
};

const updateLaunchButton = function updateLaunchButton() {
    const button = $('start-game');
    const note = $('launch-save-note');
    if (missionStep >= missionTargets.length) {
      button.innerHTML = '<span>↻</span> REJOUER L’EXPÉDITION';
      note.textContent = 'Raid terminé · ton score final est conservé.';
      note.hidden = false;
    } else if (hasExpeditionProgress) {
      button.innerHTML = '<span>▶</span> REPRENDRE LE RAID';
      note.textContent = `Sauvegarde automatique · étape ${String(missionStep + 1).padStart(2, '0')} / ${missionTargets.length} · position et réserves restaurées.`;
      note.hidden = false;
    } else {
      button.innerHTML = '<span>▶</span> ENTRER DANS L’EXPÉDITION';
      note.textContent = '';
      note.hidden = true;
    }
};

const syncSoundButtons = function syncSoundButtons() {
    $('sound-toggle').setAttribute('aria-pressed', String(soundOn));
    $('sound-toggle').setAttribute('aria-label', soundOn ? 'Couper les sons' : 'Activer les sons');
    $('sound-state').textContent = soundOn ? 'ON' : 'OFF';
    $('quest-sound-toggle').setAttribute('aria-pressed', String(soundOn));
    $('quest-sound-toggle').setAttribute('aria-label', soundOn ? 'Couper les sons' : 'Activer les sons');
    $('quest-sound-toggle').querySelector('b').textContent = soundOn ? 'ON' : 'OFF';
    window.dispatchEvent(new CustomEvent('cockpit:sound-toggle', { detail: { enabled: soundOn } }));
};

  // S.L.O.T. is physically hosted by oasis markets; it is no longer a tablet destination.
  $('market-slot-mount').appendChild($('slot-root'));

