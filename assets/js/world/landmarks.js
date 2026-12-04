const drawDune = function drawDune(ctx, x, y, rx, ry, light, shade) {
    const grad = ctx.createLinearGradient(x, y - ry, x + rx, y + ry);
    grad.addColorStop(0, light);
    grad.addColorStop(1, shade);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4c98555';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.12, y - ry * 0.2, rx * 0.78, ry * 0.58, -0.15, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
};

const drawBoulder = function drawBoulder(ctx, x, y, size, variant) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((variant % 5 - 2) * 0.09);
    ctx.fillStyle = '#38271e77'; ctx.beginPath(); ctx.ellipse(2, size * 0.45, size * 1.15, size * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    const palette = ['#715643', '#836348', '#68503f', '#96704e'];
    ctx.fillStyle = palette[variant % palette.length]; ctx.strokeStyle = '#49382d'; ctx.lineWidth = Math.max(1, size * 0.09);
    ctx.beginPath(); ctx.moveTo(-size, size * 0.24); ctx.lineTo(-size * 0.68, -size * 0.42); ctx.lineTo(-size * 0.12, -size * 0.75); ctx.lineTo(size * 0.59, -size * 0.48); ctx.lineTo(size, size * 0.2); ctx.lineTo(size * 0.58, size * 0.58); ctx.lineTo(-size * 0.59, size * 0.57); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e0b37477'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-size * 0.58, -size * 0.29); ctx.lineTo(-size * 0.08, -size * 0.58); ctx.lineTo(size * 0.38, -size * 0.36); ctx.stroke();
    if (variant % 3 === 0) {
      ctx.fillStyle = '#b3875877'; ctx.beginPath(); ctx.ellipse(size * 1.15, size * 0.45, size * 0.36, size * 0.22, -0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
};

const drawDeadShrub = function drawDeadShrub(ctx, x, y, scale, variant) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((variant % 7 - 3) * 0.11); ctx.scale(scale, scale);
    ctx.fillStyle = '#38271e70'; ctx.beginPath(); ctx.ellipse(0, 5, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#59402e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(1, -8); ctx.lineTo(-8, -20); ctx.moveTo(1, -7); ctx.lineTo(9, -19); ctx.moveTo(1, -12); ctx.lineTo(-1, -28); ctx.moveTo(-5, -16); ctx.lineTo(-15, -20); ctx.moveTo(6, -15); ctx.lineTo(17, -20); ctx.stroke();
    ctx.strokeStyle = '#d1a16a88'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(-10, -27); ctx.moveTo(9, -19); ctx.lineTo(12, -26); ctx.moveTo(-1, -28); ctx.lineTo(-5, -34); ctx.moveTo(17, -20); ctx.lineTo(22, -23); ctx.stroke();
    ctx.fillStyle = '#af795088';
    [[-9,-22],[-2,-29],[10,-20],[17,-21]].forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 2.3, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
};

const drawSignalRig = function drawSignalRig(ctx, options = {}) {
    const {
      x = 0, y = 0, height = 44, time = 0, active = false,
      type = 'yagi', scale = 1, color = '#80c4b5',
    } = options;
    const pulse = .5 + .5 * Math.sin(time / 720);
    const top = -height;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);

    // A weighted, bolted foot gives every radio mast the same readable construction language.
    ctx.fillStyle = '#211f1b88'; ctx.beginPath(); ctx.ellipse(0, 3, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4d4940'; ctx.strokeStyle = '#d7bd8e'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(0, -6); ctx.lineTo(9, -1); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#243338'; ctx.fillRect(-3, top + 8, 6, height - 8);
    ctx.strokeStyle = '#d8c49b'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, top + 8); ctx.lineTo(0, -2); ctx.stroke();
    ctx.strokeStyle = '#b89a6c'; ctx.lineWidth = .8;
    for (const fraction of [.28, .53, .78]) {
      const markY = top + height * fraction;
      ctx.beginPath(); ctx.moveTo(-4, markY); ctx.lineTo(4, markY); ctx.stroke();
    }
    ctx.strokeStyle = '#c9b58e'; ctx.lineWidth = .9;
    ctx.beginPath(); ctx.moveTo(0, top + 14); ctx.lineTo(-14, -2); ctx.moveTo(0, top + 14); ctx.lineTo(14, -2); ctx.stroke();
    ctx.fillStyle = '#aa8355'; ctx.beginPath(); ctx.arc(-14, -2, 1.5, 0, Math.PI * 2); ctx.arc(14, -2, 1.5, 0, Math.PI * 2); ctx.fill();

    if (type === 'dish') {
      // Offset parabolic reflector with feed horn aimed across the horizon.
      const dishY = top + height * .42;
      ctx.strokeStyle = '#bda477'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, dishY + 9); ctx.lineTo(9, dishY); ctx.lineTo(17, dishY - 5); ctx.stroke();
      ctx.fillStyle = '#536267'; ctx.strokeStyle = '#edcf93'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(7, dishY - 14); ctx.quadraticCurveTo(26, dishY - 8, 25, dishY + 6); ctx.quadraticCurveTo(12, dishY + 2, 7, dishY - 14); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(12, dishY - 11); ctx.quadraticCurveTo(22, dishY - 5, 23, dishY + 3); ctx.stroke();
      ctx.fillStyle = '#d9c292'; ctx.beginPath(); ctx.arc(7, dishY - 14, 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9c292'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(25, dishY - 5); ctx.lineTo(30, dishY - 7); ctx.stroke();
    } else if (type === 'whip') {
      ctx.strokeStyle = '#59645d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -10); ctx.stroke();
      ctx.strokeStyle = '#e6c17c'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(0, -9); ctx.bezierCurveTo(4, -15, -3, -21, 2, top + 4); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(2, top + 4, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'weather') {
      ctx.strokeStyle = '#e0cfaa'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-16, top + 12); ctx.lineTo(16, top + 12); ctx.moveTo(-9, top + 12); ctx.lineTo(-9, top + 19); ctx.moveTo(9, top + 12); ctx.lineTo(9, top + 19); ctx.stroke();
      ctx.fillStyle = '#d8c49a'; ctx.beginPath(); ctx.arc(-16, top + 12, 2, 0, Math.PI * 2); ctx.arc(16, top + 12, 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, top + 10); ctx.lineTo(0, top - 1); ctx.stroke();
      ctx.fillStyle = '#d9a361'; ctx.beginPath(); ctx.arc(0, top - 2, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      // Yagi-Uda directors and reflector make it read as a real directional radio aerial.
      ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-15, top + 5); ctx.lineTo(15, top + 5); ctx.stroke();
      ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-11, top + 1); ctx.lineTo(11, top + 1); ctx.moveTo(-8, top + 9); ctx.lineTo(8, top + 9); ctx.stroke();
      ctx.fillStyle = '#e8d5ae'; ctx.beginPath(); ctx.arc(0, top + 5, 2, 0, Math.PI * 2); ctx.fill();
    }

    const led = active ? '#ff715b' : color;
    ctx.fillStyle = led; ctx.shadowColor = led; ctx.shadowBlur = 6 + pulse * 8;
    ctx.beginPath(); ctx.arc(0, top - (type === 'whip' ? -1 : 3), active ? 2.6 : 2.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = active ? `rgba(255,113,91,${.2 + pulse * .32})` : `rgba(128,196,181,${.17 + pulse * .3})`;
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, top - 3, 9 + pulse * 2, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, top - 3, 15 + pulse * 3, Math.PI * 1.23, Math.PI * 1.77); ctx.stroke();
    ctx.restore();
};

const drawCamp = function drawCamp(ctx, x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = '#271f1a86'; ctx.beginPath(); ctx.ellipse(0, 34, 119, 26, 0, 0, Math.PI * 2); ctx.fill();
    // Raised camp pad: visible front and right faces make the tiny base feel built into the sand.
    ctx.fillStyle = '#70503a'; ctx.beginPath(); ctx.moveTo(-104, 7); ctx.lineTo(0, -43); ctx.lineTo(109, 8); ctx.lineTo(4, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#49382f'; ctx.beginPath(); ctx.moveTo(-104, 7); ctx.lineTo(4, 60); ctx.lineTo(4, 70); ctx.lineTo(-104, 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#332d28'; ctx.beginPath(); ctx.moveTo(4, 60); ctx.lineTo(109, 8); ctx.lineTo(109, 18); ctx.lineTo(4, 70); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c99a61'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-104, 7); ctx.lineTo(0, -43); ctx.lineTo(109, 8); ctx.stroke();
    ctx.strokeStyle = '#e3b978'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(-92, 9); ctx.lineTo(3, 54); ctx.lineTo(97, 8); ctx.stroke(); ctx.setLineDash([]);
    // Field HQ: tall front-facing walls, projecting roof and a lit door under a fabric canopy.
    ctx.fillStyle = '#493a31'; ctx.beginPath(); ctx.moveTo(-58, -7); ctx.lineTo(-10, -33); ctx.lineTo(40, -8); ctx.lineTo(-8, 19); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0cfaa'; ctx.strokeStyle = '#58483a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-55, -7); ctx.lineTo(-9, 17); ctx.lineTo(-9, 66); ctx.lineTo(-55, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b8885e'; ctx.beginPath(); ctx.moveTo(-9, 17); ctx.lineTo(36, -7); ctx.lineTo(36, 41); ctx.lineTo(-9, 66); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Roof planes and the dark edge beneath the eaves show the cabin's depth from the approach.
    ctx.fillStyle = '#dac092'; ctx.beginPath(); ctx.moveTo(-61, -12); ctx.lineTo(-10, -41); ctx.lineTo(44, -13); ctx.lineTo(-8, 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a77750'; ctx.beginPath(); ctx.moveTo(-61, -12); ctx.lineTo(-8, 18); ctx.lineTo(-8, 24); ctx.lineTo(-61, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#78533d'; ctx.beginPath(); ctx.moveTo(-8, 18); ctx.lineTo(44, -13); ctx.lineTo(44, -6); ctx.lineTo(-8, 25); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f0d9aa'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-61, -12); ctx.lineTo(-10, -41); ctx.lineTo(44, -13); ctx.stroke();
    // Front window, shutters and a recessed door with illuminated jambs.
    ctx.fillStyle = '#263d3f'; ctx.beginPath(); ctx.moveTo(-47, 2); ctx.lineTo(-25, 13); ctx.lineTo(-25, 31); ctx.lineTo(-47, 20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9bc85'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-49, 1); ctx.lineTo(-23, 14); ctx.lineTo(-23, 33); ctx.lineTo(-49, 20); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#78c4b5'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-37, 7); ctx.lineTo(-37, 26); ctx.moveTo(-49, 11); ctx.lineTo(-24, 24); ctx.stroke();
    ctx.fillStyle = '#76523c'; ctx.fillRect(-53, 5, 3, 17); ctx.fillRect(-20, 21, 3, 17);
    ctx.fillStyle = '#253533'; ctx.beginPath(); ctx.moveTo(0, 25); ctx.lineTo(20, 14); ctx.lineTo(20, 50); ctx.lineTo(0, 61); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e5c27c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 25); ctx.lineTo(20, 14); ctx.lineTo(20, 50); ctx.lineTo(0, 61); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#f7be69'; ctx.shadowColor = '#ffc66f'; ctx.shadowBlur = 13; ctx.beginPath(); ctx.arc(16, 36, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    // Two broad steps land the façade on the raised pad.
    ctx.fillStyle = '#9b7955'; ctx.beginPath(); ctx.moveTo(-2, 59); ctx.lineTo(20, 47); ctx.lineTo(32, 54); ctx.lineTo(10, 67); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#66503e'; ctx.beginPath(); ctx.moveTo(10,67); ctx.lineTo(32,54); ctx.lineTo(32,60); ctx.lineTo(10,73); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e4c28a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2,59); ctx.lineTo(20,47); ctx.stroke();
    ctx.fillStyle = '#f1d29a'; ctx.font = '700 8px monospace'; ctx.textAlign = 'center'; ctx.fillText('QG', -35, 38);
    // Twin framed solar panels, tilted toward the sun.
    ctx.fillStyle = '#2c5357'; ctx.strokeStyle = '#d1b478'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(52, -11); ctx.lineTo(99, 2); ctx.lineTo(91, 27); ctx.lineTo(45, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#83cdbf'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(52, -7 + i * 6); ctx.lineTo(95, 5 + i * 6); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(68, -6); ctx.lineTo(63, 19); ctx.moveTo(83, -2); ctx.lineTo(78, 23); ctx.stroke();
    ctx.strokeStyle = '#594633'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(53, 15); ctx.lineTo(50, 28); ctx.moveTo(88, 26); ctx.lineTo(90, 36); ctx.stroke();
    // Crates, water canister and a paired directional antenna/dish make the QG unmistakable.
    ctx.fillStyle = '#81573a'; ctx.strokeStyle = '#d7a665'; ctx.lineWidth = 1.5; ctx.fillRect(48, 28, 20, 13); ctx.strokeRect(48, 28, 20, 13);
    ctx.strokeStyle = '#3e332a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(50, 29); ctx.lineTo(66, 40); ctx.moveTo(66, 29); ctx.lineTo(50, 40); ctx.stroke();
    ctx.fillStyle = '#477f7a'; ctx.fillRect(75, 21, 12, 20); ctx.strokeStyle = '#d4c098'; ctx.strokeRect(75, 21, 12, 20); ctx.fillStyle = '#a4e0c8'; ctx.fillRect(78, 17, 6, 4);
    drawSignalRig(ctx, { x: 8, y: -19, height: 55, time: performance.now(), type: 'yagi', scale: 1.05, color: '#80c4b5' });
    drawSignalRig(ctx, { x: -40, y: -12, height: 30, time: performance.now(), type: 'dish', scale: .68, color: '#f0ad57' });
    ctx.fillStyle = '#f1d29a'; ctx.font = '700 8px monospace'; ctx.textAlign = 'center'; ctx.fillText('QG', -8, 83);
    ctx.restore();
};

const drawBeacon = function drawBeacon(ctx, x, y, time, active) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 420);
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = active ? `rgba(255,107,82,${0.18 + pulse * 0.24})` : `rgba(240,173,87,${0.13 + pulse * 0.18})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 25 + pulse * 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#213437'; ctx.strokeStyle = '#f2c37b'; ctx.lineWidth = 3;
    ctx.fillRect(-8, -27, 16, 53); ctx.strokeRect(-8, -27, 16, 53);
    ctx.fillStyle = '#182729'; ctx.fillRect(-5, -12, 10, 14);
    ctx.fillStyle = active ? '#ff6b52' : '#80c4b5'; ctx.fillRect(-3, -10, 6, 8);
    drawSignalRig(ctx, { x: 0, y: -25, height: 28, time, active, type: 'yagi', scale: .75, color: '#80c4b5' });
    ctx.restore();
};

const drawSampleStation = function drawSampleStation(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#3a3028b0'; ctx.beginPath(); ctx.ellipse(0, 23, 38, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a4144'; ctx.strokeStyle = '#e4b46c'; ctx.lineWidth = 2;
    ctx.fillRect(-20, -15, 40, 35); ctx.strokeRect(-20, -15, 40, 35);
    ctx.fillStyle = '#80c4b5'; ctx.fillRect(-12, -8, 24, 3);
    drawSignalRig(ctx, { x: 0, y: -13, height: 24, time: performance.now(), active: false, type: 'whip', scale: .65, color: '#80c4b5' });
    ctx.restore();
};

const drawRelay = function drawRelay(ctx, x, y, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 950);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#312720a8'; ctx.beginPath(); ctx.ellipse(0, 28, 54, 14, 0, 0, Math.PI * 2); ctx.fill();
    // Wide concrete footing, service cabinet and a braced long-range dish tower.
    ctx.fillStyle = '#74634f'; ctx.beginPath(); ctx.moveTo(-49,15); ctx.lineTo(0,-8); ctx.lineTo(50,15); ctx.lineTo(0,39); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4d4338'; ctx.beginPath(); ctx.moveTo(-49,15); ctx.lineTo(0,39); ctx.lineTo(0,47); ctx.lineTo(-49,23); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#39342e'; ctx.beginPath(); ctx.moveTo(0,39); ctx.lineTo(50,15); ctx.lineTo(50,23); ctx.lineTo(0,47); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#273638'; ctx.strokeStyle = '#d5b87f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-25,7); ctx.lineTo(0,-5); ctx.lineTo(26,8); ctx.lineTo(0,21); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b292b'; ctx.fillRect(-18,5,16,19); ctx.fillRect(4,4,14,18);
    ctx.strokeStyle = '#84c8b3'; ctx.lineWidth = 1; ctx.strokeRect(-18,5,16,19); ctx.strokeRect(4,4,14,18);
    ctx.fillStyle = '#80c4b5'; ctx.fillRect(-14,9,8,2); ctx.fillStyle = '#f0ad57'; ctx.fillRect(8,8,6,2);
    ctx.strokeStyle = '#cbb68c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-31,11); ctx.lineTo(-6,25); ctx.moveTo(31,11); ctx.lineTo(6,25); ctx.stroke();
    drawSignalRig(ctx, { x: 0, y: 7, height: 87, time, active: pulse > .96, type: 'dish', scale: 1.28, color: '#80c4b5' });
    drawSignalRig(ctx, { x: -33, y: 4, height: 50, time: time + 160, active: false, type: 'yagi', scale: .78, color: '#f0ad57' });
    ctx.strokeStyle = `rgba(255,107,82,${0.28 + pulse * 0.58})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -94, 10 + pulse * 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.restore();
};

const drawWaterCache = function drawWaterCache(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#312720a8'; ctx.beginPath(); ctx.ellipse(0, 23, 45, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#45362b'; ctx.strokeStyle = '#efc37f'; ctx.lineWidth = 2;
    ctx.fillRect(-28, -8, 56, 31); ctx.strokeRect(-28, -8, 56, 31);
    ctx.fillStyle = '#273e41'; ctx.fillRect(-20, -22, 16, 20); ctx.strokeRect(-20, -22, 16, 20);
    ctx.fillRect(4, -22, 16, 20); ctx.strokeRect(4, -22, 16, 20);
    ctx.fillStyle = '#80c4b5'; ctx.beginPath(); ctx.arc(-12, -26, 4, 0, Math.PI * 2); ctx.arc(12, -26, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0ad57'; ctx.font = '700 9px monospace'; ctx.textAlign = 'center'; ctx.fillText('H₂O', 0, 11);
    ctx.restore();
};

const drawSupplyDrop = function drawSupplyDrop(ctx, x, y, drop) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#28221b91'; ctx.beginPath(); ctx.ellipse(0, 18, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#58432f'; ctx.strokeStyle = '#f0ad57'; ctx.lineWidth = 2;
    ctx.fillRect(-21, -11, 42, 28); ctx.strokeRect(-21, -11, 42, 28);
    ctx.fillStyle = '#c28a4f'; ctx.fillRect(-17, -16, 34, 8);
    ctx.strokeStyle = '#33271d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(14, 11); ctx.moveTo(14, -4); ctx.lineTo(-14, 11); ctx.stroke();
    ctx.fillStyle = '#fff0d1'; ctx.font = '800 10px monospace'; ctx.textAlign = 'center'; ctx.fillText(drop.id, 0, 4);
    ctx.restore();
};

const drawIotStation = function drawIotStation(ctx, x, y, station, scanned, now) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#28221b88'; ctx.beginPath(); ctx.ellipse(0, 18, 35, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#344246'; ctx.strokeStyle = scanned ? '#80c4b5' : '#f0ad57'; ctx.lineWidth = 2;
    ctx.fillRect(-20, -8, 40, 22); ctx.strokeRect(-20, -8, 40, 22);
    ctx.fillStyle = '#213235'; ctx.fillRect(-15, -3, 30, 12);
    ctx.fillStyle = '#80c4b5'; ctx.fillRect(-11, 0, 6, 6); ctx.fillRect(-2, -1, 6, 8); ctx.fillRect(7, 1, 5, 5);
    drawSignalRig(ctx, { x: 0, y: -8, height: 42, time: now, active: !scanned, type: 'weather', scale: .85, color: scanned ? '#80c4b5' : '#f0ad57' });
    ctx.fillStyle = '#fff0d1'; ctx.font = '700 9px monospace'; ctx.textAlign = 'center'; ctx.fillText(`${station.id} · ${scanned ? 'SYNC' : 'IOT'}`, 0, 32);
    ctx.restore();
};

const drawSandGrain = function drawSandGrain(ctx, x, y, index) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((index % 9) * .17);
    ctx.fillStyle = index % 4 === 0 ? '#f5d7a24a' : '#694c3345';
    ctx.beginPath(); ctx.ellipse(0, 0, 2 + index % 3, .7 + index % 2 * .35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

const drawOasis = function drawOasis(ctx, x, y, index, now) {
    ctx.save(); ctx.translate(x, y);
    const pulse = .5 + .5 * Math.sin(now / 520 + index);
    ctx.fillStyle = '#28302b88'; ctx.beginPath(); ctx.ellipse(0, 27, 105, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f7f6b'; ctx.strokeStyle = '#b6dfad'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 8, 77, 25, -.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#79c9b3'; ctx.beginPath(); ctx.ellipse(-10, 4, 42, 10, -.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(218,255,219,${.35 + pulse * .32})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(-10, 1, 27, 5, -.1, .2, 2.65); ctx.stroke();
    // Reeds, stepping stones and water plants give the pool a small animated shoreline.
    for (const [rx, ry] of [[-68,7],[-52,21],[48,18],[68,4]]) {
      ctx.fillStyle = '#d0b77d'; ctx.beginPath(); ctx.ellipse(rx, ry + 2, 7, 3, -.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9dbf83'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry - 8); ctx.moveTo(rx, ry); ctx.lineTo(rx + 4, ry - 6); ctx.stroke();
    }
    for (const [px, py, angle] of [[-87,-14,-.7],[83,-10,.7]]) {
      ctx.save(); ctx.translate(px,py); ctx.rotate(angle); ctx.fillStyle = '#643f2b'; ctx.fillRect(-4,0,8,35);
      ctx.fillStyle = '#3f7553'; ctx.beginPath(); ctx.ellipse(-14,-3,19,7,-.6,0,Math.PI*2); ctx.ellipse(14,-7,19,7,.6,0,Math.PI*2); ctx.ellipse(0,-18,20,7,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    }
    // A real little trading post: wood counter with a deep side, canvas shade, stock and warm lamps.
    ctx.fillStyle = '#30251f88'; ctx.beginPath(); ctx.ellipse(52, -7, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#674735'; ctx.beginPath(); ctx.moveTo(25,-48); ctx.lineTo(71,-48); ctx.lineTo(71,-5); ctx.lineTo(25,-1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#49382f'; ctx.beginPath(); ctx.moveTo(71,-48); ctx.lineTo(83,-54); ctx.lineTo(83,-13); ctx.lineTo(71,-5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#916544'; ctx.fillRect(29,-43,39,26); ctx.strokeStyle = '#d0a469'; ctx.lineWidth = 1.5; ctx.strokeRect(29,-43,39,26);
    // Deep serving window and a tiny backlit shelf make the stall read as a place to enter.
    ctx.fillStyle = '#382e29'; ctx.fillRect(32,-40,19,15); ctx.strokeStyle = '#e4bc7d'; ctx.lineWidth = 1.5; ctx.strokeRect(32,-40,19,15);
    ctx.fillStyle = '#dcb26e'; ctx.fillRect(32,-28,19,3); ctx.fillStyle = '#305b58'; ctx.fillRect(35,-37,4,8); ctx.fillStyle = '#d07852'; ctx.beginPath(); ctx.arc(44,-33,3,0,Math.PI*2); ctx.fill(); ctx.fillStyle = '#ddc58c'; ctx.fillRect(48,-38,2,10);
    ctx.fillStyle = '#392d27'; ctx.fillRect(54,-40,12,22); ctx.strokeStyle = '#c99b65'; ctx.strokeRect(54,-40,12,22);
    ctx.fillStyle = '#f6c37a'; ctx.shadowColor = '#f6c37a'; ctx.shadowBlur = 7; ctx.beginPath(); ctx.arc(63,-30,1.8,0,Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#c79a65'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(73,-46); ctx.lineTo(73,-10); ctx.moveTo(77,-48); ctx.lineTo(77,-12); ctx.stroke();
    ctx.strokeStyle = '#d1a96e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(34,-17); ctx.lineTo(34,0); ctx.moveTo(64,-17); ctx.lineTo(64,-1); ctx.stroke();
    ctx.fillStyle = '#c28e57'; ctx.beginPath(); ctx.moveTo(18,-57); ctx.lineTo(63,-77); ctx.lineTo(88,-62); ctx.lineTo(42,-42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e6a558'; ctx.beginPath(); ctx.moveTo(18,-57); ctx.lineTo(42,-42); ctx.lineTo(88,-62); ctx.lineTo(63,-77); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f4c27b'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(31,-51); ctx.lineTo(55,-66); ctx.moveTo(45,-45); ctx.lineTo(69,-60); ctx.stroke();
    ctx.fillStyle = '#a95643'; ctx.beginPath(); ctx.moveTo(18,-57); ctx.lineTo(42,-42); ctx.lineTo(42,-33); ctx.lineTo(18,-48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0c482'; ctx.beginPath(); ctx.moveTo(42,-42); ctx.lineTo(88,-62); ctx.lineTo(88,-52); ctx.lineTo(42,-33); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f4d197'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(25,-53); ctx.lineTo(25,-43); ctx.moveTo(34,-47); ctx.lineTo(34,-38); ctx.moveTo(53,-46); ctx.lineTo(53,-38); ctx.moveTo(67,-52); ctx.lineTo(67,-44); ctx.moveTo(80,-58); ctx.lineTo(80,-49); ctx.stroke();
    ctx.fillStyle = '#342a24'; ctx.fillRect(22,-55,4,36); ctx.fillRect(81,-62,4,39);
    ctx.fillStyle = '#d7a15e'; ctx.fillRect(29,-50,42,7); ctx.strokeStyle = '#f1c47d'; ctx.lineWidth = 1; ctx.strokeRect(29,-50,42,7);
    ctx.fillStyle = '#80c4b5'; ctx.fillRect(34,-49,7,5); ctx.fillStyle = '#d97850'; ctx.fillRect(45,-49,8,5); ctx.fillStyle = '#e2c481'; ctx.fillRect(58,-49,9,5);
    ctx.fillStyle = '#f0ad57'; ctx.shadowColor = '#ffc16d'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(75,-69,3.3,0,Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
    drawSignalRig(ctx, { x: 85, y: -56, height: 24, time: now, type: 'whip', scale: .48, color: '#80c4b5' });
    ctx.fillStyle = '#fff0d1'; ctx.font = '700 8px monospace'; ctx.textAlign = 'center'; ctx.fillText('MARCHÉ', 53, -81);
    // Give each merchant a recognizable silhouette and a small job prop.
    const isYara = index === 0;
    const talking = activeOasis === index && !$('market-modal').hidden && document.body.classList.contains('dialogue-speaking');
    const talkMotion = talking ? Math.sin(now / 75) : 0;
    ctx.save(); ctx.translate(-34, 8 + Math.sin(now / 430 + index) * 1.8 + (talking ? Math.sin(now / 110) * 1.2 : 0));
    ctx.fillStyle = '#33271d88'; ctx.beginPath(); ctx.ellipse(0, 16, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#273235'; ctx.beginPath(); ctx.ellipse(-4, 9, 5, 11, 0, 0, Math.PI * 2); ctx.ellipse(4, 9, 5, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isYara ? '#c87f52' : '#36766f'; ctx.strokeStyle = '#273235'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(-10, -2, 20, 17, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dfc99e'; ctx.beginPath(); ctx.arc(0, -8, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#70483a'; ctx.beginPath(); ctx.ellipse(1, -6, talking ? 1.4 : 1, talking ? 1.1 + Math.abs(talkMotion) * .6 : .55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isYara ? '#dba74f' : '#34524e';
    ctx.beginPath();
    if (isYara) { ctx.moveTo(-7, -9); ctx.lineTo(-5, -16); ctx.lineTo(6, -16); ctx.lineTo(8, -9); ctx.closePath(); }
    else { ctx.moveTo(-8, -9); ctx.lineTo(-6, -17); ctx.lineTo(0, -20); ctx.lineTo(7, -16); ctx.lineTo(8, -9); ctx.closePath(); }
    ctx.fill();
    if (isYara) {
      ctx.strokeStyle = '#e8b56e'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(13, 5); ctx.lineTo(16, 1); ctx.moveTo(13, 5); ctx.lineTo(13, 10); ctx.stroke();
      ctx.fillStyle = '#f0ad57'; ctx.beginPath(); ctx.arc(16, 1, 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#80c4b5'; ctx.strokeStyle = '#e6d3ad'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(8, 1, 8, 12, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4d987e'; ctx.fillRect(10, -1, 4, 3);
    }
    if (talking) {
      ctx.save(); ctx.translate(8, 0); ctx.rotate(talkMotion * .2);
      ctx.strokeStyle = '#dfc99e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -5 - Math.abs(talkMotion) * 3); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#142021'; ctx.strokeStyle = '#fff1d2'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(-21, -37, 24, 15, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffc16d';
      for (let dot = 0; dot < 3; dot++) {
        const lift = Math.sin(now / 100 + dot * 1.5) * 1.5;
        ctx.beginPath(); ctx.arc(-15 + dot * 6, -29 - lift, 1.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#fff1d2'; ctx.font = '700 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText(isYara ? 'YARA · MÉCANO' : 'IDRIS · PUITS', 0, 29);
    ctx.restore();
    const contractProgress = marketQuestProgress[index];
    if (contractProgress < 3) {
      const markerY = -34 - pulse * 2;
      ctx.fillStyle = activeMarketQuest === index ? '#80c4b5' : '#f0ad57';
      ctx.beginPath(); ctx.arc(-34, markerY, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#142021'; ctx.font = '800 11px monospace'; ctx.textAlign = 'center';
      ctx.fillText(activeMarketQuest === index ? '!' : '?', -34, markerY + 4);
    } else {
      ctx.fillStyle = '#80c4b5'; ctx.font = '800 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText('✓', -34, -35);
    }
    ctx.restore();
};

const drawFieldTech = function drawFieldTech(ctx, x, y, now) {
    ctx.save(); ctx.translate(x, y);
    const pulse = .5 + .5 * Math.sin(now / 310);
    ctx.fillStyle = '#25221e99'; ctx.beginPath(); ctx.ellipse(0, 25, 45, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#394544'; ctx.fillRect(-32, -4, 64, 30);
    ctx.fillStyle = '#d7a260'; ctx.fillRect(-40, -10, 80, 8);
    ctx.strokeStyle = '#dfd4b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, -8); ctx.lineTo(20, -52); ctx.stroke();
    ctx.strokeStyle = '#80c4b5'; ctx.beginPath(); ctx.moveTo(8, -43); ctx.lineTo(32, -43); ctx.moveTo(20, -53); ctx.lineTo(20, -33); ctx.stroke();
    ctx.fillStyle = `rgba(255,191,98,${.35 + pulse * .55})`; ctx.beginPath(); ctx.arc(20, -55, 5 + pulse * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#283235'; ctx.beginPath(); ctx.ellipse(-12, 8, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bf7850'; ctx.beginPath(); ctx.ellipse(-12, 12, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e6d3ad'; ctx.beginPath(); ctx.arc(-12, -8, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#344642'; ctx.fillRect(-18, -12, 12, 3);
    ctx.fillStyle = '#fff0d1'; ctx.font = '700 10px monospace'; ctx.textAlign = 'center'; ctx.fillText('SANA · STATION MÉTÉO', 0, 45);
    ctx.restore();
};

const drawTemple = function drawTemple(ctx, x, y, temple) {
    ctx.save(); ctx.translate(x, y);
    const glow = .5 + .5 * Math.sin(performance.now() / 750 + temple.x * .01);
    ctx.fillStyle = '#241f1a80'; ctx.beginPath(); ctx.ellipse(0, 36, 67, 18, 0, 0, Math.PI * 2); ctx.fill();
    // Carved plinth and the two visible faces of a stepped stone shrine.
    ctx.fillStyle = '#72543d'; ctx.beginPath(); ctx.moveTo(-58, 18); ctx.lineTo(0, -10); ctx.lineTo(60, 18); ctx.lineTo(0, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#493a31'; ctx.beginPath(); ctx.moveTo(-58,18); ctx.lineTo(0,48); ctx.lineTo(0,56); ctx.lineTo(-58,26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#342e2a'; ctx.beginPath(); ctx.moveTo(0,48); ctx.lineTo(60,18); ctx.lineTo(60,26); ctx.lineTo(0,56); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c29a68'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-58,18); ctx.lineTo(0,-10); ctx.lineTo(60,18); ctx.stroke();
    ctx.fillStyle = '#a07a54'; ctx.beginPath(); ctx.moveTo(-43, -49); ctx.lineTo(0,-73); ctx.lineTo(44,-49); ctx.lineTo(0,-25); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#634b3b'; ctx.beginPath(); ctx.moveTo(-43,-49); ctx.lineTo(0,-25); ctx.lineTo(0,34); ctx.lineTo(-43,11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#44372f'; ctx.beginPath(); ctx.moveTo(0,-25); ctx.lineTo(44,-49); ctx.lineTo(44,11); ctx.lineTo(0,34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d1ad79'; ctx.beginPath(); ctx.moveTo(-47,-50); ctx.lineTo(0,-78); ctx.lineTo(49,-50); ctx.lineTo(0,-23); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#efd29a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-47,-50); ctx.lineTo(0,-78); ctx.lineTo(49,-50); ctx.lineTo(0,-23); ctx.closePath(); ctx.stroke();
    // Tall carved pilasters catch the warm light on the two faces of the entrance.
    ctx.fillStyle = '#d3b17e'; ctx.beginPath(); ctx.moveTo(-37,-44); ctx.lineTo(-30,-40); ctx.lineTo(-30,18); ctx.lineTo(-37,14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#886647'; ctx.beginPath(); ctx.moveTo(-30,-40); ctx.lineTo(-26,-43); ctx.lineTo(-26,15); ctx.lineTo(-30,18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9b786'; ctx.beginPath(); ctx.moveTo(26,-39); ctx.lineTo(33,-43); ctx.lineTo(33,14); ctx.lineTo(26,18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#886647'; ctx.beginPath(); ctx.moveTo(33,-43); ctx.lineTo(37,-45); ctx.lineTo(37,12); ctx.lineTo(33,14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#efd4a1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-37,-44); ctx.lineTo(-30,-40); ctx.moveTo(26,-39); ctx.lineTo(33,-43); ctx.stroke();
    // Door, relief marks, corner stones and a glow that suggests a discoverable interior.
    ctx.fillStyle = '#201f1b'; ctx.beginPath(); ctx.moveTo(-13,10); ctx.lineTo(0,2); ctx.lineTo(13,10); ctx.lineTo(13,34); ctx.lineTo(0,41); ctx.lineTo(-13,34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,181,96,${.38 + glow * .32})`; ctx.shadowColor = '#f4ac58'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(-5,12); ctx.lineTo(0,9); ctx.lineTo(5,12); ctx.lineTo(5,33); ctx.lineTo(0,36); ctx.lineTo(-5,33); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#d7b681'; ctx.beginPath(); ctx.moveTo(-34,-26); ctx.lineTo(-25,-40); ctx.lineTo(-17,-18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18,-18); ctx.lineTo(27,-41); ctx.lineTo(36,-27); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e9c98f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-31,-26); ctx.lineTo(-22,-22); ctx.moveTo(-31,-19); ctx.lineTo(-22,-15); ctx.moveTo(23,-22); ctx.lineTo(32,-26); ctx.moveTo(23,-15); ctx.lineTo(32,-19); ctx.stroke();
    ctx.fillStyle = '#f0ad57'; ctx.font = '800 9px monospace'; ctx.textAlign = 'center'; ctx.fillText(temple.id, 0, 25);
    // Three broad stair treads project toward the viewer so the entrance faces the approach.
    ctx.fillStyle = '#a6855d'; ctx.beginPath(); ctx.moveTo(-19,39); ctx.lineTo(0,49); ctx.lineTo(19,39); ctx.lineTo(19,45); ctx.lineTo(0,56); ctx.lineTo(-19,46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9aa76'; ctx.beginPath(); ctx.moveTo(-25,47); ctx.lineTo(0,60); ctx.lineTo(25,47); ctx.lineTo(25,53); ctx.lineTo(0,67); ctx.lineTo(-25,54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#795e45'; ctx.beginPath(); ctx.moveTo(-25,54); ctx.lineTo(0,67); ctx.lineTo(0,73); ctx.lineTo(-25,60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#544537'; ctx.beginPath(); ctx.moveTo(0,67); ctx.lineTo(25,53); ctx.lineTo(25,59); ctx.lineTo(0,73); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#efd29a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-25,47); ctx.lineTo(0,60); ctx.lineTo(25,47); ctx.moveTo(-19,39); ctx.lineTo(0,49); ctx.lineTo(19,39); ctx.stroke();
    ctx.fillStyle = '#fff0cf'; ctx.font = '700 9px monospace'; ctx.fillText(temple.id === 'T1' ? 'ARCHIVE CH2019' : 'ABRI · SOS', 0, 88);
    ctx.fillStyle = '#dbb36d'; ctx.beginPath(); ctx.arc(-48, 30, 2.4, 0, Math.PI * 2); ctx.arc(48, 28, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

const drawHelipad = function drawHelipad(ctx, x, y, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 450);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#352a2377'; ctx.beginPath(); ctx.ellipse(0, 29, 68, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#554a3b'; ctx.strokeStyle = '#e9c27d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 8, 63, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f1daa5'; ctx.lineWidth = 1; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.ellipse(0, 8, 52, 18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e8d9b8'; ctx.font = '800 26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('H', 0, 7);
    ctx.fillStyle = `rgba(255,107,82,${0.5 + pulse * 0.5})`; ctx.beginPath(); ctx.arc(48, -12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

const drawWorldMarker = function drawWorldMarker(ctx, target, label, active, time) {
    if (!target) return;
    const x = target.x - camera.x, y = target.y - camera.y;
    const pulse = 0.5 + 0.5 * Math.sin(time / 330);
    ctx.save();
    ctx.strokeStyle = active ? `rgba(255,191,98,${0.38 + pulse * 0.4})` : '#f3d9a64a';
    ctx.setLineDash([5, 6]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, 23 + pulse * 9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff0cf'; ctx.font = '700 10px monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 34 - pulse * 3);
    ctx.restore();
};

