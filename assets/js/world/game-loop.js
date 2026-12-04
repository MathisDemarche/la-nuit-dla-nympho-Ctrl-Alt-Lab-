const updateInteraction = function updateInteraction() {
    const target = currentTarget();
    const prompt = $('interaction-prompt');
    const targetDistance = target ? distanceTo(target) : Infinity;
    $('quest-marker').querySelector('b').textContent = activeMarketQuest >= 0 ? 'CONTRAT ACTIF' : 'OBJECTIF ACTIF';
    if (target && targetDistance < 110) {
      const actions = [
        'VÉRIFIER LE PAQUETAGE', 'REMETTRE LE SOLAIRE EN SERVICE', 'BALAYER LE PÉRIMÈTRE',
        'ACCORDER LE RELAIS', 'PRÉLEVER + RATIONNER L’EAU', 'CHOISIR LE RETOUR + TRANSMETTRE',
        'DÉCODER LE SOS', 'OUVRIR L’ARCHIVE DES ÉCLATS', 'TRIANGULER LE SIGNAL',
        'CALCULER L’ACCALMIE AVEC SANA', 'RALLUMER LE RELAIS DE SECOURS', 'EXTRAIRE AMARA',
      ];
      const contract = activeMarketQuest >= 0 ? MARKET_QUESTS[activeMarketQuest] : null;
      const requiresFoot = Boolean(contract) || missionStep >= 2;
      prompt.hidden = false;
      $('quest-marker').querySelector('b').textContent = contract ? 'CONTRAT ACTIF' : 'OBJECTIF ACTIF';
      $('tablet-objective').textContent = `${target.name.toUpperCase()} · ${Math.round(targetDistance)} M`;
      $('target-distance').textContent = requiresFoot && !onFoot ? 'DESCENDRE · F' : `À PORTÉE · ${requiresFoot ? 'E À PIED' : 'E'}`;
      $('location-name').textContent = target.name.toUpperCase();
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = requiresFoot && !onFoot ? 'DESCENDRE <kbd>F</kbd>' : 'INTERAGIR <kbd>E</kbd>';
      $('interaction-key').textContent = requiresFoot && !onFoot ? 'F' : 'E';
      $('interaction-label').textContent = requiresFoot && !onFoot
        ? 'DESCENDRE POUR INTERAGIR'
        : contract ? (marketQuestProgress[activeMarketQuest] === 1 ? contract.pickupAction : contract.returnAction)
          : actions[missionStep];
      return;
    }
    const nearbyOasis = OASIS.find((oasis) => distanceTo(oasis) < 125);
    if (nearbyOasis) {
      prompt.hidden = false;
      $('location-name').textContent = nearbyOasis.name.toUpperCase();
      $('target-distance').textContent = onFoot ? 'MARCHÉ · E POUR ENTRER' : 'DESCENDS · F';
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = onFoot ? 'ENTRER AU MARCHÉ <kbd>E</kbd>' : 'DESCENDRE <kbd>F</kbd>';
      $('interaction-key').textContent = onFoot ? 'E' : 'F';
      $('interaction-label').textContent = onFoot ? 'MARCHÉ · CONTRAT DU MARCHAND + S.L.O.T.' : 'DESCENDS POUR EXPLORER L’OASIS';
      return;
    }
    if (distanceTo(CACHE) < 92) {
      prompt.hidden = false;
      $('location-name').textContent = 'CACHE DE SECOURS';
      $('target-distance').textContent = onFoot ? (cacheQuestDone ? 'CACHE VIDE' : 'FOUILLE · E') : 'DESCENDS · F';
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = onFoot ? 'FOUILLER LA CACHE <kbd>E</kbd>' : 'DESCENDRE <kbd>F</kbd>';
      $('interaction-key').textContent = onFoot ? 'E' : 'F';
      $('interaction-label').textContent = onFoot ? 'QUÊTE · TRIER LA BALISE' : 'DESCENDS POUR FOUILLER';
      return;
    }
    if (distanceTo(FIELD_TECH) < 112) {
      prompt.hidden = false;
      $('location-name').textContent = 'SANA · STATION MÉTÉO';
      $('target-distance').textContent = onFoot ? (fieldTechDone ? 'CONSEIL · E' : 'QUÊTE · E POUR PARLER') : 'DESCENDS · F';
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = onFoot ? 'PARLER À SANA <kbd>E</kbd>' : 'DESCENDRE <kbd>F</kbd>';
      $('interaction-key').textContent = onFoot ? 'E' : 'F';
      $('interaction-label').textContent = onFoot ? (fieldTechDone ? 'SANA · STATION RÉPARÉE' : 'QUÊTE · RECALIBRER LA GIROUETTE') : 'DESCENDS POUR AIDER SANA';
      return;
    }
    const nearbyTemple = TEMPLES.find((site) => distanceTo(site) < 105);
    if (nearbyTemple) {
      prompt.hidden = false;
      $('location-name').textContent = `${nearbyTemple.id} · ${nearbyTemple.name.toUpperCase()}`;
      $('target-distance').textContent = onFoot ? 'SITE BALISÉ · E' : 'DESCENDS · F';
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = onFoot ? 'EXAMINER LE SITE <kbd>E</kbd>' : 'DESCENDRE <kbd>F</kbd>';
      $('interaction-key').textContent = onFoot ? 'E' : 'F';
      $('interaction-label').textContent = onFoot ? 'ÉPREUVE DÉDALE 3D · E POUR ENTRER' : 'DESCENDS POUR EXAMINER';
      return;
    }
    const nearbyDrop = SUPPLY_DROPS.find((drop, index) => !supplyDropsCollected[index] && distanceTo(drop) < 95);
    if (nearbyDrop) {
      prompt.hidden = false;
      $('location-name').textContent = `CONVOI · ${nearbyDrop.id}`;
      $('target-distance').textContent = onFoot ? 'RAVITAILLEMENT · E' : 'DESCENDS · F';
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = onFoot ? `OUVRIR ${nearbyDrop.id} <kbd>E</kbd>` : 'DESCENDRE <kbd>F</kbd>';
      $('interaction-key').textContent = onFoot ? 'E' : 'F';
      $('interaction-label').textContent = onFoot ? `CAISSE · ${nearbyDrop.label.toUpperCase()} · POIDS +${ITEM_WEIGHTS[nearbyDrop.item].toFixed(1)} KG` : 'DESCENDS POUR RÉCUPÉRER';
      return;
    }
    const nearbyStation = IOT_STATIONS.find((station, index) => !iotStationsScanned[index] && distanceTo(station) < 100);
    if (nearbyStation) {
      prompt.hidden = false;
      $('location-name').textContent = `CH2019 · ${nearbyStation.id}`;
      $('target-distance').textContent = onFoot ? 'BALISE IOT · E' : 'DESCENDS · F';
      $('interact-touch').disabled = false;
      $('interact-touch').innerHTML = onFoot ? `SYNCHRONISER <kbd>E</kbd>` : 'DESCENDRE <kbd>F</kbd>';
      $('interaction-key').textContent = onFoot ? 'E' : 'F';
      $('interaction-label').textContent = onFoot ? 'RELEVER TEMPÉRATURE · HUMIDITÉ · VENT' : 'DESCENDS POUR SYNCHRONISER';
      return;
    }
    if (!target) {
      prompt.hidden = true;
      $('target-distance').textContent = 'RAID TERMINÉ';
      $('tablet-objective').textContent = 'RAID TERMINÉ · DONNÉES TRANSMISES';
      $('location-name').textContent = 'CAMP HORIZON · RAID TERMINÉ';
      $('interact-touch').textContent = 'RAID TERMINÉ';
      $('interact-touch').disabled = true;
      return;
    }
    $('interact-touch').disabled = false;
    const distance = distanceTo(target);
    const contract = activeMarketQuest >= 0 ? MARKET_QUESTS[activeMarketQuest] : null;
    const requiresFoot = Boolean(contract) || missionStep >= 2;
    const nearTarget = distance < 110;
    prompt.hidden = !nearTarget;
    $('quest-marker').querySelector('b').textContent = contract ? 'CONTRAT ACTIF' : 'OBJECTIF ACTIF';
    $('tablet-objective').textContent = `${target.name.toUpperCase()} · ${Math.round(distance)} M`;
    $('target-distance').textContent = nearTarget ? (requiresFoot && !onFoot ? 'DESCENDRE · F' : `À PORTÉE · ${requiresFoot ? 'E À PIED' : 'E'}`) : `${Math.round(distance)} M`;
    $('location-name').textContent = nearTarget ? target.name.toUpperCase() : 'SECTEUR NAMIB · EXPLORATION';
    $('interact-touch').innerHTML = nearTarget && requiresFoot && !onFoot ? 'DESCENDRE <kbd>F</kbd>' : 'INTERAGIR <kbd>E</kbd>';
    if (nearTarget) {
      const actions = [
        'VÉRIFIER LE PAQUETAGE', 'REMETTRE LE SOLAIRE EN SERVICE', 'BALAYER LE PÉRIMÈTRE',
        'ACCORDER LE RELAIS', 'PRÉLEVER + RATIONNER L’EAU', 'CHOISIR LE RETOUR + TRANSMETTRE',
        'DÉCODER LE SOS', 'OUVRIR L’ARCHIVE DES ÉCLATS', 'TRIANGULER LE SIGNAL',
        'CALCULER L’ACCALMIE AVEC SANA', 'RALLUMER LE RELAIS DE SECOURS', 'EXTRAIRE AMARA',
      ];
      $('interaction-key').textContent = requiresFoot && !onFoot ? 'F' : 'E';
      $('interaction-label').textContent = requiresFoot && !onFoot
        ? 'DESCENDRE POUR INTERAGIR'
        : contract ? (marketQuestProgress[activeMarketQuest] === 1 ? contract.pickupAction : contract.returnAction)
          : actions[missionStep];
    } else {
      $('interaction-key').textContent = 'E';
    }
};

const updateFrame = function updateFrame(now) {
    if (!gameLoopRunning) return;
    try {
      if (!lastFrame) lastFrame = now;
      const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
      lastFrame = now;
      gameSeconds += dt;
      saveAccumulator += dt;
      if (saveAccumulator >= 3) { saveAccumulator = 0; saveProgress(); }
      if ($('quest-modal').hidden && $('market-modal').hidden && $('cache-quest-modal').hidden && $('wind-quest-modal').hidden && $('temple-laser-modal').hidden && !document.querySelector('.slot-overlay') && !document.body.classList.contains('dialogue-speaking')) updatePlayer(dt);
      else { keys.clear(); player.vx = 0; player.vy = 0; }
      sampleAccumulator += dt;
      if (sampleAccumulator >= 2) {
        sampleAccumulator = 0;
        updateTelemetry();
        updateMissionHud();
      }
      updateInteraction();
      renderWorldSafely(now, dt);
      if (now - lastMapDraw > 700) {
        lastMapDraw = now;
        drawMiniMap(previewMapCanvas, previewMapContext);
        if (!$('tablet-screen').hidden && !$('page-map').hidden) drawMiniMap();
      }
      if (toastText && now > toastUntil) { $('toast').hidden = true; toastText = ''; }
    } catch (error) {
      if (!frameErrorReported) {
        frameErrorReported = true;
        console.error('CH2019 · une fonction d’interface a échoué; la boucle de jeu continue.', error);
        showToast('Une interface a rencontré une erreur. La partie continue; réduis puis rouvre la tablette.', 4200);
      }
    } finally {
      if (gameLoopRunning) requestAnimationFrame(updateFrame);
    }
};

  document.querySelectorAll('[data-drive]').forEach((button) => {
    const direction = button.dataset.drive;
    const press = (event) => {
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      keys.add(direction);
      button.classList.add('active');
    };
    const release = () => { keys.delete(direction); button.classList.remove('active'); };
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
  });

