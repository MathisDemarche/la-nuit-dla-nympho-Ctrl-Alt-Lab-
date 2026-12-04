const beginQuestChallenge = function beginQuestChallenge() {
    if (activeMarketQuest >= 0) {
      const contract = MARKET_QUESTS[activeMarketQuest];
      const stage = marketQuestProgress[activeMarketQuest];
      if (stage === 1) {
        const pickup = contract.pickupType === 'drop' ? SUPPLY_DROPS[contract.pickupIndex] : IOT_STATIONS[contract.pickupIndex];
        if (distanceTo(pickup) <= 110) {
          if (!onFoot) { showToast(`Descends de QrX16 avec F pour ${contract.pickupAction.toLowerCase()}.`, 2600); return; }
          if (contract.pickupType === 'drop') collectSupplyDrop(contract.pickupIndex);
          else scanIotStation(contract.pickupIndex);
          return;
        }
      }
      if (stage === 2 && distanceTo(OASIS[contract.oasisIndex]) < 125) {
        if (!onFoot) { showToast(`Descends de QrX16 avec F pour retrouver ${contract.merchant}.`, 2400); return; }
        openOasisMarket(contract.oasisIndex);
        return;
      }
    }
    const target = currentTarget();
    if (target && distanceTo(target) <= 110) {
      const templeTarget = TEMPLES.find((site) => site.id === target.id);
      if (templeTarget) {
        if (!onFoot) { showToast('Descends de QrX16 avec F pour entrer dans le temple.', 2400); return; }
        openTempleLaser(templeTarget, true);
        return;
      }
      if (missionStep >= 2 && !onFoot) {
        showToast('Descends de QrX16 avec F pour inspecter ce repère.', 2200);
        return;
      }
      openQuestModal();
      return;
    }
    const oasisIndex = OASIS.findIndex((oasis) => distanceTo(oasis) < 125);
    if (oasisIndex >= 0) {
      if (!onFoot) { showToast('Descends de QrX16 pour entrer dans le marché.', 2400); return; }
      openOasisMarket(oasisIndex);
      return;
    }
    if (distanceTo(CACHE) < 92) {
      if (!onFoot) { showToast('Descends de QrX16 pour fouiller la cache.', 2200); return; }
      openCacheQuest();
      return;
    }
    if (distanceTo(FIELD_TECH) < 112) {
      if (!onFoot) { showToast('Descends de QrX16 avec F pour parler à Sana.', 2200); return; }
      openFieldTechQuest();
      return;
    }
    const temple = TEMPLES.find((site) => distanceTo(site) < 105);
    if (temple) {
      if (!onFoot) { showToast('Descends de QrX16 pour examiner le site.', 2200); return; }
      openTempleLaser(temple, false);
      return;
    }
    const dropIndex = SUPPLY_DROPS.findIndex((drop) => distanceTo(drop) < 95);
    if (dropIndex >= 0) {
      if (!onFoot) { showToast('Descends de QrX16 pour soulever cette caisse.', 2200); return; }
      collectSupplyDrop(dropIndex);
      return;
    }
    const stationIndex = IOT_STATIONS.findIndex((site) => distanceTo(site) < 100);
    if (stationIndex >= 0) {
      if (!onFoot) { showToast('Descends de QrX16 pour synchroniser la balise.', 2200); return; }
      scanIotStation(stationIndex);
      return;
    }
    if (!target) {
      showToast('RAID TERMINÉ · les données ont été transmises au QG.', 2200);
      return;
    }
    if (distanceTo(target) > 110) {
      showToast('Approchez-vous du repère de mission pour interagir.', 1800);
      return;
    }
    if (missionStep >= 2 && !onFoot) {
      showToast('Descendez de QrX16 avec F pour inspecter ce repère.', 2200);
      return;
    }
    openQuestModal();
};

const openCacheQuest = function openCacheQuest() {
    if (cacheQuestDone) { showToast('Cette cache a déjà été récupérée · regarde ton sac.', 2300); return; }
    cacheSequenceProgress = 0;
    showAnimated($('cache-quest-modal'));
    $('cache-quest-close').focus();
    speakDialogue('La balise de la caisse est verrouillée. Lis l’étiquette, puis trie les réserves dans le bon ordre : eau, énergie, soins.', {
      speaker: 'NIA',
      lockElement: $('cache-quest-modal').querySelector('.cache-sequence'),
      statusElement: $('assistant-voice-state'),
    });
};
const closeCacheQuest = function closeCacheQuest() { stopDialogueSpeech(); hideAnimated($('cache-quest-modal')); $('interact-touch').focus(); };
  document.querySelectorAll('[data-cache-step]').forEach((button) => button.addEventListener('click', () => {
    const sequence = ['water', 'battery', 'medical'];
    if (button.dataset.cacheStep !== sequence[cacheSequenceProgress]) {
      cacheSequenceProgress = 0;
      $('cache-quest-feedback').textContent = 'Combinaison refusée. Relis l’étiquette : eau → énergie → soins.';
      return;
    }
    cacheSequenceProgress += 1;
    if (cacheSequenceProgress < sequence.length) {
      $('cache-quest-feedback').textContent = `Verrou ${cacheSequenceProgress}/3 ouvert · continue la séquence.`;
      playTone(520 + cacheSequenceProgress * 100, .06);
      return;
    }
    cacheQuestDone = true; inventory.battery += 1; missionScore += 60;
    $('cache-quest-feedback').textContent = 'Cache ouverte · cellule QrX16 +1 · +60 points.';
    addEvent('CACHE DE SECOURS · balise triée · cellule QrX16 +1 · +60 pts.');
    updateMissionHud(); updateResources(); saveProgress(); playTone(850, .12);
    document.querySelectorAll('[data-cache-step]').forEach((item) => { item.disabled = true; });
  }));
  $('cache-quest-close').addEventListener('click', closeCacheQuest);
  $('cache-quest-modal').addEventListener('click', (event) => { if (event.target.closest('[data-cache-close]')) closeCacheQuest(); });

const openFieldTechQuest = function openFieldTechQuest() {
    if (fieldTechDone) { showToast('Sana te remercie · la girouette transmet de nouveau ses données.', 2600); return; }
    $('wind-quest-feedback').textContent = fieldTechProgress ? `Procédure en cours · étape ${fieldTechProgress}/3. Sana te rappelle : écouter, orienter, verrouiller.` : 'Sana : écoute la rafale, oriente la flèche vers le repère, puis verrouille la commande.';
    showAnimated($('wind-quest-modal'));
    $('wind-quest-close').focus();
    speakDialogue('Sana à l’appareil. La girouette est bloquée. Écoute la rafale, oriente la flèche vers le repère, puis verrouille la commande. Je reste avec toi.', {
      speaker: 'SANA',
      lockElement: $('wind-quest-modal').querySelector('.cache-sequence'),
      statusElement: $('assistant-voice-state'),
    });
};
const closeFieldTechQuest = function closeFieldTechQuest() { stopDialogueSpeech(); hideAnimated($('wind-quest-modal')); $('interact-touch').focus(); };
  document.querySelectorAll('[data-wind-step]').forEach((button) => button.addEventListener('click', () => {
    if (fieldTechDone) return;
    const sequence = ['listen', 'align', 'lock'];
    if (button.dataset.windStep !== sequence[fieldTechProgress]) {
      fieldTechProgress = 0;
      $('wind-quest-feedback').textContent = 'La mesure saute. Reprends dans l’ordre : écouter → orienter → verrouiller.';
      saveProgress(); playTone(235, .08, 'triangle');
      return;
    }
    fieldTechProgress += 1;
    if (fieldTechProgress < sequence.length) {
      $('wind-quest-feedback').textContent = `Mesure ${fieldTechProgress}/3 stabilisée. Continue la procédure.`;
      saveProgress(); playTone(480 + fieldTechProgress * 100, .06);
      return;
    }
    fieldTechDone = true;
    fieldTechProgress = 3;
    inventory.medical = Math.min(20, inventory.medical + 1);
    missionScore += 45;
    $('wind-quest-feedback').textContent = 'Girouette recalibrée · trousse médicale +1 · +45 points.';
    document.querySelectorAll('[data-wind-step]').forEach((item) => { item.disabled = true; });
    addEvent('SANA · station météo recalibrée · trousse médicale +1 · +45 pts.');
    updateMissionHud(); updateResources(); saveProgress(); playTone(820, .12);
  }));
  $('wind-quest-close').addEventListener('click', closeFieldTechQuest);
  $('wind-quest-modal').addEventListener('click', (event) => { if (event.target.closest('[data-wind-close]')) closeFieldTechQuest(); });

const getMarketQuestTarget = function getMarketQuestTarget() {
    if (activeMarketQuest < 0 || !MARKET_QUESTS[activeMarketQuest]) return null;
    const quest = MARKET_QUESTS[activeMarketQuest];
    const stage = marketQuestProgress[activeMarketQuest];
    if (stage === 1) return quest.pickupType === 'drop' ? SUPPLY_DROPS[quest.pickupIndex] : IOT_STATIONS[quest.pickupIndex];
    if (stage === 2) return OASIS[quest.oasisIndex];
    return null;
};

const getMarketQuestGuidance = function getMarketQuestGuidance() {
    if (activeMarketQuest < 0) return missionGuidance[Math.min(missionStep, missionGuidance.length - 1)];
    const quest = MARKET_QUESTS[activeMarketQuest];
    return marketQuestProgress[activeMarketQuest] === 1
      ? `${quest.merchant} t’a confié une mission : ${quest.pickupAction.toLowerCase()}. La tablette te guide. Reviens ensuite à l’oasis.`
      : `${quest.pickupName} est validée. Retourne à ${OASIS[quest.oasisIndex].name}, puis termine l’épreuve avec ${quest.merchant}.`;
};

const getMarketNpcLines = function getMarketNpcLines(index) {
    const quest = MARKET_QUESTS[index];
    const progress = marketQuestProgress[index];
    if (progress === 3) return [
      `La pompe tourne à nouveau. Grâce à toi, ${OASIS[index].name} garde son eau pour la nuit.`,
      index === 0 ? 'Prends une gourde avant de repartir. Et garde un œil sur les dunes.' : 'La source est claire. Je vais prévenir les familles de l’oasis.',
    ];
    if (progress === 2 && activeMarketQuest === index) return [
      `${quest.pickupName} ! Tu l’as rapportée. Il ne reste qu’à remettre l’installation en marche.`,
      index === 0 ? 'Purge d’abord le sable, aligne la vanne, puis amorce la pompe.' : 'Rince le préfiltre, remplace la cartouche, puis scelle le réservoir.',
    ];
    if (progress === 1 && activeMarketQuest === index) return [
      `Tu es sur le contrat « ${quest.name} ». La destination est ${quest.pickupName}.`,
      quest.acceptance,
    ];
    return OASIS_MERCHANTS[index].lines;
};

const updateMarketQuestHud = function updateMarketQuestHud() {
    MARKET_QUESTS.forEach((quest, index) => {
      const progress = marketQuestProgress[index];
      const branch = document.querySelector(`[data-market-quest="${index}"]`);
      branch?.classList.toggle('complete', progress === 3);
      branch?.classList.toggle('active', activeMarketQuest === index);
      const label = $(`market-quest-progress-${index}`);
      if (label) label.textContent = progress === 0 && activeMarketQuest >= 0 && activeMarketQuest !== index
        ? `APRÈS ${MARKET_QUESTS[activeMarketQuest].merchant.toUpperCase()}`
        : ['À PRENDRE', `EN ROUTE · ${quest.pickupName}`, 'RETOUR · ÉPREUVE À FINIR', 'TERMINÉE'][progress];
    });
    $('assistant-message').textContent = getMarketQuestGuidance();
};

const renderMarketContract = function renderMarketContract() {
    if (activeOasis < 0) return;
    const quest = MARKET_QUESTS[activeOasis];
    const progress = marketQuestProgress[activeOasis];
    const anotherActive = activeMarketQuest >= 0 && activeMarketQuest !== activeOasis;
    $('market-contract-kicker').textContent = `CONTRAT DE ${quest.merchant.toUpperCase()} · ${OASIS[activeOasis].name.toUpperCase()}`;
    $('market-contract-reward').textContent = `RÉCOMPENSE · ${quest.reward.toUpperCase()}`;
    $('market-contract-title').textContent = quest.name;
    $('market-contract-copy').textContent = anotherActive
      ? `Termine d’abord le contrat de ${MARKET_QUESTS[activeMarketQuest].merchant}. Tu pourras ensuite aider ${quest.merchant}.`
      : progress === 0 ? quest.introduction
        : progress === 1 ? `${quest.merchant} t’attend : ${quest.pickupAction.toLowerCase()}, puis reviens ici. La cible est marquée sur ta carte.`
          : progress === 2 ? `${quest.pickupName} récupérée. ${quest.returnAction} et termine les trois gestes de réparation ci-dessous.`
            : `${quest.merchant} te remercie. Cette oasis a retrouvé son eau; le contrat est terminé.`;
    document.querySelectorAll('.contract-step-list span').forEach((stepElement, stepIndex) => {
      stepElement.textContent = quest.steps[stepIndex];
      stepElement.classList.toggle('done', progress > stepIndex);
      stepElement.classList.toggle('current', progress === stepIndex + 1);
    });
    const action = $('market-contract-action');
    action.disabled = progress !== 0 || anotherActive;
    action.textContent = progress === 3 ? 'CONTRAT TERMINÉ' : progress === 1 ? 'CONTRAT ACCEPTÉ · EN ROUTE' : progress === 2 ? 'PIÈCE RAPPORTÉE · RÉPARE CI-DESSOUS' : anotherActive ? 'TERMINE TON CONTRAT EN COURS' : 'ACCEPTER LE CONTRAT';
    action.dataset.questIndex = String(activeOasis);

    const canRepair = progress === 2 && activeMarketQuest === activeOasis && !oasisPumpDone[activeOasis];
    document.querySelectorAll('[data-pump-step]').forEach((button) => { button.disabled = !canRepair; });
    $('pump-feedback').textContent = progress === 0
      ? 'Commence par accepter le contrat du marchand.'
      : progress === 1 ? `La destination est ${quest.pickupName}. Récupère-la puis reviens.`
        : progress === 2 ? `ÉTAPE ${marketPumpProgress[activeOasis]}/3 · ${activeOasis === 0 ? 'PURGER → ALIGNER → AMORCER' : 'RINCER → FILTRER → SCELLER'}`
          : 'Installation en service · merci pour ton aide.';
};

const acceptMarketQuest = function acceptMarketQuest(index) {
    if (activeMarketQuest >= 0 || marketQuestProgress[index] !== 0) return;
    const quest = MARKET_QUESTS[index];
    const pickupAlreadyKnown = quest.pickupType === 'drop'
      ? supplyDropsCollected[quest.pickupIndex]
      : iotStationsScanned[quest.pickupIndex];
    activeMarketQuest = index;
    marketQuestProgress[index] = pickupAlreadyKnown ? 2 : 1;
    const line = pickupAlreadyKnown
      ? `Bonne nouvelle, tu as déjà récupéré ${quest.pickupName}. Reviens à la pompe : on peut la réparer ensemble.`
      : quest.acceptance;
    $('market-npc-dialogue').textContent = line;
    $('market-npc-voice-state').hidden = false;
    updateMarketQuestHud();
    renderMarketContract();
    updateMissionHud();
    addEvent(`CONTRAT ACCEPTÉ · ${quest.merchant} · ${quest.name} · destination : ${marketQuestProgress[index] === 1 ? quest.pickupName : OASIS[index].name}.`);
    showToast(marketQuestProgress[index] === 1 ? `${quest.merchant} t’a confié une quête · destination ajoutée à la carte.` : `${quest.pickupName} déjà récupérée · retourne à ${OASIS[index].name}.`, 3600);
    saveProgress();
    $('market-npc-card').classList.add('speaking');
    speakDialogue(line, {
      speaker: quest.merchant.toUpperCase(),
      button: $('market-npc-talk'),
      statusElement: $('market-npc-voice-state'),
      lockElement: $('market-quest-flow'),
      onEnd: () => {
        $('market-npc-card').classList.remove('speaking');
        marketNpcLine = getMarketNpcLines(index).length - 1;
        renderMarketContract(); updateInteraction(); $('market-contract-title').focus();
      },
    });
};

const speakMarketLine = function speakMarketLine() {
    if (activeOasis < 0) return;
    const merchant = OASIS_MERCHANTS[activeOasis];
    const lines = getMarketNpcLines(activeOasis);
    marketNpcLine = clamp(marketNpcLine, 0, lines.length - 1);
    const line = lines[marketNpcLine];
    $('market-npc-dialogue').textContent = line;
    $('market-npc-voice-state').hidden = false;
    $('market-npc-card').classList.add('speaking');
    speakDialogue(line, {
      speaker: merchant.name.split(' · ')[0].toUpperCase(),
      button: $('market-npc-talk'),
      lockElement: $('market-quest-flow'),
      statusElement: $('market-npc-voice-state'),
      onEnd: ({ spoken, cancelled }) => {
        $('market-npc-card').classList.remove('speaking');
        if (cancelled) {
          $('market-npc-voice-state').textContent = soundOn ? 'DIALOGUE INTERROMPU · TU PEUX RÉÉCOUTER' : 'SON COUPÉ · DIALOGUE AFFICHÉ';
          $('market-npc-talk').textContent = `RÉÉCOUTER ${merchant.name.split(' · ')[0].toUpperCase()}`;
          return;
        }
        if (!spoken) $('market-npc-voice-state').textContent = soundOn ? 'VOIX INDISPONIBLE · LIS LE DIALOGUE' : 'SON COUPÉ · LIS LE DIALOGUE';
        $('market-npc-talk').textContent = soundOn && spoken
          ? marketNpcLine < lines.length - 1 ? 'ÉCOUTER LA SUITE' : 'RÉÉCOUTER'
          : soundOn ? 'TEXTE SUIVANT' : `PARLER À ${merchant.name.split(' · ')[0].toUpperCase()}`;
      },
    });
};

const openOasisMarket = function openOasisMarket(index) {
    activeOasis = index;
    pumpProgress = marketPumpProgress[index] || 0;
    marketNpcLine = 0;
    const market = $('market-modal');
    $('market-title').textContent = `Marché · ${OASIS[index].name}`;
    $('market-description').textContent = `Halte sûre près de ${OASIS[index].name}. Écoute ${OASIS_MERCHANTS[index].name.split(' · ')[0]}, accepte son contrat et aide l’oasis à survivre.`;
    $('market-npc-name').textContent = OASIS_MERCHANTS[index].name;
    $('market-npc-dialogue').textContent = getMarketNpcLines(index)[marketNpcLine];
    $('market-npc-talk').textContent = `PARLER À ${OASIS_MERCHANTS[index].name.split(' · ')[0].toUpperCase()}`;
    const pumpSteps = index === 0
      ? [['purge', '1 · PURGER'], ['align', '2 · ALIGNER'], ['prime', '3 · AMORCER']]
      : [['rinse', '1 · RINCER'], ['filter', '2 · FILTRER'], ['seal', '3 · SCELLER']];
    $('oasis-task-title').textContent = index === 0 ? 'Remettre la pompe en route' : 'Rendre le puits potable';
    $('oasis-task-copy').textContent = index === 0
      ? 'Purgez le sable, alignez la vanne puis amorcez la pompe. Récompense : +20% d’eau et +40 points.'
      : 'Rincez le préfiltre, remplacez la cartouche puis scellez le réservoir. Récompense : +20% d’eau et +40 points.';
    document.querySelectorAll('[data-pump-step]').forEach((button, step) => {
      button.dataset.pumpStep = pumpSteps[step][0];
      button.textContent = pumpSteps[step][1];
    });
    renderMarketContract();
    showAnimated(market);
    document.body.classList.add('market-open');
    $('market-close').focus();
    $('market-npc-talk').textContent = `ÉCOUTER ${OASIS_MERCHANTS[index].name.split(' · ')[0].toUpperCase()}`;
    $('market-npc-voice-state').hidden = false;
    $('market-npc-voice-state').textContent = 'DIALOGUE EN COURS · ATTENDS LA FIN';
    speakMarketLine();
};

const closeOasisMarket = function closeOasisMarket() {
    stopDialogueSpeech();
    hideAnimated($('market-modal'));
    document.body.classList.remove('market-open');
    $('market-npc-card').classList.remove('speaking');
    activeOasis = -1;
    $('interact-touch').focus();
};

  document.querySelectorAll('[data-pump-step]').forEach((button) => button.addEventListener('click', () => {
    if (activeOasis < 0 || oasisPumpDone[activeOasis] || activeMarketQuest !== activeOasis || marketQuestProgress[activeOasis] !== 2) return;
    const pumpSequence = activeOasis === 0 ? ['purge', 'align', 'prime'] : ['rinse', 'filter', 'seal'];
    if (button.dataset.pumpStep !== pumpSequence[pumpProgress]) {
      pumpProgress = 0;
      marketPumpProgress[activeOasis] = 0;
      $('pump-feedback').textContent = 'Séquence refusée. Lis l’ordre conseillé par Nia et recommence.';
      playTone(235, .08, 'triangle');
      saveProgress();
      return;
    }
    pumpProgress += 1;
    marketPumpProgress[activeOasis] = pumpProgress;
    if (pumpProgress < pumpSequence.length) {
      $('pump-feedback').textContent = `Étape ${pumpProgress}/3 confirmée. Continue dans l’ordre indiqué.`;
      playTone(480 + pumpProgress * 100, .06);
      saveProgress();
      return;
    }
    oasisPumpDone[activeOasis] = true;
    if (activeOasis === 0) inventory.seal = Math.max(0, inventory.seal - 1);
    marketQuestProgress[activeOasis] = 3;
    activeMarketQuest = -1;
    resources.water = Math.min(100, resources.water + 20);
    missionScore += 40;
    document.querySelectorAll('[data-pump-step]').forEach((item) => { item.disabled = true; });
    $('pump-feedback').textContent = 'Installation en service ! +20% eau · +40 points. Cette oasis est remise en état.';
    const finishedQuest = MARKET_QUESTS[activeOasis];
    $('market-npc-dialogue').textContent = `${finishedQuest.merchant} : ${finishedQuest.name} est terminée. Tu viens de sauver la réserve d’eau de toute l’oasis.`;
    updateResources(); updateMarketQuestHud(); renderMarketContract(); updateMissionHud(); addEvent(`QUÊTE TERMINÉE · ${finishedQuest.merchant} · ${finishedQuest.name} · +20% eau · +40 pts.`); saveProgress();
    $('market-npc-card').classList.add('speaking');
    speakDialogue($('market-npc-dialogue').textContent, {
      speaker: finishedQuest.merchant.toUpperCase(),
      button: $('market-npc-talk'),
      statusElement: $('market-npc-voice-state'),
      lockElement: $('market-quest-flow'),
      onEnd: () => { $('market-npc-card').classList.remove('speaking'); $('market-contract-title').focus(); },
    });
    playTone(820, .12);
  }));
  $('market-close').addEventListener('click', closeOasisMarket);
  $('market-modal').addEventListener('click', (event) => { if (event.target.closest('[data-market-close]')) closeOasisMarket(); });
  $('market-npc-talk').addEventListener('click', () => {
    if (activeOasis < 0) return;
    const merchant = OASIS_MERCHANTS[activeOasis];
    const lines = getMarketNpcLines(activeOasis);
    const voiceUnavailable = $('market-npc-voice-state').textContent.includes('VOIX INDISPONIBLE') || $('market-npc-voice-state').textContent.includes('LECTURE VOCALE INDISPONIBLE');
    if (!soundOn || voiceUnavailable) {
      marketNpcLine = (marketNpcLine + 1) % lines.length;
      $('market-npc-dialogue').textContent = lines[marketNpcLine];
      $('market-npc-voice-state').textContent = voiceUnavailable ? 'VOIX INDISPONIBLE · DIALOGUE AFFICHÉ' : 'SON COUPÉ · DIALOGUE AFFICHÉ';
      $('market-npc-talk').textContent = voiceUnavailable ? 'TEXTE SUIVANT' : `LIRE LA SUITE · ${merchant.name.split(' · ')[0].toUpperCase()}`;
      return;
    }
    if (activeDialoguePlayback) return;
    if (marketNpcLine < lines.length - 1 && $('market-npc-voice-state').textContent.includes('A TERMINÉ')) marketNpcLine += 1;
    else if (marketNpcLine >= lines.length - 1 && $('market-npc-voice-state').textContent.includes('A TERMINÉ')) marketNpcLine = 0;
    speakMarketLine();
  });

  $('market-contract-action').addEventListener('click', () => acceptMarketQuest(Number($('market-contract-action').dataset.questIndex)));

  const questCards = [
    { kicker: 'PROTOCOLE 01 · DÉPART', title: 'Vérification du paquetage', description: 'Un seul élément manquant peut compromettre un raid. Confirme les trois équipements avant le départ.' },
    { kicker: 'PROTOCOLE 02 · ÉNERGIE', title: 'Remise en service solaire', description: 'Le panneau fournit l’énergie du camp et de la radio. Oriente les deux connecteurs pour fermer le circuit.' },
    { kicker: 'PROTOCOLE 03 · SÉCURITÉ', title: 'Balayage du périmètre', description: 'CH2019 a détecté un mouvement. Accroche son signal de retour dans la fenêtre verte.' },
    { kicker: 'PROTOCOLE 04 · TÉLÉCOM', title: 'Accord du relais', description: 'Le QG reçoit une porteuse faible. Réaligne l’antenne sur la fréquence de mission.' },
    { kicker: 'PROTOCOLE 05 · SCIENCE & EAU', title: 'Échantillon et réserve', description: 'Stabilise la sonde dans la bande verte, puis répartis les six litres : 4 L pour QrX16 et 2 L pour le kit médical.' },
    { kicker: 'PROTOCOLE 06 · RETOUR & QG', title: 'Retour et transmission', description: 'Au point H, choisis QrX16 ou l’hélisurface selon le bilan vital, puis envoie les trois données au QG dans le bon ordre.' },
    { kicker: 'CHAPITRE II · LE SIGNAL FANTÔME', title: 'Un SOS dans le silence', description: 'CH2019 capte un SOS : décode-le pour découvrir qui appelle.' },
    { kicker: 'PROTOCOLE 08 · ARCHIVES', title: 'Les miroirs des Éclats', description: 'Le Temple des Éclats protège une archive terrain. Oriente les trois miroirs pour diriger la lumière vers le mécanisme.' },
    { kicker: 'PROTOCOLE 09 · TRIANGULATION', title: 'La position d’Amara', description: 'Compare les relevés de trois balises CH2019 et synchronise-les du signal le plus puissant au plus faible.' },
    { kicker: 'PROTOCOLE 10 · MÉTÉO', title: 'La fenêtre d’accalmie', description: 'Avec Sana, règle les girouettes d’après le relevé de terrain pour trouver une fenêtre sûre avant la tempête.' },
    { kicker: 'PROTOCOLE 11 · TÉLÉCOM', title: 'Rallumer le relais', description: 'Reconnecte les canaux de secours au relais de crête pour transmettre les coordonnées d’Amara au QG.' },
    { kicker: 'PROTOCOLE 12 · EXTRACTION', title: 'Ramener Amara', description: 'Au Temple du Vent, choisis le plan d’extraction adapté aux conditions, puis transmets les données dans l’ordre.' },
  ];

