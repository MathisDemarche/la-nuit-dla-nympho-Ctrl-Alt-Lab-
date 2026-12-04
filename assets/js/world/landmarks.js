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

const drawCamp = function drawCamp(ctx, x, y, scale = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = '#392d25a8'; ctx.beginPath(); ctx.ellipse(0, 23, 100, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d4bd96'; ctx.strokeStyle = '#473a30'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-65, 20); ctx.lineTo(-20, -40); ctx.lineTo(27, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b9895d'; ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(-8, 20); ctx.lineTo(-65, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c5357'; ctx.strokeStyle = '#e0b776'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(40, -7); ctx.lineTo(83, 4); ctx.lineTo(76, 25); ctx.lineTo(34, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#82c6b7'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(39, 0 + i * 6); ctx.lineTo(79, 10 + i * 5); ctx.stroke(); }
    ctx.fillStyle = '#f0ad57'; ctx.beginPath(); ctx.arc(0, -44, 4, 0, Math.PI * 2); ctx.fill();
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
    ctx.fillStyle = active ? '#ff6b52' : '#80c4b5'; ctx.beginPath(); ctx.arc(0, -32, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e9d2a3'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, -32, 14 + pulse * 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.restore();
};

const drawSampleStation = function drawSampleStation(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#3a3028b0'; ctx.beginPath(); ctx.ellipse(0, 23, 38, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a4144'; ctx.strokeStyle = '#e4b46c'; ctx.lineWidth = 2;
    ctx.fillRect(-20, -15, 40, 35); ctx.strokeRect(-20, -15, 40, 35);
    ctx.fillStyle = '#80c4b5'; ctx.fillRect(-12, -8, 24, 3);
    ctx.fillStyle = '#f0ad57'; ctx.beginPath(); ctx.arc(0, -21, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e4b46c'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 14); ctx.stroke();
    ctx.restore();
};

const drawRelay = function drawRelay(ctx, x, y, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 260);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#312720a8'; ctx.beginPath(); ctx.ellipse(0, 25, 45, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#342e2a'; ctx.strokeStyle = '#e6bf7d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-20, 22); ctx.lineTo(0, -40); ctx.lineTo(22, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#80c4b5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -1); ctx.lineTo(13, -1); ctx.moveTo(-7, 12); ctx.lineTo(8, 12); ctx.stroke();
    ctx.fillStyle = `rgba(255,107,82,${0.6 + pulse * 0.4})`; ctx.beginPath(); ctx.arc(0, -43, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,107,82,${0.25 + pulse * 0.45})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -43, 13 + pulse * 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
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
    const pulse = .5 + .5 * Math.sin(now / 280 + station.id.charCodeAt(1));
    ctx.fillStyle = '#28221b88'; ctx.beginPath(); ctx.ellipse(0, 18, 35, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#344246'; ctx.strokeStyle = scanned ? '#80c4b5' : '#f0ad57'; ctx.lineWidth = 2;
    ctx.fillRect(-20, -8, 40, 22); ctx.strokeRect(-20, -8, 40, 22);
    ctx.fillStyle = '#213235'; ctx.fillRect(-15, -3, 30, 12);
    ctx.fillStyle = '#80c4b5'; ctx.fillRect(-11, 0, 6, 6); ctx.fillRect(-2, -1, 6, 8); ctx.fillRect(7, 1, 5, 5);
    ctx.strokeStyle = '#d9c9a7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -38); ctx.stroke();
    ctx.strokeStyle = '#d9c9a7'; ctx.beginPath(); ctx.moveTo(-12, -32); ctx.lineTo(12, -32); ctx.stroke();
    ctx.fillStyle = scanned ? '#80c4b5' : `rgba(255,107,82,${.35 + pulse * .65})`;
    ctx.beginPath(); ctx.arc(0, -40, 5 + pulse, 0, Math.PI * 2); ctx.fill();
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
    ctx.fillStyle = '#4d987e'; ctx.strokeStyle = '#b6dfad'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 8, 77, 25, -.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#83c9ad'; ctx.beginPath(); ctx.ellipse(-10, 4, 42, 10, -.1, 0, Math.PI * 2); ctx.fill();
    for (const [px, py, angle] of [[-87,-14,-.7],[83,-10,.7]]) {
      ctx.save(); ctx.translate(px,py); ctx.rotate(angle); ctx.fillStyle = '#643f2b'; ctx.fillRect(-4,0,8,35);
      ctx.fillStyle = '#3f7553'; ctx.beginPath(); ctx.ellipse(-14,-3,19,7,-.6,0,Math.PI*2); ctx.ellipse(14,-7,19,7,.6,0,Math.PI*2); ctx.ellipse(0,-18,20,7,0,0,Math.PI*2); ctx.fill(); ctx.restore();
    }
    // Awned trader stall makes the casino feature a place in the world, not a tablet tab.
    ctx.fillStyle = '#3a3028'; ctx.fillRect(26,-52,48,38); ctx.fillStyle = '#e6a558'; ctx.fillRect(20,-58,60,10);
    ctx.fillStyle = `rgba(255,209,127,${.35 + pulse*.35})`; ctx.beginPath(); ctx.arc(50,-64,12,0,Math.PI*2); ctx.fill();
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
    ctx.fillStyle = '#fff1d2'; ctx.font = '700 11px monospace'; ctx.textAlign = 'center'; ctx.fillText('MARCHÉ', 50,-69);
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
    ctx.fillStyle = '#241f1a80'; ctx.beginPath(); ctx.ellipse(0, 25, 57, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#806144'; ctx.lineWidth = 8; ctx.strokeRect(-42, -27, 84, 55);
    ctx.strokeStyle = '#d2ad78'; ctx.lineWidth = 3; ctx.strokeRect(-42, -27, 84, 55);
    ctx.fillStyle = '#74543c'; ctx.fillRect(-29, -16, 14, 14); ctx.fillRect(15, -16, 14, 14);
    ctx.fillStyle = '#2c2922'; ctx.fillRect(-10, -5, 20, 33);
    ctx.fillStyle = '#f0ad57'; ctx.font = '800 11px monospace'; ctx.textAlign = 'center'; ctx.fillText(temple.id, 0, 8);
    ctx.fillStyle = '#f2dfbd'; ctx.font = '700 9px monospace'; ctx.fillText(temple.id === 'T1' ? 'ARCHIVE CH2019' : 'ABRI · SOS', 0, 44);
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

