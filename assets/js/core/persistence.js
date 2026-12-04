const saveProgress = function saveProgress() {
    if (!hasExpeditionProgress && !questState.started) return;
    try {
      const activeQuest = questState.started && questState.step === missionStep && !questState.completed
        ? {
            step: questState.step,
            checked: [...questState.checked],
            solar: [...questState.solar],
            frequency: questState.frequency,
            waterRover: questState.waterRover,
            sampleSecured: questState.sampleSecured,
            signalInput: [...questState.signalInput],
            mirrors: [...questState.mirrors],
            triangulation: [...questState.triangulation],
            vanes: [...questState.vanes],
            channels: [...questState.channels],
            phase: questState.phase,
            returnChoice: questState.returnChoice,
            report: [...questState.report],
            started: true,
          }
        : null;
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 2,
        worldVersion: WORLD_VERSION,
        missionStep,
        missionScore,
        player: { x: player.x, y: player.y, angle: player.angle },
        rover: { x: rover.x, y: rover.y, angle: rover.angle },
        resources,
        inventory,
        oasisPumpDone,
        cacheQuestDone,
        fieldTechDone,
        fieldTechProgress,
        supplyDropsCollected,
        iotStationsScanned,
        marketQuestProgress,
        activeMarketQuest,
        marketPumpProgress,
        onFoot,
        gameSeconds,
        soundOn,
        trail: trail.slice(-540),
        events: events.slice(0, 7),
        quest: activeQuest,
      }));
    } catch { /* Local-file and private browsing modes may block browser storage. */ }
};

const restoreProgress = function restoreProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || saved.version !== 2) return false;
      const positionScale = saved.worldVersion === WORLD_VERSION ? 1 : 1.5;
      missionStep = clamp(Math.trunc(Number(saved.missionStep) || 0), 0, missionTargets.length);
      missionScore = Math.max(0, Math.trunc(Number(saved.missionScore) || 0));
      for (const [object, target] of [[player, saved.player], [rover, saved.rover]]) {
        if (!target || !Number.isFinite(Number(target.x)) || !Number.isFinite(Number(target.y))) continue;
        object.x = clamp(Number(target.x) * positionScale, 28, WORLD.width - 28);
        object.y = clamp(Number(target.y) * positionScale, 28, WORLD.height - 28);
        if (Number.isFinite(Number(target.angle))) object.angle = Number(target.angle);
      }
      for (const key of Object.keys(resources)) {
        resources[key] = clamp(Number(saved.resources?.[key]) || 0, 0, 100);
      }
      for (const key of Object.keys(inventory)) {
        const value = Number(saved.inventory?.[key]);
        inventory[key] = Number.isFinite(value) ? clamp(Math.trunc(value), 0, 20) : ({ medical: 2, water: 2, battery: 1, seal: 0 }[key]);
      }
      onFoot = Boolean(saved.onFoot);
      gameSeconds = Math.max(0, Number(saved.gameSeconds) || gameSeconds);
      soundOn = saved.soundOn !== false;
      oasisPumpDone = Array.isArray(saved.oasisPumpDone) ? [Boolean(saved.oasisPumpDone[0]), Boolean(saved.oasisPumpDone[1])] : [false, false];
      cacheQuestDone = Boolean(saved.cacheQuestDone);
      fieldTechDone = Boolean(saved.fieldTechDone);
      fieldTechProgress = clamp(Math.trunc(Number(saved.fieldTechProgress) || 0), 0, 3);
      supplyDropsCollected = Array.isArray(saved.supplyDropsCollected) ? SUPPLY_DROPS.map((_, index) => Boolean(saved.supplyDropsCollected[index])) : [false, false, false];
      iotStationsScanned = Array.isArray(saved.iotStationsScanned) ? IOT_STATIONS.map((_, index) => Boolean(saved.iotStationsScanned[index])) : [false, false, false];
      marketQuestProgress = Array.isArray(saved.marketQuestProgress)
        ? MARKET_QUESTS.map((_, index) => clamp(Math.trunc(Number(saved.marketQuestProgress[index]) || 0), 0, 3))
        : MARKET_QUESTS.map((_, index) => oasisPumpDone[index] ? 3 : 0);
      const savedActiveMarketQuest = Math.trunc(Number(saved.activeMarketQuest));
      activeMarketQuest = Number.isInteger(savedActiveMarketQuest) && savedActiveMarketQuest >= 0 && savedActiveMarketQuest < MARKET_QUESTS.length && [1, 2].includes(marketQuestProgress[savedActiveMarketQuest])
        ? savedActiveMarketQuest
        : marketQuestProgress.findIndex((stage) => stage === 1 || stage === 2);
      // Older saves recorded C1 as a recovered supply box without its new quest item.
      if (supplyDropsCollected[0] && marketQuestProgress[0] < 3 && inventory.seal === 0) inventory.seal = 1;
      marketPumpProgress = Array.isArray(saved.marketPumpProgress)
        ? MARKET_QUESTS.map((_, index) => clamp(Math.trunc(Number(saved.marketPumpProgress[index]) || 0), 0, 3))
        : [0, 0];
      if (Array.isArray(saved.trail)) {
        saved.trail.filter((point) => Number.isFinite(point?.x) && Number.isFinite(point?.y))
          .slice(-540).forEach((point) => trail.push({
            x: clamp(point.x * positionScale, 0, WORLD.width),
            y: clamp(point.y * positionScale, 0, WORLD.height),
            angle: Number.isFinite(point.angle) ? point.angle : 0,
            vehicle: point.vehicle === true,
          }));
      }
      if (Array.isArray(saved.events)) savedEvents = saved.events.filter((event) => typeof event?.message === 'string').slice(0, 7);
      if (saved.quest && saved.quest.step === missionStep && Number.isInteger(saved.quest.step) && saved.quest.started) {
        const validItems = new Set(['radio', 'water', 'medical']);
        const validPackets = ['position', 'vital', 'science'];
        const validStations = ['I1', 'I2', 'I3'];
        const checked = Array.isArray(saved.quest.checked) ? saved.quest.checked.filter((item) => validItems.has(item)) : [];
        const savedWaterRover = Number(saved.quest.waterRover);
        const report = [];
        for (const packet of Array.isArray(saved.quest.report) ? saved.quest.report : []) {
          if (packet !== validPackets[report.length]) break;
          report.push(packet);
        }
        questState = {
          step: missionStep,
          checked: new Set(checked),
          solar: Array.isArray(saved.quest.solar) ? [Boolean(saved.quest.solar[0]), Boolean(saved.quest.solar[1])] : [false, false],
          frequency: clamp(Number(saved.quest.frequency) || 144.6, 140, 151),
          waterRover: clamp(Math.trunc(Number.isFinite(savedWaterRover) ? savedWaterRover : 3), 0, 6),
          sampleSecured: Boolean(saved.quest.sampleSecured),
          signalInput: Array.isArray(saved.quest.signalInput) ? saved.quest.signalInput.filter((pulse) => pulse === 'short' || pulse === 'long').slice(0, 4) : [],
          mirrors: [0, 1, 2].map((index) => clamp(Math.trunc(Number(saved.quest.mirrors?.[index]) || 0), 0, 3)),
          triangulation: Array.isArray(saved.quest.triangulation) ? saved.quest.triangulation.filter((station) => validStations.includes(station)).slice(0, 3) : [],
          vanes: [0, 1, 2].map((index) => clamp(Math.trunc(Number(saved.quest.vanes?.[index]) || 0), 0, 3)),
          channels: Array.isArray(saved.quest.channels) ? [Boolean(saved.quest.channels[0]), Boolean(saved.quest.channels[1]), Boolean(saved.quest.channels[2])] : [false, false, false],
          phase: saved.quest.phase === 'report' ? 'report' : 'return',
          returnChoice: ['rover', 'heli'].includes(saved.quest.returnChoice) ? saved.quest.returnChoice : '',
          report,
          completed: false,
          started: true,
        };
      }
      syncSoundButtons();
      return true;
    } catch { return false; }
};

