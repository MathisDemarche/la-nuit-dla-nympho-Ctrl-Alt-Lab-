const openQuestModal = function openQuestModal() {
    const resumed = questState.started && questState.step === missionStep && !questState.completed;
    if (!resumed) {
      questState = {
        step: missionStep,
        checked: new Set(),
        solar: [false, false],
        frequency: 144.6,
        waterRover: 3,
        sampleSecured: false,
        signalInput: [],
        mirrors: [0, 0, 0],
        triangulation: [],
        vanes: [0, 0, 0],
        channels: [false, false, false],
        phase: 'return',
        returnChoice: '',
        report: [],
        completed: false,
        started: true,
      };
    }
    questState.meterValue = 0;
    questState.meterStartedAt = performance.now();
    const meta = questCards[missionStep];
    $('quest-card').classList.remove('success');
    $('quest-stage').textContent = `ÉTAPE ${String(missionStep + 1).padStart(2, '0')} / ${missionTargets.length}`;
    $('quest-kicker').textContent = meta.kicker;
    $('quest-title').textContent = meta.title;
    $('quest-description').textContent = meta.description;
    $('quest-hint').textContent = missionGuidance[missionStep];
    $('quest-feedback').textContent = resumed ? 'Protocole repris · continue là où tu en étais.' : 'Nia est avec toi. Tu peux réessayer sans pénalité.';
    $('quest-feedback').classList.remove('success');
    $('quest-action').textContent = missionStep === 2 || missionStep === 4 ? 'VERROUILLER LE SIGNAL' : missionStep === 5 || missionStep === 11 ? 'VALIDER LE PLAN' : 'VALIDER LE PROTOCOLE';
    $('quest-action').dataset.state = 'play';
    showAnimated($('quest-modal'));
    document.body.classList.add('quest-open');
    renderQuestGame();
    const firstControl = $('quest-game-content').querySelector('button:not(:disabled)') || $('quest-action');
    firstControl.focus();
    $('assistant-voice-state').hidden = false;
    $('quest-action').disabled = true;
    speakDialogue(`${meta.title}. ${meta.description} ${missionGuidance[missionStep]}`, {
      speaker: 'NIA',
      button: $('quest-action'),
      lockElement: $('quest-game-content'),
      statusElement: $('assistant-voice-state'),
      onEnd: () => {
        updateQuestActionState();
        $('quest-game-content').querySelector('button:not(:disabled)')?.focus();
      },
    });
    playTone(540, 0.06);
    saveProgress();
    if (questAnimationFrame) cancelAnimationFrame(questAnimationFrame);
    questAnimationFrame = requestAnimationFrame(animateQuestMeter);
};

const renderQuestGame = function renderQuestGame() {
    const step = questState.step;
    const content = $('quest-game-content');
    if (step === 0) {
      const tools = [
        ['radio', '▰', 'RADIO & TÉLÉPHONE', 'Batterie pleine · canal QG'],
        ['water', '◉', 'EAU & ÉLECTROLYTES', '6 L chargés · rationnement prévu'],
        ['medical', '✚', 'KIT MÉDICAL', 'Capteurs de vie · trousse de soin'],
      ];
      const expected = ['radio', 'water', 'medical'][questState.checked.size];
      content.innerHTML = `<div class="protocol-order"><b>ORDRE DU CONTRÔLE</b><span>01 RADIO → 02 EAU → 03 KIT MÉDICAL</span></div><div class="kit-grid">${tools.map(([id, icon, name, desc]) => `<button class="kit-item" type="button" data-action="check-kit" data-item="${id}" aria-pressed="${questState.checked.has(id)}" ${questState.checked.has(id) ? 'disabled' : ''}><i>${icon}</i><b>${name}</b><small>${desc}</small></button>`).join('')}</div><p class="kit-next">${expected ? `ÉTAPE ${questState.checked.size + 1} / 3 · ${tools.find(([id]) => id === expected)[2]}` : 'CHECK-LIST COMPLÈTE · PRÊT AU DÉPART'}</p>`;
    } else if (step === 1) {
      content.innerHTML = `<div class="solar-board"><div class="solar-source">☼<small>PANNEAU</small></div><span class="solar-flow">›</span>${questState.solar.map((isLive, index) => `<button class="solar-tile" type="button" data-action="solar" data-index="${index}" aria-pressed="${isLive}" aria-label="Orienter le connecteur solaire ${index + 1}">${isLive ? '↔' : '↕'}</button>`).join('<span class="solar-flow">›</span>')}<span class="solar-flow">›</span><div class="solar-battery">▰<small>BATTERIE</small></div></div><div class="scan-legend"><span>TOUCHE CHAQUE CONNECTEUR POUR L’ORIENTER</span><span>${questState.solar.filter(Boolean).length} / 2</span></div>`;
    } else if (step === 2 || (step === 4 && !questState.sampleSecured)) {
      const isBeacon = step === 2;
      const zoneLeft = isBeacon ? 43 : 64;
      const zoneWidth = isBeacon ? 14 : 12;
      content.innerHTML = `<div class="scan-game"><div class="scan-readout"><span>${isBeacon ? 'CH2019 · RETOUR CAPTEUR' : 'SONDE · PRESSION DE FORAGE'}</span><b>${isBeacon ? 'CANAL 03' : 'PROFONDEUR 18 CM'}</b></div><div class="scan-track"><i class="scan-zone" style="left:${zoneLeft}%;width:${zoneWidth}%"></i><i class="scan-cursor" id="scan-cursor"></i></div><div class="scan-legend"><span>ATTENDS LE PASSAGE DANS LA BANDE VERTE</span><span id="scan-value">--%</span></div></div>`;
    } else if (step === 3) {
      content.innerHTML = `<div class="frequency-box"><div><small>FRÉQUENCE CAPTÉE</small><b>${questState.frequency.toFixed(1)}<small> MHz</small></b></div><div class="frequency-controls"><button type="button" data-action="frequency" data-delta="-0.2" aria-label="Diminuer la fréquence">−</button><button type="button" data-action="frequency" data-delta="0.2" aria-label="Augmenter la fréquence">+</button></div><div><small>FRÉQUENCE CIBLE</small><b>145.8<small> MHz</small></b></div></div><div class="scan-legend"><span>RÈGLE PAR CRANS DE 0,2 MHz</span><span>QUALITÉ ${Math.max(0, 100 - Math.round(Math.abs(145.8 - questState.frequency) * 55))}%</span></div>`;
    } else if (step === 4) {
      const kitLiters = 6 - questState.waterRover;
      content.innerHTML = `<div class="protocol-order"><b>ÉCHANTILLON VERROUILLÉ</b><span>Prélèvement validé · répartis maintenant les 6 litres.</span></div><div class="water-grid"><div class="water-card"><small>RÉSERVOIR QRX16 · CIBLE 4 L</small><div><strong>${questState.waterRover} L</strong><span class="water-controls"><button type="button" data-action="water" data-delta="-1" aria-label="Retirer un litre du rover">−</button><button type="button" data-action="water" data-delta="1" aria-label="Ajouter un litre au rover">+</button></span></div></div><div class="water-card"><small>KIT MÉDICAL · CIBLE 2 L</small><div><strong>${kitLiters} L</strong><span class="water-controls"><span>▰▰▱▱▱▱</span></span></div></div><div class="water-total">TOTAL SCELLÉ · ${questState.waterRover + kitLiters} / 6 L</div></div>`;
    } else if (step === 6) {
      const signal = ['short', 'short', 'long', 'short'];
      content.innerHTML = `<div class="protocol-order"><b>SOS REÇU PAR CH2019</b><span>Reproduis : · · — · <small>(· court · — long)</small></span></div><div class="signal-sequence" aria-label="Séquence à reproduire">${signal.map((pulse, index) => `<span class="${questState.signalInput.length > index ? 'received' : ''}" aria-label="${pulse === 'short' ? 'Impulsion courte' : 'Impulsion longue'}">${questState.signalInput[index] ? '✓' : pulse === 'short' ? '·' : '—'}</span>`).join('')}</div><p class="signal-progress">${questState.signalInput.length} / 4 IMPULSIONS REÇUES</p><div class="signal-controls"><button type="button" data-action="signal" data-pulse="short">COURT</button><button type="button" data-action="signal" data-pulse="long">LONGUE</button></div>`;
    } else if (step === 7) {
      const arrows = ['↑', '→', '↓', '←'];
      content.innerHTML = `<div class="protocol-order"><b>TROIS MIROIRS MOBILES</b><span>Oriente les miroirs vers le repère gravé : → · ↑ · →.</span></div><div class="kit-grid">${questState.mirrors.map((rotation, index) => `<button class="kit-item" type="button" data-action="mirror" data-index="${index}"><i>${arrows[rotation]}</i><b>MIROIR ${index + 1}</b><small>${rotation === [1, 0, 1][index] ? 'AXE ALIGNÉ' : 'TOUCHE POUR TOURNER'}</small></button>`).join('')}</div>`;
    } else if (step === 8) {
      const strengths = { I1: 82, I2: 41, I3: 67 };
      content.innerHTML = `<div class="protocol-order"><b>TRIANGULATION CH2019</b><span>Classe les balises du signal le plus fort au plus faible.</span></div><div class="kit-grid">${Object.entries(strengths).map(([id, value]) => `<button class="kit-item" type="button" data-action="triangulate" data-station="${id}" ${questState.triangulation.includes(id) ? 'disabled' : ''}><i>${questState.triangulation.includes(id) ? questState.triangulation.indexOf(id) + 1 : '⌖'}</i><b>${id} · ${value}%</b><small>INTENSITÉ DU SIGNAL</small></button>`).join('')}</div><p class="kit-next">ORDRE : ${questState.triangulation.join(' → ') || 'À DÉTERMINER'}</p>`;
    } else if (step === 9) {
      const directions = ['NORD', 'EST', 'SUD', 'OUEST'];
      content.innerHTML = `<div class="protocol-order"><b>RELEVÉ DE SANA</b><span>Oriente les girouettes : NORD · EST · SUD.</span></div><div class="kit-grid">${questState.vanes.map((direction, index) => `<button class="kit-item" type="button" data-action="vane" data-index="${index}"><i>${['↑', '→', '↓', '←'][direction]}</i><b>GIROUETTE ${index + 1}</b><small>${directions[direction]}</small></button>`).join('')}</div>`;
    } else if (step === 10) {
      content.innerHTML = `<div class="protocol-order"><b>RELAIS DE CRÊTE · PLAN DE SANA</b><span>Reconnecte le canal météo et le canal secours. Laisse la télémétrie isolée.</span></div><div class="kit-grid">${questState.channels.map((connected, index) => `<button class="kit-item" type="button" data-action="channel" data-index="${index}" aria-pressed="${connected}"><i>${connected ? '●' : '○'}</i><b>${['MÉTÉO', 'TÉLÉMÉTRIE', 'SECOURS'][index]}</b><small>${connected ? 'CANAL CONNECTÉ' : 'CANAL ISOLÉ'}</small></button>`).join('')}</div>`;
    } else if ((step === 5 || step === 11) && questState.phase === 'return') {
      const urgent = requiresEvacuation();
      content.innerHTML = `<div class="scan-readout"><span>BILAN VITAL · TEMP ${currentReadings.temperature.toFixed(1)}°C · EAU ${Math.round(resources.water)}%</span><b>${urgent ? 'SEUIL CRITIQUE' : 'ÉTAT STABLE'}</b></div><div class="report-options"><button class="report-option" type="button" data-action="return" data-choice="rover" aria-pressed="${questState.returnChoice === 'rover'}"><b>QRX16 · RETOUR AUTONOME</b><small>La mule robotisée te ramène au camp et transmet le bilan.</small></button><button class="report-option" type="button" data-action="return" data-choice="heli" aria-pressed="${questState.returnChoice === 'heli'}"><b>HÉLISURFACE · EXTRACTION</b><small>Le QG dépêche une évacuation médicale prioritaire.</small></button></div>`;
    } else {
      const packets = [
        ['position', '⌖', 'POSITION GPS'], ['vital', '♥', 'BILAN VITAL'], ['science', '⌬', 'DONNÉES SCIENTIFIQUES'],
      ];
      content.innerHTML = `<div class="report-sequence"><small>ORDRE DU QG</small><div>${['POSITION', 'VITALITÉ', 'SCIENCE'].map((name, index) => `<span class="${questState.report.length > index ? 'received' : ''}">${String(index + 1).padStart(2, '0')} · ${name}</span>`).join('')}</div></div><div class="report-packets">${packets.map(([id, icon, name]) => `<button class="report-packet" type="button" data-action="report" data-packet="${id}" ${questState.report.includes(id) ? 'disabled' : ''}><i>${icon}</i><b>${name}</b></button>`).join('')}</div>`;
    }
    updateQuestActionState();
};

const requiresEvacuation = function requiresEvacuation() {
    return resources.health < 25 || currentReadings.temperature >= thresholds.tempAlarm || currentReadings.humidity <= thresholds.humidityAlarm || currentReadings.wind >= thresholds.windAlarm;
};

const updateQuestActionState = function updateQuestActionState() {
    const step = questState.step;
    let enabled = false;
    if (step === 0) enabled = questState.checked.size === 3;
    if (step === 1) enabled = questState.solar.every(Boolean);
    if (step === 2) enabled = true;
    if (step === 4) enabled = questState.sampleSecured ? questState.waterRover === 4 : true;
    if (step === 3) enabled = Math.abs(questState.frequency - 145.8) < 0.05;
    if (step === 5 || step === 11) enabled = questState.phase === 'return'
      ? Boolean(questState.returnChoice)
      : questState.report.join(',') === 'position,vital,science';
    if (step === 6) enabled = questState.signalInput.length === 4;
    if (step === 7) enabled = questState.mirrors.join(',') === '1,0,1';
    if (step === 8) enabled = questState.triangulation.length === 3;
    if (step === 9) enabled = questState.vanes.join(',') === '0,1,2';
    if (step === 10) enabled = questState.channels.join(',') === 'true,false,true';
    $('quest-action').disabled = !enabled;
};

const handleQuestGameClick = function handleQuestGameClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button || !questState || questState.completed) return;
    const action = button.dataset.action;
    if (action === 'check-kit') {
      const item = button.dataset.item;
      const expected = ['radio', 'water', 'medical'][questState.checked.size];
      if (item !== expected) {
        questState.checked.clear();
        renderQuestGame();
        $('quest-feedback').textContent = 'Ordre incorrect. Repars de la radio, puis confirme l’eau et le kit médical.';
        playTone(235, 0.07, 'triangle');
      } else {
        questState.checked.add(item);
        renderQuestGame();
        $('quest-feedback').textContent = `${questState.checked.size} / 3 contrôles confirmés dans le bon ordre.`;
        playTone(480 + questState.checked.size * 90, 0.05);
      }
    } else if (action === 'solar') {
      const index = Number(button.dataset.index);
      questState.solar[index] = !questState.solar[index];
      renderQuestGame();
      $('quest-feedback').textContent = 'Connecteur orienté. Le panneau se recharge quand les deux segments sont horizontaux.';
    } else if (action === 'frequency') {
      questState.frequency = Math.round((questState.frequency + Number(button.dataset.delta)) * 10) / 10;
      questState.frequency = clamp(questState.frequency, 140, 151);
      renderQuestGame();
      $('quest-feedback').textContent = Math.abs(questState.frequency - 145.8) < 0.05 ? 'Porteuse verrouillée. Nia reçoit le signal.' : 'La porteuse grésille encore. Ajuste par crans de 0,2 MHz.';
    } else if (action === 'water') {
      questState.waterRover = clamp(questState.waterRover + Number(button.dataset.delta), 0, 6);
      renderQuestGame();
      $('quest-feedback').textContent = `${questState.waterRover} L pour QrX16 · ${6 - questState.waterRover} L pour le kit médical.`;
    } else if (action === 'return') {
      questState.returnChoice = button.dataset.choice;
      renderQuestGame();
      $('quest-feedback').textContent = 'Plan sélectionné. Valide-le pour transmettre ton bilan au QG.';
    } else if (action === 'report') {
      const packet = button.dataset.packet;
      const expected = ['position', 'vital', 'science'][questState.report.length];
      if (packet !== expected) {
        questState.report = [];
        renderQuestGame();
        $('quest-feedback').textContent = 'Ordre refusé par le QG. Nia a effacé les fragments; recommence par la position.';
        playTone(235, 0.08, 'triangle');
      } else {
        questState.report.push(packet);
        renderQuestGame();
        $('quest-feedback').textContent = questState.report.length === 3 ? 'Trois fragments reçus. Le QG attend la validation finale.' : `Fragment ${questState.report.length} / 3 reçu · continue dans l’ordre.`;
      }
    } else if (action === 'signal') {
      if (questState.signalInput.length >= 4) return;
      questState.signalInput.push(button.dataset.pulse);
      renderQuestGame();
      $('quest-feedback').textContent = 'Impulsion enregistrée. Continue à reproduire le motif reçu.';
    } else if (action === 'mirror') {
      const index = Number(button.dataset.index);
      questState.mirrors[index] = (questState.mirrors[index] + 1) % 4;
      renderQuestGame();
      $('quest-feedback').textContent = 'Miroir tourné. Aligne les trois faisceaux sur le symbole gravé.';
    } else if (action === 'triangulate') {
      questState.triangulation.push(button.dataset.station);
      renderQuestGame();
      $('quest-feedback').textContent = 'Mesure classée. Compare les intensités des trois balises.';
    } else if (action === 'vane') {
      const index = Number(button.dataset.index);
      questState.vanes[index] = (questState.vanes[index] + 1) % 4;
      renderQuestGame();
      $('quest-feedback').textContent = 'Girouette orientée. Suis les relevés de Sana.';
    } else if (action === 'channel') {
      const index = Number(button.dataset.index);
      questState.channels[index] = !questState.channels[index];
      renderQuestGame();
      $('quest-feedback').textContent = 'Configuration du canal actualisée. Vérifie le plan de Sana.';
    }
    updateQuestActionState();
    saveProgress();
};

const questCursorPosition = function questCursorPosition(now) {
    const elapsed = ((now - questState.meterStartedAt) / 2200) % 1;
    const triangle = elapsed < 0.5 ? elapsed * 2 : (1 - elapsed) * 2;
    return 4 + triangle * 92;
};

const animateQuestMeter = function animateQuestMeter(now) {
    if ($('quest-modal').hidden || questState.completed) {
      questAnimationFrame = 0;
      return;
    }
    if (questState.step === 2 || questState.step === 4) {
      questState.meterValue = questCursorPosition(now);
      const cursor = $('scan-cursor');
      if (cursor) cursor.style.left = `${questState.meterValue}%`;
      const value = $('scan-value');
      if (value) value.textContent = `${Math.round(questState.meterValue)}%`;
    }
    questAnimationFrame = requestAnimationFrame(animateQuestMeter);
};

const completeQuestMiniGame = function completeQuestMiniGame() {
    const step = questState.step;
    if (step === 6 && questState.signalInput.join(',') !== 'short,short,long,short') {
      questState.signalInput = [];
      renderQuestGame();
      $('quest-feedback').textContent = 'Séquence incorrecte. Le motif a été rejoué; recommence les quatre impulsions.';
      playTone(230, 0.08, 'triangle');
      return;
    }
    if (step === 8 && questState.triangulation.join(',') !== 'I1,I3,I2') {
      questState.triangulation = [];
      renderQuestGame();
      $('quest-feedback').textContent = 'Ordre incorrect. Recommence du signal le plus fort au plus faible.';
      playTone(230, 0.08, 'triangle');
      return;
    }
    if (step === 2 && !(questState.meterValue >= 43 && questState.meterValue <= 57)) {
      $('quest-feedback').textContent = 'Signal manqué. Attends que le curseur revienne dans la bande et retente.';
      playTone(230, 0.07, 'triangle');
      return;
    }
    if (step === 4 && !questState.sampleSecured) {
      if (!(questState.meterValue >= 64 && questState.meterValue <= 76)) {
        $('quest-feedback').textContent = 'Prélèvement instable. Relâche la commande et réessaie au prochain passage vert.';
        playTone(230, 0.07, 'triangle');
        return;
      }
      questState.sampleSecured = true;
      $('quest-title').textContent = 'Répartir la réserve';
      $('quest-description').textContent = 'L’échantillon est scellé. Distribue les six litres avant de quitter le dépôt.';
      $('quest-action').textContent = 'SCELLER LA RÉSERVE';
      renderQuestGame();
      $('quest-feedback').textContent = 'Échantillon sécurisé. Il reste à affecter 4 L au rover et 2 L au kit médical.';
      playTone(700, 0.09);
      saveProgress();
      return;
    }
    if ((step === 5 || step === 11) && questState.phase === 'return') {
      const correct = requiresEvacuation() ? 'heli' : 'rover';
      if (questState.returnChoice !== correct) {
        $('quest-feedback').textContent = correct === 'heli'
          ? 'Nia bloque le retour autonome : un seuil critique impose l’hélisurface.'
          : 'Le bilan est stable. Garde l’hélisurface en réserve et valide le retour autonome.';
        playTone(230, 0.09, 'triangle');
        return;
      }
      questState.phase = 'report';
      $('quest-kicker').textContent = step === 5 ? 'PROTOCOLE 06 · TÉLÉ-ASSISTANCE' : 'PROTOCOLE 12 · EXTRACTION';
      $('quest-title').textContent = 'Transmettre le rapport';
      $('quest-description').textContent = 'Le plan de retour est validé. Envoie les données dans l’ordre demandé par le QG.';
      $('quest-action').textContent = 'TRANSMETTRE LE RAPPORT';
      renderQuestGame();
      $('quest-feedback').textContent = 'Nia confirme le plan. Transmets la position, le bilan de santé, puis l’échantillon.';
      playTone(620, 0.1);
      saveProgress();
      return;
    }
    showQuestSuccess();
};

const showQuestSuccess = function showQuestSuccess() {
    const completedStep = questState.step;
    const urgentEvacuation = (completedStep === 5 || completedStep === 11) && questState.returnChoice === 'heli';
    questState.completed = true;
    addEvent(missionMessages[completedStep]);
    if (completedStep === 5 || completedStep === 11) {
      addEvent(urgentEvacuation
        ? 'Hélisurface activée · QrX16 escorte l’explorateur jusqu’au camp.'
        : 'QrX16 ramène l’explorateur à Camp Horizon · liaison QG maintenue.');
      player.x = BASE.x + 38; player.y = BASE.y + 13;
      rover.x = BASE.x + 88; rover.y = BASE.y + 8; rover.angle = -Math.PI / 2;
      player.vx = 0; player.vy = 0; player.angle = -Math.PI / 2; onFoot = true;
      if (urgentEvacuation) resources.health = Math.min(100, resources.health + 30);
    }
    missionScore += missionRewards[completedStep];
    let fieldLoot = '';
    if (completedStep === 1) { inventory.battery += 1; fieldLoot = 'Cellule QrX16 +1'; }
    if (completedStep === 4) { inventory.water += 1; fieldLoot = 'Gourde de secours +1'; }
    if (completedStep === 5) { inventory.medical += 1; fieldLoot = 'Trousse médicale +1'; }
    missionStep += 1;
    if (completedStep === 1) resources.battery = Math.min(100, resources.battery + 16);
    else resources.battery = Math.min(100, resources.battery + 5);
    if (completedStep === 4) resources.water = Math.min(100, resources.water + 26);
    playTone(760, 0.12, 'sine');
    updateMissionHud();
    updateResources();
    drawMiniMap();
    const finished = missionStep === missionTargets.length;
    const title = finished ? 'Expédition accomplie' : completedStep === 5 ? 'Premier chapitre terminé' : 'Protocole validé';
    const detail = finished
      ? 'Amara est rentrée saine et sauve. Le rapport CH2019 est transmis au QG et toute l’équipe est réunie au camp.'
      : urgentEvacuation
        ? 'Nia déclenche l’hélisurface. QrX16 escorte l’explorateur jusqu’à Camp Horizon pendant que le QG reçoit le signal de vie.'
      : `${missionMessages[completedStep]} Nia a ajouté le prochain objectif à ta tablette.`;
    $('quest-card').classList.add('success');
    $('quest-stage').textContent = finished ? 'MISSION TERMINÉE' : 'DONNÉES TRANSMISES';
    $('quest-kicker').textContent = 'VALIDATION DU QG · NIA';
    $('quest-title').textContent = title;
    $('quest-description').textContent = '';
    $('quest-hint').textContent = finished ? 'Tu as gardé le lien jusqu’au bout. Toute l’équipe est rentrée.' : missionGuidance[missionStep];
    $('quest-game-content').innerHTML = `<div class="quest-success"><div class="success-seal">✓</div><h2>${finished ? 'RAID RÉUSSI' : 'OBJECTIF ACCOMPLI'}</h2><p>${detail}</p><div class="success-reward"><span>+${missionRewards[completedStep]} PTS</span><span>${fieldLoot || (finished ? 'BILAN VITAL · REÇU' : `ÉTAPE ${missionStep + 1} / ${missionTargets.length} DÉBLOQUÉE`)}</span></div><p class="success-next">${finished ? '121 JOURS EN AUTONOMIE · FIN DE CETTE SORTIE' : objectiveText()[0]}</p></div>`;
    $('quest-feedback').textContent = '';
    $('quest-feedback').classList.add('success');
    $('quest-action').textContent = finished ? 'RETOURNER À L’ACCUEIL' : 'CONTINUER LE RAID';
    $('quest-action').dataset.state = 'continue';
    $('quest-action').disabled = false;
    $('quest-action').focus();
    if (finished) $('quest-action').dataset.finished = 'true';
    $('quest-action').disabled = true;
    speakDialogue(`${title}. ${detail}`, {
      speaker: 'NIA',
      button: $('quest-action'),
      lockElement: $('quest-game-content'),
      statusElement: $('assistant-voice-state'),
      onEnd: ({ cancelled }) => {
        if (cancelled && soundOn) return;
        $('quest-action').disabled = false;
        if (!cancelled) $('quest-action').focus();
      },
    });
    saveProgress();
};

const closeQuestModal = function closeQuestModal() {
    stopDialogueSpeech();
    if (questAnimationFrame) cancelAnimationFrame(questAnimationFrame);
    questAnimationFrame = 0;
    hideAnimated($('quest-modal'));
    document.body.classList.remove('quest-open');
    $('quest-card').classList.remove('success');
    $('quest-feedback').classList.remove('success');
    $('quest-action').dataset.finished = 'false';
    $('world-stage').focus();
    saveProgress();
};

const handleQuestAction = function handleQuestAction() {
    if (questState.completed) {
      const finished = $('quest-action').dataset.finished === 'true';
      closeQuestModal();
      if (finished) returnHome();
      else showToast(`OBJECTIF VALIDÉ · ${objectiveText()[0]}`, 2500);
      return;
    }
    completeQuestMiniGame();
};

