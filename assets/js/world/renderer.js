const drawRover = function drawRover(ctx, x, y, angle, occupied) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    const speed = occupied ? Math.hypot(player.vx, player.vy) : 0;
    const wobble = Math.sin(gameSeconds * 15) * Math.min(1, speed / 100) * 1.5;
    ctx.translate(0, wobble);
    ctx.fillStyle = '#251f1ab0'; ctx.beginPath(); ctx.ellipse(0, 15, 31, 15, 0, 0, Math.PI * 2); ctx.fill();
    // Headlamp beam
    const beam = ctx.createLinearGradient(22, 0, 120, 0);
    beam.addColorStop(0, `rgba(255,224,160,${getSolarLevel() < 0.14 ? 0.3 : 0.08})`);
    beam.addColorStop(1, 'rgba(255,224,160,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(22, -9); ctx.lineTo(118, -31); ctx.lineTo(118, 31); ctx.lineTo(22, 9); ctx.fill();
    ctx.fillStyle = '#182326'; ctx.strokeStyle = '#e7b66e'; ctx.lineWidth = 2;
    ctx.fillRect(-28, -17, 56, 35); ctx.strokeRect(-28, -17, 56, 35);
    ctx.fillStyle = '#304e52'; ctx.fillRect(-9, -15, 22, 31);
    ctx.fillStyle = '#20282a';
    [-20, 20].forEach((wheelX) => [-14, 14].forEach((wheelY) => {
      ctx.beginPath(); ctx.roundRect(wheelX - 6, wheelY - 5, 15, 10, 4); ctx.fill();
      ctx.strokeStyle = '#d6a865'; ctx.lineWidth = 1; ctx.stroke();
    }));
    if (occupied) {
      // Helmet and shoulders of the explorer riding in the open cockpit.
      ctx.fillStyle = '#d9c69e'; ctx.beginPath(); ctx.ellipse(-1, 0, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#edaa59'; ctx.beginPath(); ctx.arc(3, -1, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#33464a'; ctx.beginPath(); ctx.arc(2, -2, 12, Math.PI, Math.PI * 2); ctx.fill();
    }
    drawSignalRig(ctx, { x: 20, y: -11, height: 17, time: gameSeconds * 1000, active: false, type: 'whip', scale: .72, color: '#80c4b5' });
    ctx.fillStyle = '#f0ad57'; ctx.fillRect(23, -5, 5, 10);
    ctx.restore();
};

const drawExplorer = function drawExplorer(ctx, x, y, angle, speed, time) {
    const gait = Math.min(1, Math.max(0, speed / 35));
    const phase = walkCycle;
    const idleBreath = Math.sin(time / 780) * .28;
    const bodyBob = Math.abs(Math.sin(phase)) * gait * 1.35 + idleBreath * (1 - gait);
    const swing = Math.sin(phase) * 5.8 * gait;
    const liftLeft = Math.max(0, Math.cos(phase)) * 2.5 * gait;
    const liftRight = Math.max(0, Math.cos(phase + Math.PI)) * 2.5 * gait;
    const forwardX = Math.cos(angle), forwardY = Math.sin(angle);
    const sideX = -forwardY, sideY = forwardX;
    ctx.save(); ctx.translate(x, y);
    // The feet anchor to the sand. The body rises above them, like a low three-quarter camera view.
    ctx.fillStyle = '#33271d70'; ctx.beginPath(); ctx.ellipse(0, 2, 10.5, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33271d35'; ctx.beginPath(); ctx.ellipse(-forwardX * 3, 3, 5.6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const legs = [
      { side: -1, stride: swing, lift: liftLeft },
      { side: 1, stride: -swing, lift: liftRight },
    ].map((leg) => {
      const footX = sideX * leg.side * 3.1 + forwardX * leg.stride;
      const footY = sideY * leg.side * 3.1 + forwardY * leg.stride - leg.lift;
      return { ...leg, footX, footY, hipX: sideX * leg.side * 1.8, hipY: -12 + sideY * leg.side * 1.4 };
    }).sort((a, b) => a.footY - b.footY);

    // Far boot first, near boot last; raised kneecaps and the visible shin make the 3D stance clear.
    legs.forEach((leg, index) => {
      const nearSide = index === 1;
      const kneeX = leg.hipX * .38 + leg.footX * .62;
      const kneeY = -6.5 + leg.footY * .38;
      const outline = nearSide ? '#233438' : '#344548';
      const cloth = nearSide ? '#d8c092' : '#aaa185';
      ctx.strokeStyle = outline; ctx.lineWidth = nearSide ? 7 : 6;
      ctx.beginPath(); ctx.moveTo(leg.hipX, leg.hipY - bodyBob * .3); ctx.lineTo(kneeX, kneeY); ctx.lineTo(leg.footX, leg.footY); ctx.stroke();
      ctx.strokeStyle = cloth; ctx.lineWidth = nearSide ? 4.2 : 3.4;
      ctx.beginPath(); ctx.moveTo(leg.hipX, leg.hipY - bodyBob * .3); ctx.lineTo(kneeX, kneeY); ctx.lineTo(leg.footX, leg.footY); ctx.stroke();
      ctx.fillStyle = '#27393b'; ctx.beginPath(); ctx.ellipse(kneeX, kneeY, 3.7, 3.8, .12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = nearSide ? '#e8c27d' : '#c1ad81'; ctx.beginPath(); ctx.ellipse(kneeX + .2, kneeY - .35, 2.35, 2.5, .12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f3d9a2'; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(kneeX - .8, kneeY - 1); ctx.lineTo(kneeX + .8, kneeY - 1.4); ctx.stroke();

      // Boots sit on the ground plane and turn their toe with the character's heading.
      const toeX = leg.footX + forwardX * 2.5, toeY = leg.footY + forwardY * 2.5;
      ctx.fillStyle = '#1e3034'; ctx.beginPath(); ctx.ellipse(toeX, toeY, 4.5, 2.8, angle, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = nearSide ? '#59665e' : '#45534f'; ctx.beginPath(); ctx.ellipse(toeX - forwardX * .5, toeY - forwardY * .5, 3.2, 1.8, angle, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#efbd70'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(toeX - sideX * 2.7, toeY - sideY * 2.7); ctx.lineTo(toeX + sideX * 2.7, toeY + sideY * 2.7); ctx.stroke();
      ctx.fillStyle = '#ffe0a2'; ctx.beginPath(); ctx.arc(toeX + forwardX * 2.1, toeY + forwardY * 2.1, 1, 0, Math.PI * 2); ctx.fill();
    });

    ctx.translate(0, -bodyBob);
    const suitShade = ctx.createLinearGradient(-8, -27, 8, -8);
    suitShade.addColorStop(0, '#f4e3bf'); suitShade.addColorStop(.56, '#dcc194'); suitShade.addColorStop(1, '#a67a58');
    const backpackX = -forwardX * 4 + sideX * 2.5;
    const backpackY = -16 - forwardY * 2 + sideY * 2.5;
    const packShade = ctx.createLinearGradient(backpackX - 5, backpackY - 7, backpackX + 4, backpackY + 7);
    packShade.addColorStop(0, '#d7955b'); packShade.addColorStop(1, '#804a36');

    // Far arm and pack sit behind the torso, with a tube and buckled field pack.
    const armTravel = -swing * .55;
    const farShoulderX = -sideX * 5.2, farShoulderY = -18 - sideY * 2;
    ctx.strokeStyle = '#2c3d3e'; ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(farShoulderX, farShoulderY); ctx.lineTo(farShoulderX + forwardX * armTravel - sideX * 2, -12); ctx.lineTo(farShoulderX + forwardX * armTravel, -8); ctx.stroke();
    ctx.strokeStyle = '#b5a27e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(farShoulderX, farShoulderY); ctx.lineTo(farShoulderX + forwardX * armTravel - sideX * 2, -12); ctx.lineTo(farShoulderX + forwardX * armTravel, -8); ctx.stroke();
    ctx.fillStyle = '#263a3c'; ctx.beginPath(); ctx.roundRect(backpackX - 4.5, backpackY - 7, 9, 14, 3); ctx.fill();
    ctx.fillStyle = packShade; ctx.strokeStyle = '#263a3c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(backpackX - 3.8, backpackY - 6, 7.6, 12, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e6b56c'; ctx.beginPath(); ctx.roundRect(backpackX - 2.8, backpackY - 5.5, 5.6, 3, 1); ctx.fill();
    ctx.strokeStyle = '#79c2b2'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(backpackX + sideX * 3.5, backpackY - 4); ctx.quadraticCurveTo(backpackX + sideX * 8, backpackY + 2, backpackX + sideX * 4, backpackY + 6); ctx.stroke();

    // Upright, shaded torso: this is the change in viewpoint that exposes knees and feet below it.
    ctx.fillStyle = '#26383a'; ctx.beginPath(); ctx.ellipse(0, -17, 7.7, 10.2, -.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = suitShade; ctx.beginPath(); ctx.ellipse(-.2, -17.5, 6.6, 9.3, -.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c67c50'; ctx.beginPath(); ctx.ellipse(forwardX * 2, -16.5 + forwardY, 2.3, 6.2, angle * .12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f3d9a1'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(forwardX * 2, -21); ctx.lineTo(forwardX * 2, -12); ctx.stroke();
    ctx.fillStyle = '#30474a'; ctx.beginPath(); ctx.ellipse(sideX * 4, -23, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e3c28d'; ctx.beginPath(); ctx.ellipse(sideX * 4, -23.3, 2.5, 1.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0ad57'; ctx.fillRect(-2.8, -8.7, 5.6, 1.5);

    // Near arm hangs in front and swings opposite the leg, with a glove and elbow joint.
    const nearShoulderX = sideX * 5.2, nearShoulderY = -18 + sideY * 2;
    const elbowX = nearShoulderX + forwardX * armTravel * .48 + sideX * 2.2;
    const handX = nearShoulderX + forwardX * armTravel + sideX * 3.2;
    ctx.strokeStyle = '#26383a'; ctx.lineWidth = 5.8; ctx.beginPath(); ctx.moveTo(nearShoulderX, nearShoulderY); ctx.lineTo(elbowX, -12); ctx.lineTo(handX, -8); ctx.stroke();
    ctx.strokeStyle = '#e5c998'; ctx.lineWidth = 3.3; ctx.beginPath(); ctx.moveTo(nearShoulderX, nearShoulderY); ctx.lineTo(elbowX, -12); ctx.lineTo(handX, -8); ctx.stroke();
    ctx.fillStyle = '#e9c27f'; ctx.beginPath(); ctx.arc(elbowX, -12, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8c49c'; ctx.beginPath(); ctx.arc(handX, -8, 2.1, 0, Math.PI * 2); ctx.fill();

    // Helmet is upright with the visor turned toward travel; the highlighted rim adds a 3D profile.
    const headX = forwardX * 1.5, headY = -29 + forwardY * 1.5;
    const helmetShade = ctx.createRadialGradient(headX - 2, headY - 3, 1, headX, headY, 7.5);
    helmetShade.addColorStop(0, '#fff2d5'); helmetShade.addColorStop(.62, '#d8c9a9'); helmetShade.addColorStop(1, '#827764');
    ctx.fillStyle = '#253a3d'; ctx.beginPath(); ctx.ellipse(headX, headY, 7, 7.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = helmetShade; ctx.beginPath(); ctx.ellipse(headX - .3, headY - .5, 6.1, 6.9, 0, 0, Math.PI * 2); ctx.fill();
    const visorX = headX + forwardX * 4, visorY = headY + forwardY * 3;
    ctx.fillStyle = '#1d393d'; ctx.beginPath(); ctx.ellipse(visorX, visorY, 3.5, 4.2, angle, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4c9088'; ctx.beginPath(); ctx.ellipse(visorX - .45, visorY - .3, 2.35, 3.1, angle, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f0c77f'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(headX, headY - .5, 6.1, 6.9, 0, angle - .9, angle + .9); ctx.stroke();
    ctx.strokeStyle = '#f4ffff'; ctx.globalAlpha = .75; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(visorX - sideX, visorY - sideY * 1.6); ctx.lineTo(visorX + sideX, visorY - sideY * .5); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.restore();
};

const drawTrail = function drawTrail(ctx) {
    if (trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    trail.forEach((point, index) => {
      const age = index / Math.max(1, trail.length - 1);
      const alpha = 0.12 + age * 0.31;
      const x = point.x - camera.x, y = point.y - camera.y;
      const angle = Number.isFinite(point.angle) ? point.angle : 0;
      const sideX = -Math.sin(angle), sideY = Math.cos(angle);

      if (point.vehicle) {
        const previous = trail[index - 1];
        if (!previous?.vehicle) return;
        const px = previous.x - camera.x, py = previous.y - camera.y;
        const previousAngle = Number.isFinite(previous.angle) ? previous.angle : angle;
        const previousSideX = -Math.sin(previousAngle), previousSideY = Math.cos(previousAngle);
        ctx.strokeStyle = `rgba(70,49,33,${alpha})`;
        ctx.lineWidth = 3.2;
        [-12, 12].forEach((offset) => {
          ctx.beginPath();
          ctx.moveTo(px + previousSideX * offset, py + previousSideY * offset);
          ctx.lineTo(x + sideX * offset, y + sideY * offset);
          ctx.stroke();
        });
        if (index % 5 === 0) {
          ctx.strokeStyle = `rgba(83,57,36,${alpha * 0.8})`;
          ctx.lineWidth = 2;
          [-12, 12].forEach((offset) => {
            ctx.beginPath();
            ctx.moveTo(x + sideX * (offset - 4), y + sideY * (offset - 4));
            ctx.lineTo(x + sideX * (offset + 4), y + sideY * (offset + 4));
            ctx.stroke();
          });
        }
        return;
      }

      // Paired boot impressions keep the foot route distinct from QrX16's tracks.
      if (index % 2 !== 0) return;
      [-1, 1].forEach((foot) => {
        const stagger = -foot * 3;
        const fx = x + sideX * foot * 4.5 + Math.cos(angle) * stagger;
        const fy = y + sideY * foot * 4.5 + Math.sin(angle) * stagger;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(angle);
        ctx.fillStyle = `rgba(76,51,34,${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 2.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(3.2, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    });
    ctx.restore();
};

const drawIotNetwork = function drawIotNetwork(ctx, now) {
    const nodes = IOT_STATIONS.filter((_, index) => iotStationsScanned[index]);
    if (!nodes.length) return;
    const points = nodes.map((station) => ({ x: station.x - camera.x, y: station.y - camera.y }));
    ctx.save();
    if (points.length === 3) {
      ctx.beginPath();
      points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      ctx.closePath();
      ctx.fillStyle = `rgba(74,204,190,${0.035 + (Math.sin(now / 900) + 1) * 0.012})`;
      ctx.fill();
    }
    if (points.length > 1) {
      ctx.strokeStyle = 'rgba(95,235,214,0.64)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 9]);
      ctx.shadowColor = '#63f5d2';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
      if (points.length === 3) ctx.closePath();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
    }
    points.forEach((point) => {
      const pulse = 0.5 + 0.5 * Math.sin(now / 420 + point.x * 0.01);
      ctx.strokeStyle = `rgba(111,245,219,${0.17 + pulse * 0.15})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 36 + pulse * 14, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
};

const drawTopDownDuneContours = function drawTopDownDuneContours(ctx, width, height) {
    ctx.save();
    const drift = (camera.x * 0.08) % width;
    const contours = [
      { y: 0.2, fill: '#d9a36745', stroke: '#f2c58655' },
      { y: 0.39, fill: '#81563d35', stroke: '#f2c5863d' },
      { y: 0.6, fill: '#d9a3673b', stroke: '#f2c58648' },
      { y: 0.79, fill: '#81563d30', stroke: '#f2c58635' },
    ];
    contours.forEach(({ y, fill, stroke }, index) => {
      const base = height * y - ((camera.y * (0.035 + index * 0.008)) % 110);
      ctx.beginPath();
      ctx.moveTo(-width * 0.15 - drift, base);
      ctx.bezierCurveTo(width * 0.13 - drift, base - 70, width * 0.27 - drift, base + 64, width * 0.48 - drift, base + 8);
      ctx.bezierCurveTo(width * 0.7 - drift, base - 54, width * 0.86 - drift, base + 65, width * 1.15 - drift, base - 9);
      ctx.lineTo(width * 1.15 - drift, base + 95);
      ctx.bezierCurveTo(width * 0.85 - drift, base + 170, width * 0.54 - drift, base + 70, width * 0.29 - drift, base + 148);
      ctx.bezierCurveTo(width * 0.1 - drift, base + 203, -width * 0.06 - drift, base + 120, -width * 0.15 - drift, base + 170);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    ctx.restore();
};

const drawWorldRecovery = function drawWorldRecovery(now) {
    const { width, height } = resizeCanvas(worldCanvas, worldContext);
    const ctx = worldContext;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#b9824e';
    ctx.fillRect(0, 0, width, height);
    drawTopDownDuneContours(ctx, width, height);

    // Basic top-down actors keep the scene playable if a decorative canvas call fails.
    const drawRoverShape = (x, y, angle, occupied) => {
      ctx.save(); ctx.translate(x - camera.x, y - camera.y); ctx.rotate(angle);
      ctx.fillStyle = '#1b292b'; ctx.strokeStyle = '#efc37f'; ctx.lineWidth = 2;
      ctx.fillRect(-24, -16, 48, 32); ctx.strokeRect(-24, -16, 48, 32);
      ctx.fillStyle = '#20282a';
      ctx.fillRect(-28, -18, 12, 8); ctx.fillRect(16, -18, 12, 8);
      ctx.fillRect(-28, 10, 12, 8); ctx.fillRect(16, 10, 12, 8);
      ctx.fillStyle = '#80c4b5'; ctx.fillRect(-8, -12, 16, 24);
      if (occupied) {
        ctx.fillStyle = '#e9c58f'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    drawRoverShape(onFoot ? rover.x : player.x, onFoot ? rover.y : player.y, onFoot ? rover.angle : player.angle, !onFoot);
    if (onFoot) {
      const x = player.x - camera.x, y = player.y - camera.y;
      ctx.save(); ctx.translate(x, y); ctx.rotate(player.angle);
      ctx.strokeStyle = '#273b3d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(-8, 13); ctx.moveTo(4, 3); ctx.lineTo(8, 13); ctx.stroke();
      ctx.fillStyle = '#bd7544'; ctx.fillRect(-10, -5, 6, 12);
      ctx.fillStyle = '#ead1a0'; ctx.fillRect(-4, -7, 12, 14);
      ctx.fillStyle = '#d9c9a7'; ctx.beginPath(); ctx.arc(3, -13, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c5357'; ctx.fillRect(5, -16, 7, 6);
      ctx.restore();
    }
    ctx.fillStyle = '#fff0d1'; ctx.font = '700 11px monospace'; ctx.textAlign = 'center';
    ctx.fillText('EXPLORATEUR', player.x - camera.x, player.y - camera.y - 27);
    if (!worldRenderWarningShown) {
      worldRenderWarningShown = true;
      console.warn('Mission Namib: rendu décoratif simplifié activé après une erreur du canvas.');
    }
};

const renderWorldSafely = function renderWorldSafely(now, dt) {
    try { drawWorld(now, dt); }
    catch { drawWorldRecovery(now); }
};

const drawWorld = function drawWorld(now, dt) {
    const { width, height } = resizeCanvas(worldCanvas, worldContext);
    const ctx = worldContext;
    camera.x = lerp(camera.x, clamp(player.x - width * 0.5, 0, WORLD.width - width), 1 - Math.exp(-4 * dt));
    camera.y = lerp(camera.y, clamp(player.y - height * 0.52, 0, WORLD.height - height), 1 - Math.exp(-4 * dt));
    ctx.clearRect(0, 0, width, height);

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#9b866a'); sky.addColorStop(0.55, '#c58a56'); sky.addColorStop(1, '#a35f42');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
    drawTopDownDuneContours(ctx, width, height);

    // Deterministic dunes and rock formations create a continuous world without random jumps.
    for (let i = 0; i < 13; i++) {
      const wx = ((i * 521 + 290) % WORLD.width) - camera.x * 0.18;
      const wy = ((i * 337 + 130) % WORLD.height) - camera.y * 0.16;
      drawDune(ctx, wx, wy, 110 + (i % 4) * 30, 34 + (i % 3) * 15, i % 2 ? '#d39a61' : '#bd8050', '#8e543c');
    }
    for (let i = 0; i < 125; i++) {
      const wx = (i * 317 + (i * i * 11) % 977) % WORLD.width;
      const wy = (i * 487 + (i * i * 7) % 631) % WORLD.height;
      const x = wx - camera.x, y = wy - camera.y;
      if (x < -40 || x > width + 40 || y < -40 || y > height + 40) continue;
      const r = 2 + (i % 5) * 1.15;
      ctx.fillStyle = i % 3 ? '#6d4937a0' : '#e1ad6b99';
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, (i % 7) * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 52; i++) {
      const wx = (i * 733 + i * i * 19 + 97) % WORLD.width;
      const wy = (i * 557 + i * i * 13 + 211) % WORLD.height;
      const x = wx - camera.x, y = wy - camera.y;
      if (x < -55 || x > width + 55 || y < -55 || y > height + 55) continue;
      if ([BASE, BEACON, RELAY, SAMPLE, CACHE, RETURN_GATE, FIELD_TECH, ...TEMPLES, ...OASIS, ...SUPPLY_DROPS, ...IOT_STATIONS].some((point) => Math.hypot(wx - point.x, wy - point.y) < 145)) continue;
      drawBoulder(ctx, x, y, 7 + (i % 5) * 2.4, i);
    }
    for (let i = 0; i < 84; i++) {
      const wx = (i * 919 + i * i * 37 + 401) % WORLD.width;
      const wy = (i * 631 + i * i * 17 + 103) % WORLD.height;
      const x = wx - camera.x, y = wy - camera.y;
      if (x < -50 || x > width + 50 || y < -50 || y > height + 50) continue;
      if ([BASE, BEACON, RELAY, SAMPLE, CACHE, RETURN_GATE, FIELD_TECH, ...TEMPLES, ...OASIS, ...SUPPLY_DROPS, ...IOT_STATIONS].some((point) => Math.hypot(wx - point.x, wy - point.y) < 165)) continue;
      drawDeadShrub(ctx, x, y, 0.64 + (i % 4) * 0.12, i);
    }
    for (let i = 0; i < 950; i++) {
      const wx = (i * 197 + i * i * 31 + 73) % WORLD.width;
      const wy = (i * 311 + i * i * 17 + 401) % WORLD.height;
      const x = wx - camera.x, y = wy - camera.y;
      if (x < -5 || x > width + 5 || y < -5 || y > height + 5) continue;
      drawSandGrain(ctx, x, y, i);
    }

    // Keep the full campaign route visible as a soft guide through the dunes.
    ctx.save(); ctx.strokeStyle = '#f4d29647'; ctx.lineWidth = 3; ctx.setLineDash([3, 12]);
    ctx.beginPath();
    missionTargets.forEach((point, index) => index ? ctx.lineTo(point.x - camera.x, point.y - camera.y) : ctx.moveTo(point.x - camera.x, point.y - camera.y));
    ctx.stroke(); ctx.restore();
    drawIotNetwork(ctx, now);
    drawTrail(ctx);
    drawCamp(ctx, BASE.x - camera.x, BASE.y - camera.y, 1.05);
    drawBeacon(ctx, BEACON.x - camera.x, BEACON.y - camera.y, now, gameSeconds < demoUntil);
    drawRelay(ctx, RELAY.x - camera.x, RELAY.y - camera.y, now);
    drawSampleStation(ctx, SAMPLE.x - camera.x, SAMPLE.y - camera.y);
    drawWaterCache(ctx, CACHE.x - camera.x, CACHE.y - camera.y);
    drawHelipad(ctx, RETURN_GATE.x - camera.x, RETURN_GATE.y - camera.y, now);
    OASIS.forEach((oasis, index) => drawOasis(ctx, oasis.x - camera.x, oasis.y - camera.y, index, now));
    drawFieldTech(ctx, FIELD_TECH.x - camera.x, FIELD_TECH.y - camera.y, now);
    TEMPLES.forEach((temple) => drawTemple(ctx, temple.x - camera.x, temple.y - camera.y, temple));
    SUPPLY_DROPS.forEach((drop, index) => { if (!supplyDropsCollected[index]) drawSupplyDrop(ctx, drop.x - camera.x, drop.y - camera.y, drop); });
    IOT_STATIONS.forEach((station, index) => drawIotStation(ctx, station.x - camera.x, station.y - camera.y, station, iotStationsScanned[index], now));

    const target = currentTarget();
    if (target) {
      const markerLabel = activeMarketQuest >= 0
        ? `CONTRAT · ${MARKET_QUESTS[activeMarketQuest].merchant.toUpperCase()} · ${target.name.toUpperCase()}`
        : `${String(missionStep + 1).padStart(2, '0')} · ${target.name.toUpperCase()}`;
      drawWorldMarker(ctx, target, markerLabel, true, now);
      ctx.save(); ctx.strokeStyle = activeMarketQuest >= 0 ? '#80f0d477' : '#fff0c04d'; ctx.lineWidth = activeMarketQuest >= 0 ? 2 : 1; ctx.setLineDash([3, 7]);
      ctx.beginPath(); ctx.moveTo(player.x - camera.x, player.y - camera.y); ctx.lineTo(target.x - camera.x, target.y - camera.y); ctx.stroke(); ctx.restore();
    }
    if (onFoot) {
      drawRover(ctx, rover.x - camera.x, rover.y - camera.y, rover.angle, false);
      drawExplorer(ctx, player.x - camera.x, player.y - camera.y, player.angle, Math.hypot(player.vx, player.vy), now);
    } else {
      drawRover(ctx, player.x - camera.x, player.y - camera.y, player.angle, true);
    }
    const darkness = 0.47 * (1 - getSolarLevel());
    if (darkness > 0.025) {
      ctx.fillStyle = `rgba(12,21,30,${darkness})`;
      ctx.fillRect(0, 0, width, height);
      const glow = ctx.createRadialGradient(width * 0.52, height * 0.55, 10, width * 0.52, height * 0.55, 190);
      glow.addColorStop(0, 'rgba(255,207,129,0.12)'); glow.addColorStop(1, 'rgba(255,207,129,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
    }
};

