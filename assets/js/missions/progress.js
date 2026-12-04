const objectiveText = function objectiveText() {
    const objectives = [
      ['Vérifier le paquetage', 'Contrôlez la radio, l’eau et le kit médical. Nia suit le départ depuis le QG.'],
      ['Relancer le solaire', 'Remettez en ligne les deux segments du panneau pour restaurer la charge du camp.'],
      ['Inspecter CH2019', 'Rejoignez la balise, descendez de QrX16 et verrouillez le retour du capteur.'],
      ['Rétablir la liaison', 'Au relais de crête, retrouvez 145,8 MHz pour transmettre les données au QG.'],
      ['Échantillon et réserve', 'Au dépôt, prélève le sol puis répartis les six litres entre QrX16 et le kit.'],
      ['Retour et transmission', 'Au point H, choisis le retour adapté et envoie le rapport au QG.'],
      ['Un SOS dans le silence', 'Au camp, décode le message qui appelle à l’aide depuis le Temple du Vent.'],
      ['Les miroirs des Éclats', 'Au temple T1, ouvre l’archive qui authentifiera le signal de détresse.'],
      ['La position d’Amara', 'Trie les relevés CH2019 pour trianguler la scientifique isolée.'],
      ['La fenêtre d’accalmie', 'Avec Sana, prépare une fenêtre météo sûre avant de partir secourir Amara.'],
      ['Rallumer le relais', 'Rétablis les canaux de secours et envoie la position d’Amara au QG.'],
      ['Ramener Amara', 'Au Temple du Vent, organise l’extraction et conclus le rapport de mission.'],
      ['Histoire accomplie', 'Amara est rentrée saine et sauve. Le QG clôt le dossier CH2019.'],
    ];
    return objectives[Math.min(missionStep, objectives.length - 1)];
};

const updateMissionHud = function updateMissionHud() {
    const [title, copy] = objectiveText();
    const total = missionTargets.length;
    $('objective-title').textContent = title;
    $('objective-copy').textContent = copy;
    $('mission-status').textContent = missionStep >= total ? 'MISSION ACCOMPLIE' : `ÉTAPE ${missionStep + 1} / ${total}`;
    $('mission-progress').textContent = `${Math.min(missionStep, total)} / ${total}`;
    $('objective-progress').style.width = `${(missionStep / total) * 100}%`;
    $('score').textContent = String(missionScore).padStart(4, '0');

    document.querySelectorAll('.mission-list li').forEach((item, index) => {
      item.classList.toggle('complete', index < missionStep);
      item.classList.toggle('active', index === missionStep && missionStep < total);
    });
    document.querySelectorAll('[data-oasis]').forEach((item, index) => item.classList.toggle('complete', Boolean(oasisPumpDone[index])));
    document.querySelector('[data-cache-quest]')?.classList.toggle('complete', cacheQuestDone);
    document.querySelector('[data-wind-quest]')?.classList.toggle('complete', fieldTechDone);
    const dropCount = supplyDropsCollected.filter(Boolean).length;
    const stationCount = iotStationsScanned.filter(Boolean).length;
    document.querySelector('[data-supply-quest]')?.classList.toggle('complete', dropCount === SUPPLY_DROPS.length);
    document.querySelector('[data-iot-quest]')?.classList.toggle('complete', stationCount === IOT_STATIONS.length);
    $('supply-quest-progress').textContent = `${dropCount}/${SUPPLY_DROPS.length} caisses`;
    $('iot-quest-progress').textContent = `${stationCount}/${IOT_STATIONS.length} balises`;
    $('coordinates').textContent = `${(23.53 + (player.y - BASE.y) / 100000).toFixed(3)}° S · ${(15.75 + (player.x - BASE.x) / 100000).toFixed(3)}° E`;
    $('movement-mode').textContent = onFoot ? 'EXPLORATEUR À PIED' : 'PILOTAGE QrX16';
    $('movement-hint').textContent = onFoot ? 'WASD · avancer / inspecter' : 'WASD · conduire · F pour sortir';
    $('vehicle-toggle').innerHTML = onFoot ? 'MONTER<br><small>F · QrX16</small>' : 'DESCENDRE<br><small>F · à pied</small>';
    $('boost').innerHTML = onFoot ? 'SPRINT<br><small>SHIFT</small>' : 'BOOST<br><small>SHIFT</small>';
    $('assistant-message').textContent = missionGuidance[Math.min(missionStep, missionGuidance.length - 1)];
    updateMarketQuestHud();
    updateInteraction();
};

const collectSupplyDrop = function collectSupplyDrop(index) {
    const drop = SUPPLY_DROPS[index];
    if (!drop || supplyDropsCollected[index]) { showToast('Cette caisse a déjà été récupérée.', 1800); return; }
    supplyDropsCollected[index] = true;
    inventory[drop.item] = Math.min(20, inventory[drop.item] + 1);
    const advancesYaraQuest = activeMarketQuest === 0 && marketQuestProgress[0] === 1 && index === MARKET_QUESTS[0].pickupIndex;
    if (advancesYaraQuest) {
      marketQuestProgress[0] = 2;
      addEvent('YARA · le joint de pompe retrouvé dans C1 · retourne à l’oasis des Aiguilles.');
    }
    const count = supplyDropsCollected.filter(Boolean).length;
    addEvent(`${drop.id} · convoi retrouvé · ${drop.label} +1 · charge du sac ${getInventoryWeight().toFixed(1)} kg.`);
    if (count === SUPPLY_DROPS.length) {
      missionScore += 75;
      addEvent('CONVOI RETROUVÉ · 3/3 caisses · +75 pts · ravitaillement transmis au QG.');
      showToast(`CONVOI RETROUVÉ · 3/3 · +75 pts · sac ${getInventoryWeight().toFixed(1)} kg.`, 4000);
    } else {
      showToast(`${drop.id} · ${drop.label} +1 · ${count}/${SUPPLY_DROPS.length} caisses · ${getInventoryWeight().toFixed(1)} kg.`, 3200);
    }
    if (advancesYaraQuest) {
      showToast('JOINT DE POMPE TROUVÉ · rapporte-le à Yara à l’oasis des Aiguilles.', 4200);
      speakDialogue('Tu as trouvé le joint. Bien joué ! Rapporte-le à Yara à l’oasis des Aiguilles pour réparer la pompe.', { speaker: 'NIA', statusElement: $('assistant-voice-state') });
    }
    updateMissionHud(); updateResources(); saveProgress(); playTone(680, .09);
};

const scanIotStation = function scanIotStation(index) {
    const station = IOT_STATIONS[index];
    if (!station || iotStationsScanned[index]) { showToast('Cette balise a déjà transmis son relevé.', 1800); return; }
    iotStationsScanned[index] = true;
    const { temperature, groundTemp, humidity, wind, solar } = currentReadings;
    const count = iotStationsScanned.filter(Boolean).length;
    const advancesIdrisQuest = activeMarketQuest === 1 && marketQuestProgress[1] === 1 && index === MARKET_QUESTS[1].pickupIndex;
    if (advancesIdrisQuest) {
      marketQuestProgress[1] = 2;
      addEvent('IDRIS · relevé de la nappe reçu depuis I3 · retourne à l’oasis du Vent.');
    }
    addEvent(`${station.id} · ${station.name} synchronisée · air ${temperature.toFixed(1)}°C · sol ${groundTemp.toFixed(1)}°C · ${Math.round(humidity)}% HR · vent ${wind.toFixed(0)} km/h · solaire ${solar}% · réseau CH2019 ${count}/3.`);
    if (count === IOT_STATIONS.length) {
      inventory.battery = Math.min(20, inventory.battery + 1);
      missionScore += 90;
      addEvent('RÉSEAU CH2019 RECONSTRUIT · 3/3 balises · cellule QrX16 +1 · +90 pts.');
      showToast('RÉSEAU CH2019 RECONSTRUIT · cellule QrX16 +1 · +90 pts.', 4000);
    } else {
      const linkHint = count === 1 ? 'première zone radio activée' : 'liaison visible sur la carte';
      showToast(`${station.id} synchronisée · ${count}/${IOT_STATIONS.length} balises · ${linkHint}.`, 3400);
    }
    if (advancesIdrisQuest) {
      showToast('RELEVÉ DE LA NAPPE REÇU · rapporte-le à Idris à l’oasis du Vent.', 4200);
      speakDialogue('Le signal montre une nappe sous le puits. Rapporte le relevé à Idris à l’oasis du Vent; il saura régler le filtre.', { speaker: 'NIA', statusElement: $('assistant-voice-state') });
    }
    updateMissionHud(); updateResources(); updateTelemetry(); saveProgress(); playTone(740, .1);
};

