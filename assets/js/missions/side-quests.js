const beginQuestChallenge = function beginQuestChallenge() {
    const target = currentTarget();
    if (target && distanceTo(target) <= 110) {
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
      showToast(`${temple.id} · ${temple.name} balisé. Le défi laser sera ajouté dans une prochaine étape.`, 3600);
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
};
const closeCacheQuest = function closeCacheQuest() { hideAnimated($('cache-quest-modal')); $('interact-touch').focus(); };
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
};
const closeFieldTechQuest = function closeFieldTechQuest() { hideAnimated($('wind-quest-modal')); $('interact-touch').focus(); };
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

const openOasisMarket = function openOasisMarket(index) {
    activeOasis = index;
    pumpProgress = 0;
    marketNpcLine = 0;
    const market = $('market-modal');
    $('market-title').textContent = `Marché · ${OASIS[index].name}`;
    $('market-description').textContent = `Halte sûre près de ${OASIS[index].name}. Échange des jetons fictifs contre des protocoles de survie, ou aide les habitants à réparer la pompe.`;
    $('market-npc-name').textContent = OASIS_MERCHANTS[index].name;
    $('market-npc-dialogue').textContent = OASIS_MERCHANTS[index].lines[marketNpcLine];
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
    const done = oasisPumpDone[index];
    $('pump-feedback').textContent = done ? 'Installation réparée ici.' : `Ordre requis : ${pumpSteps.map((step) => step[1].slice(3).toLowerCase()).join(' → ')}. Une erreur remet la séquence à zéro.`;
    document.querySelectorAll('[data-pump-step]').forEach((button) => { button.disabled = done; });
    showAnimated(market);
    document.body.classList.add('market-open');
    $('market-close').focus();
};

const closeOasisMarket = function closeOasisMarket() {
    hideAnimated($('market-modal'));
    document.body.classList.remove('market-open');
    activeOasis = -1;
    $('interact-touch').focus();
};

  document.querySelectorAll('[data-pump-step]').forEach((button) => button.addEventListener('click', () => {
    if (activeOasis < 0 || oasisPumpDone[activeOasis]) return;
    const pumpSequence = activeOasis === 0 ? ['purge', 'align', 'prime'] : ['rinse', 'filter', 'seal'];
    if (button.dataset.pumpStep !== pumpSequence[pumpProgress]) {
      pumpProgress = 0;
      $('pump-feedback').textContent = 'Séquence refusée. Lis l’ordre conseillé par Nia et recommence.';
      playTone(235, .08, 'triangle');
      return;
    }
    pumpProgress += 1;
    if (pumpProgress < pumpSequence.length) {
      $('pump-feedback').textContent = `Étape ${pumpProgress}/3 confirmée. Continue dans l’ordre indiqué.`;
      playTone(480 + pumpProgress * 100, .06);
      return;
    }
    oasisPumpDone[activeOasis] = true;
    resources.water = Math.min(100, resources.water + 20);
    missionScore += 40;
    document.querySelectorAll('[data-pump-step]').forEach((item) => { item.disabled = true; });
    $('pump-feedback').textContent = 'Installation en service ! +20% eau · +40 points. Cette oasis est remise en état.';
    updateResources(); updateMissionHud(); addEvent(`QUÊTE OASIS · ${OASIS[activeOasis].name} · installation remise en service · +20% eau · +40 pts.`); saveProgress();
    playTone(820, .12);
  }));
  $('market-close').addEventListener('click', closeOasisMarket);
  $('market-modal').addEventListener('click', (event) => { if (event.target.closest('[data-market-close]')) closeOasisMarket(); });
  $('market-npc-talk').addEventListener('click', () => {
    if (activeOasis < 0) return;
    const merchant = OASIS_MERCHANTS[activeOasis];
    marketNpcLine = (marketNpcLine + 1) % merchant.lines.length;
    $('market-npc-dialogue').textContent = merchant.lines[marketNpcLine];
    playTone(520, .05);
  });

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

