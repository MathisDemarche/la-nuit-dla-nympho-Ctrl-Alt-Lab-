const getInput = function getInput() {
    let x = 0, y = 0;
    if (keys.has('east')) x += 1;
    if (keys.has('west')) x -= 1;
    if (keys.has('south')) y += 1;
    if (keys.has('north')) y -= 1;
    const magnitude = Math.hypot(x, y);
    if (magnitude > 1) { x /= magnitude; y /= magnitude; }
    return { x, y, magnitude: Math.min(1, magnitude) };
};

const updatePlayer = function updatePlayer(dt) {
    const { x, y, magnitude } = getInput();
    const boosting = keys.has('boost') && (onFoot || resources.battery > 1);
    const topSpeed = (onFoot ? (boosting ? 102 : 64) * getCarryFactor() : (boosting ? 226 : 148));
    const desiredVx = x * topSpeed;
    const desiredVy = y * topSpeed;
    const response = magnitude
      ? 1 - Math.exp(-(onFoot ? 9 : 5.3) * dt)
      : 1 - Math.exp(-(onFoot ? 6 : 3.2) * dt);
    player.vx = lerp(player.vx, desiredVx, response);
    player.vy = lerp(player.vy, desiredVy, response);

    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 3) {
      player.x = clamp(player.x + player.vx * dt, 28, WORLD.width - 28);
      player.y = clamp(player.y + player.vy * dt, 28, WORLD.height - 28);
      const targetAngle = Math.atan2(player.vy, player.vx);
      const angleDelta = Math.atan2(Math.sin(targetAngle - player.angle), Math.cos(targetAngle - player.angle));
      player.angle += angleDelta * (1 - Math.exp(-(onFoot ? 13 : 7) * dt));
      const strideLength = boosting ? 54 : 52;
      if (onFoot) walkCycle += (speed * dt / strideLength) * Math.PI * 2;
      trackAccumulator += dt;
      if (trackAccumulator > 0.18) {
        trail.push({ x: player.x, y: player.y, angle: player.angle, vehicle: !onFoot });
        if (trail.length > 720) trail.shift();
        trackAccumulator = 0;
      }
      if (onFoot) {
        footstepAccumulator += dt;
        const stepInterval = strideLength / (Math.max(speed, 1) * 2);
        if (footstepAccumulator >= stepInterval) {
          footstepAccumulator -= stepInterval;
          playTone(Math.cos(walkCycle) > 0 ? 240 : 285, 0.045, 'triangle');
        }
      }
    } else {
      footstepAccumulator = 0;
    }

    const moving = speed > 8;
    if (!onFoot) {
      rover.x = player.x;
      rover.y = player.y;
      rover.angle = player.angle;
      if (moving) {
        engineSoundAccumulator += dt;
        if (engineSoundAccumulator >= (boosting ? 0.48 : 0.72)) {
          engineSoundAccumulator = 0;
          playTone(boosting ? 105 : 82, 0.075, 'sawtooth');
        }
      }
    } else {
      const followX = player.x - rover.x;
      const followY = player.y - rover.y;
      const followDistance = Math.hypot(followX, followY);
      const followRadius = 185;
      const trailingGap = 118;
      if (followDistance > followRadius) {
        const chaseDistance = Math.min(followDistance - trailingGap, 132 * dt);
        const dx = followX / followDistance * chaseDistance;
        const dy = followY / followDistance * chaseDistance;
        rover.x = clamp(rover.x + dx, 28, WORLD.width - 28);
        rover.y = clamp(rover.y + dy, 28, WORLD.height - 28);
        rover.angle = Math.atan2(followY, followX);
      }
    }
    const loadRatio = getInventoryWeight() / INVENTORY_CAPACITY_KG;
    const hydrationLoad = onFoot ? 1 + Math.max(0, loadRatio - 0.7) * 0.42 : 1;
    if (moving) {
      if (!onFoot) resources.battery = Math.max(0, resources.battery - dt * (boosting ? 0.12 : 0.052));
      resources.water = Math.max(0, resources.water - dt * (onFoot ? (boosting ? 0.064 : 0.034) : (boosting ? 0.05 : 0.026)) * hydrationLoad);
    } else {
      resources.water = Math.max(0, resources.water - dt * (onFoot ? 0.0045 : 0.006));
      if (!onFoot) resources.battery = Math.max(0, resources.battery - dt * 0.0035);
    }
    if (currentReadings.temperature > thresholds.tempAlarm || resources.water <= 0) {
      resources.health = Math.max(0, resources.health - dt * (resources.water <= 0 ? 0.19 : 0.14));
    } else if (missionStep === 0 && distanceTo(BASE) < 120) {
      resources.health = Math.min(100, resources.health + dt * 0.8);
    }
    updateResources();
    const speedReadout = `${Math.round(speed * (onFoot ? 0.12 : 0.18))} KM/H${boosting ? (onFoot ? ' · SPRINT' : ' · BOOST') : ''}`;
    if (speedReadout !== lastSpeedReadout) {
      $('speed-readout').textContent = speedReadout;
      lastSpeedReadout = speedReadout;
    }
    $('boost').setAttribute('aria-pressed', String(boosting));
};

const toggleVehicle = function toggleVehicle() {
    if (onFoot) {
      if (Math.hypot(player.x - rover.x, player.y - rover.y) > 125) {
        showToast('QrX16 est trop loin. Rejoignez-le pour prendre le volant.', 2200);
        return;
      }
      player.x = rover.x;
      player.y = rover.y;
      player.angle = rover.angle;
      player.vx = 0;
      player.vy = 0;
      onFoot = false;
      addEvent('Explorateur embarqué à bord de QrX16.');
      playTone(480, 0.08, 'triangle');
      showToast('QrX16 prêt · conduisez vers le repère actif.', 1900);
    } else {
      onFoot = true;
      player.x = clamp(rover.x - Math.cos(rover.angle) * 48, 28, WORLD.width - 28);
      player.y = clamp(rover.y - Math.sin(rover.angle) * 48, 28, WORLD.height - 28);
      player.vx = 0;
      player.vy = 0;
      addEvent('Explorateur à pied · QrX16 stationné près du repère.');
      playTone(390, 0.08, 'triangle');
      showToast('À pied · approchez-vous du repère pour l’inspecter.', 1900);
    }
    updateMissionHud();
    saveProgress();
};

