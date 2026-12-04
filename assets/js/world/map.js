const drawMiniMap = function drawMiniMap(canvas = mapCanvas, context = mapContext) {
    if (!canvas || !context || canvas.getBoundingClientRect().width === 0) return;
    try {
    const { width, height } = resizeCanvas(canvas, context);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
    const ctx = context;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#9b7049'; ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 11; i++) {
      const x = ((i * 71 + 33) % WORLD.width) / WORLD.width * width;
      const y = ((i * 113 + 42) % WORLD.height) / WORLD.height * height;
      ctx.fillStyle = i % 2 ? '#cb9258' : '#81513a';
      ctx.beginPath(); ctx.ellipse(x, y, 32 + (i % 4) * 8, 10 + (i % 3) * 4, -0.15, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#fff0c4bd'; ctx.setLineDash([4, 5]); ctx.lineWidth = 1.4;
    ctx.beginPath();
    missionTargets.forEach((point, index) => {
      const x = point.x / WORLD.width * width, y = point.y / WORLD.height * height;
      index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke(); ctx.setLineDash([]);
    if (trail.length > 1) {
      ctx.strokeStyle = 'rgba(126,218,196,0.95)'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      trail.forEach((point, index) => {
        const x = point.x / WORLD.width * width, y = point.y / WORLD.height * height;
        index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
    }
    const mapPoints = [
      [BASE, '#f5e2ba', 'C'], [BEACON, '#ff6b52', '1'], [RELAY, '#f0ad57', '2'],
      [SAMPLE, '#80c4b5', '3'], [CACHE, '#f0ad57', '4'], [RETURN_GATE, '#ff6b52', 'H'],
      ...OASIS.map((point, index) => [point, '#72d6ae', `O${index + 1}`]),
      [FIELD_TECH, '#f0ad57', 'S'], ...TEMPLES.map((point) => [point, '#c9a477', point.id]),
      ...SUPPLY_DROPS.map((point, index) => [point, supplyDropsCollected[index] ? '#617a70' : '#f3c77d', point.id]),
      ...IOT_STATIONS.map((point, index) => [point, iotStationsScanned[index] ? '#80c4b5' : '#ff6b52', point.id]),
    ];
    mapPoints.forEach(([point, color, label], index) => {
      const x = point.x / WORLD.width * width, y = point.y / WORLD.height * height;
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      if (height > 90) {
        ctx.fillStyle = '#fff3d4'; ctx.font = `700 ${Math.max(6, Math.min(8, height * 0.035))}px monospace`; ctx.textAlign = 'left'; ctx.fillText(label, x + 7, y + 3);
      }
    });
    ctx.fillStyle = '#fff3d4'; ctx.strokeStyle = '#182427'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(player.x / WORLD.width * width, player.y / WORLD.height * height, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (onFoot) {
      ctx.fillStyle = '#80c4b5'; ctx.beginPath(); ctx.arc(rover.x / WORLD.width * width, rover.y / WORLD.height * height, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    const target = currentTarget();
    if (target) {
      const tx = target.x / WORLD.width * width, ty = target.y / WORLD.height * height;
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 230);
      ctx.strokeStyle = `rgba(255,244,207,${0.65 + pulse * 0.35})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tx, ty, 8 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff4cf'; ctx.beginPath(); ctx.moveTo(tx, ty - 13); ctx.lineTo(tx - 4, ty - 20); ctx.lineTo(tx + 4, ty - 20); ctx.closePath(); ctx.fill();
    }
    $('map-coordinates').textContent = $('coordinates').textContent;
    } catch (error) {
      // A canvas/browser rendering fault must never stop the driving loop.
      if (!miniMapErrorReported) {
        miniMapErrorReported = true;
        console.warn('CH2019 : carte simplifiée après une erreur de rendu.', error);
      }
      try {
        const { width, height } = resizeCanvas(canvas, context);
        context.clearRect(0, 0, width, height);
        context.fillStyle = '#9b7049';
        context.fillRect(0, 0, width, height);
        for (const [point, color, label] of [[BASE, '#f5e2ba', 'C'], [BEACON, '#ff6b52', '1'], [RELAY, '#f0ad57', '2'], [SAMPLE, '#80c4b5', '3'], ...OASIS.map((point, index) => [point, '#72d6ae', `O${index + 1}`]), [FIELD_TECH, '#f0ad57', 'S'], ...TEMPLES.map((point) => [point, '#c9a477', point.id]), ...SUPPLY_DROPS.map((point, index) => [point, supplyDropsCollected[index] ? '#617a70' : '#f3c77d', point.id]), ...IOT_STATIONS.map((point, index) => [point, iotStationsScanned[index] ? '#80c4b5' : '#ff6b52', point.id])]) {
          const x = point.x / WORLD.width * width, y = point.y / WORLD.height * height;
          context.fillStyle = color; context.beginPath(); context.arc(x, y, 4, 0, Math.PI * 2); context.fill();
          context.fillStyle = '#fff3d4'; context.font = '700 8px monospace'; context.fillText(label, x + 6, y + 3);
        }
      } catch { /* The map is decorative; movement continues if even fallback drawing fails. */ }
    }
};

