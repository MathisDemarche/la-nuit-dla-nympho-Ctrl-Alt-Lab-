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

const WORLD_COLLIDERS = (() => {
    const sites = [BASE, BEACON, RELAY, SAMPLE, CACHE, RETURN_GATE, FIELD_TECH, ...TEMPLES, ...OASIS, ...SUPPLY_DROPS, ...IOT_STATIONS];
    const obstacles = [
      { point: BASE, radius: 72 }, { point: BEACON, radius: 22 }, { point: RELAY, radius: 38 },
      { point: SAMPLE, radius: 29 }, { point: CACHE, radius: 18 },
      { point: RETURN_GATE, radius: 34 }, { point: FIELD_TECH, radius: 24 },
      ...OASIS.map((point) => ({ point, radius: 35 })),
      ...TEMPLES.map((point) => ({ point, radius: 40 })),
      ...SUPPLY_DROPS.map((point, dropIndex) => ({ point, radius: 14, dropIndex })),
      ...IOT_STATIONS.map((point) => ({ point, radius: 17 })),
    ];

    // Keep these positions in sync with the deterministic rocks and dead shrubs drawn by renderer.js.
    for (let i = 0; i < 52; i++) {
      const x = (i * 733 + i * i * 19 + 97) % WORLD.width;
      const y = (i * 557 + i * i * 13 + 211) % WORLD.height;
      if (sites.some((point) => Math.hypot(x - point.x, y - point.y) < 145)) continue;
      obstacles.push({ point: { x, y }, radius: (7 + (i % 5) * 2.4) * .78 });
    }
    for (let i = 0; i < 84; i++) {
      const x = (i * 919 + i * i * 37 + 401) % WORLD.width;
      const y = (i * 631 + i * i * 17 + 103) % WORLD.height;
      if (sites.some((point) => Math.hypot(x - point.x, y - point.y) < 165)) continue;
      obstacles.push({ point: { x, y }, radius: 14 });
    }
    return obstacles;
})();

const positionIsBlocked = function positionIsBlocked(x, y, radius, currentX, currentY, checkRover) {
    if (x < 28 || x > WORLD.width - 28 || y < 28 || y > WORLD.height - 28) return true;
    for (const obstacle of WORLD_COLLIDERS) {
      if (obstacle.dropIndex !== undefined && supplyDropsCollected[obstacle.dropIndex]) continue;
      const clearance = radius + obstacle.radius;
      const nextDistance = Math.hypot(x - obstacle.point.x, y - obstacle.point.y);
      if (nextDistance >= clearance) continue;
      const currentDistance = Math.hypot(currentX - obstacle.point.x, currentY - obstacle.point.y);
      // Permit a saved/spawned position inside an obstacle to move outward and escape it.
      if (currentDistance < clearance && nextDistance > currentDistance + .01) continue;
      return true;
    }
    if (checkRover) {
      const clearance = radius + 22;
      const nextDistance = Math.hypot(x - rover.x, y - rover.y);
      if (nextDistance < clearance) {
        const currentDistance = Math.hypot(currentX - rover.x, currentY - rover.y);
        if (!(currentDistance < clearance && nextDistance > currentDistance + .01)) return true;
      }
    }
    return false;
};

const moveOnAxis = function moveOnAxis(entity, axis, distance, radius, checkRover) {
    if (Math.abs(distance) < .001) return true;
    const currentX = entity.x, currentY = entity.y;
    const requested = entity[axis] + distance;
    const next = clamp(requested, 28, (axis === 'x' ? WORLD.width : WORLD.height) - 28);
    const x = axis === 'x' ? next : currentX;
    const y = axis === 'y' ? next : currentY;
    if (positionIsBlocked(x, y, radius, currentX, currentY, checkRover)) return false;
    entity[axis] = next;
    return Math.abs(requested - next) < .001;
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

    let speed = Math.hypot(player.vx, player.vy);
    if (speed > 3) {
      const collisionRadius = onFoot ? 10 : 24;
      if (!moveOnAxis(player, 'x', player.vx * dt, collisionRadius, onFoot)) player.vx = 0;
      if (!moveOnAxis(player, 'y', player.vy * dt, collisionRadius, onFoot)) player.vy = 0;
      speed = Math.hypot(player.vx, player.vy);
    }
    if (speed > 3) {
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
        moveOnAxis(rover, 'x', dx, 24, false);
        moveOnAxis(rover, 'y', dy, 24, false);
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

