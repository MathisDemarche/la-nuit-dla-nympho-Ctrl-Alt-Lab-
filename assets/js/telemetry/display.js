const resizeCanvas = function resizeCanvas(canvas, context) {
    if (!canvas || !context) return { width: 0, height: 0, dpr: 1 };
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width: rect.width, height: rect.height, dpr };
};

const resizeAll = function resizeAll() {
    try { resizeCanvas(worldCanvas, worldContext); } catch (error) { console.warn('CH2019 · redimensionnement du terrain ignoré.', error); }
    try { resizeCanvas(chartCanvas, chartContext); } catch (error) { console.warn('CH2019 · redimensionnement du graphique ignoré.', error); }
    if (!$('tablet-screen').hidden && !$('[data-page="map"]').hidden) drawMiniMap();
    drawMiniMap(previewMapCanvas, previewMapContext);
};

const sensorLevel = function sensorLevel(value, warning, alarm, lowIsDanger = false) {
    if (lowIsDanger) return value <= alarm ? 'alarm' : value <= warning ? 'warning' : '';
    return value >= alarm ? 'alarm' : value >= warning ? 'warning' : '';
};

const updateSensorCard = function updateSensorCard(id, value, max, level) {
    const card = $(`sensor-${id}`);
    card.classList.remove('warning', 'alarm');
    if (level) card.classList.add(level);
    $(`bar-${id}`).style.width = `${clamp((value / max) * 100, 2, 100)}%`;
};

const getAlert = function getAlert() {
    if (gameSeconds < demoUntil) {
      return ['alarm', 'SERPENT · PÉRIMÈTRE CH2019', 'CH2019 détecte un serpent près du camp pendant un pic de chaleur. Reste à l’ombre, contrôle l’eau et confirme la zone à distance.'];
    }
    if (currentReadings.temperature >= thresholds.tempAlarm) {
      return ['alarm', 'RISQUE DE COUP DE CHALEUR', 'Annulez le départ, rejoignez l’ombre et hydratez-vous avant toute décision.'];
    }
    if (currentReadings.groundTemp >= thresholds.groundAlarm) {
      return ['alarm', 'SOL EN SURCHAUFFE', 'La surface dépasse le seuil d’exposition. Ralentis, bois et rejoins l’ombre.'];
    }
    if (currentReadings.groundTemp >= thresholds.groundWarning) {
      return ['warning', 'SABLE TRÈS CHAUD', 'Reste sur la piste, raccourcis les efforts à pied et surveille l’eau.'];
    }
    if (currentReadings.humidity <= thresholds.humidityAlarm) {
      return ['alarm', 'HYGROMÉTRIE CRITIQUE', 'Vérifiez les réserves d’eau et limitez l’effort soutenu.'];
    }
    if (currentReadings.wind >= thresholds.windAlarm) {
      return ['alarm', 'RAFALES DANGEREUSES', 'Sécurisez le camp et différez la sortie jusqu’au retour au calme.'];
    }
    if (currentReadings.temperature >= thresholds.tempWarning) {
      return ['warning', 'CHALEUR EN HAUSSE', 'Boire, rester à l’ombre et réévaluer les conditions avant le départ.'];
    }
    if (currentReadings.humidity <= thresholds.humidityWarning) {
      return ['warning', 'AIR TRÈS SEC', 'Contrôlez l’eau disponible et réduisez les efforts inutiles.'];
    }
    if (currentReadings.wind >= thresholds.windWarning) {
      return ['warning', 'VENT EN RENFORCEMENT', 'Vérifiez l’ancrage des équipements avant de quitter le camp.'];
    }
    if (resources.water < 20) {
      return ['warning', 'RÉSERVE D’EAU FAIBLE', 'Retournez au camp ou ouvrez le kit de survie de QrX16.'];
    }
    if (resources.battery < 18) {
      return ['warning', 'BATTERIE ROVER FAIBLE', 'Coupez le boost et planifiez le retour vers le camp.'];
    }
    if (currentReadings.solar <= thresholds.solarWarning && resources.battery < 35) {
      return ['warning', 'PRODUCTION SOLAIRE FAIBLE', 'Le panneau fournit peu d’énergie. Économise la batterie jusqu’au retour du soleil.'];
    }
    return ['', 'SURVEILLANCE ACTIVE', 'Le camp et ses abords sont sous surveillance. Les mesures se mettent à jour en continu.'];
};

const updateTabletStatus = function updateTabletStatus() {
    const [level, title, message] = getAlert();
    const badge = $('tablet-status');
    badge.parentElement.className = `preview-status${level ? ` ${level}` : ''}`;
    badge.textContent = title;
    $('tablet-light').className = level;
    $('alert-card').className = `alert-card${level ? ` ${level}` : ''}`;
    $('alert-title').textContent = title;
    $('alert-message').textContent = message;
    $('tablet-time').textContent = `SYNC · ${getGameClock()}`;

    const isDanger = level === 'alarm';
    $('sensor-temp').classList.toggle('alarm', isDanger && currentReadings.temperature >= thresholds.tempAlarm);
    $('sensor-hum').classList.toggle('alarm', isDanger && currentReadings.humidity <= thresholds.humidityAlarm);
    $('sensor-wind').classList.toggle('alarm', isDanger && currentReadings.wind >= thresholds.windAlarm);
    $('sensor-soil').classList.toggle('alarm', currentReadings.groundTemp >= thresholds.groundAlarm);
    $('sensor-solar').classList.toggle('warning', currentReadings.solar <= thresholds.solarWarning);
    $('sensor-solar').classList.toggle('alarm', currentReadings.solar <= thresholds.solarAlarm);
    $('sensor-perimeter').classList.toggle('alarm', gameSeconds < demoUntil);

    if (level === 'alarm' && !$('alert-card').dataset.wasAlarm) {
      playTone(190, 0.2, 'triangle');
      $('alert-card').dataset.wasAlarm = 'true';
    }
    if (level !== 'alarm') $('alert-card').dataset.wasAlarm = '';
};

const getGameClock = function getGameClock() {
    const minutes = Math.floor(getDayPhase() * 24 * 60);
    return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};

const getDayLabel = function getDayLabel() {
    const phase = getDayPhase();
    if (phase < 0.23 || phase >= 0.77) return 'NUIT AUSTRALE';
    if (phase < 0.31) return 'AUBE';
    if (phase < 0.69) return 'JOUR';
    return 'CRÉPUSCULE';
};

const updateTelemetry = function updateTelemetry() {
    currentReadings = readSensors();
    if (gameSeconds < demoUntil) {
      currentReadings.temperature = 48.2 + 0.5 * Math.sin(gameSeconds * 2.4);
      currentReadings.humidity = 10.8;
      currentReadings.groundTemp = currentReadings.temperature + 4 + 8 * getSolarLevel();
    }

    const { temperature, groundTemp, humidity, wind, solar } = currentReadings;
    $('clock').textContent = getGameClock();
    $('daypart').textContent = getDayLabel();
    $('temp').textContent = temperature.toFixed(1);
    $('hum').textContent = String(Math.round(humidity));
    $('wind').textContent = wind.toFixed(1);
    $('ground-temp').textContent = groundTemp.toFixed(1);
    $('solar-output').textContent = String(solar);
    $('mini-temp').textContent = `${temperature.toFixed(1)}°`;
    $('mini-hum').textContent = `${Math.round(humidity)}%`;
    $('mini-wind').textContent = wind.toFixed(0);
    $('home-temp').textContent = `${temperature.toFixed(1)}°`;
    $('home-hum').textContent = `${Math.round(humidity)}%`;
    $('home-wind').textContent = wind.toFixed(0);
    const forecast = gameSeconds < demoUntil
      ? { temperature: 47.8, humidity: 11, wind: Math.max(51, readSensors(gameSeconds + 90).wind) }
      : readSensors(gameSeconds + 90);
    $('forecast-temperature').textContent = `${forecast.temperature.toFixed(1)}°C`;
    const forecastLevel = forecast.temperature >= thresholds.tempAlarm || forecast.humidity <= thresholds.humidityAlarm || forecast.wind >= thresholds.windAlarm
      ? 'SEUIL CRITIQUE · MISE EN SÉCURITÉ'
      : forecast.temperature >= thresholds.tempWarning || forecast.humidity <= thresholds.humidityWarning || forecast.wind >= thresholds.windWarning
        ? 'VIGILANCE · HYDRATATION ET RETOUR À L’OMBRE'
        : `Vent ${forecast.wind.toFixed(0)} km/h · hygrométrie ${Math.round(forecast.humidity)}% · conditions stables`;
    $('forecast-summary').textContent = forecastLevel;
    $('perimeter').textContent = gameSeconds < demoUntil ? 'SERPENT' : 'CLAIR';
    $('last-update').textContent = `SYNC ${getGameClock()}:00 CAT`;

    updateSensorCard('temp', temperature, 55, sensorLevel(temperature, thresholds.tempWarning, thresholds.tempAlarm));
    updateSensorCard('hum', 45 - humidity, 45, sensorLevel(humidity, thresholds.humidityWarning, thresholds.humidityAlarm, true));
    updateSensorCard('wind', wind, 70, sensorLevel(wind, thresholds.windWarning, thresholds.windAlarm));
    updateSensorCard('soil', groundTemp, 70, sensorLevel(groundTemp, thresholds.groundWarning, thresholds.groundAlarm));
    updateSensorCard('solar', solar, 100, sensorLevel(solar, thresholds.solarWarning, thresholds.solarAlarm, true));
    updateSensorCard('perimeter', gameSeconds < demoUntil ? 100 : 12, 100, gameSeconds < demoUntil ? 'alarm' : '');

    const time = performance.now();
    if (time - (temperatureHistory.at(-1)?.time ?? 0) >= 2000) {
      temperatureHistory.push({ time, value: temperature });
      if (temperatureHistory.length > 46) temperatureHistory.shift();
      drawTelemetryChart();
    }
    updateTabletStatus();
    window.dispatchEvent(new CustomEvent('cockpit:telemetry-update', {
      detail: {
        groundTemp: Number(groundTemp.toFixed(1)),
        airTemp: Number(temperature.toFixed(1)),
        humidity: Math.round(humidity),
        battery: Math.round(resources.battery),
        water: Math.round(resources.water),
        snake: gameSeconds < demoUntil,
      },
    }));
};

const drawTelemetryChart = function drawTelemetryChart() {
    const { width, height } = resizeCanvas(chartCanvas, chartContext);
    const ctx = chartContext;
    ctx.clearRect(0, 0, width, height);
    const left = 5, right = width - 4, top = 7, bottom = height - 8;
    const mapY = (value) => bottom - ((value - 28) / 28) * (bottom - top);
    ctx.strokeStyle = '#ead9b51b';
    ctx.lineWidth = 1;
    [30, 36, 42, 48, 54].forEach((value) => {
      const y = mapY(value);
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    });
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = '#ff6b52bb';
    ctx.beginPath(); ctx.moveTo(left, mapY(42)); ctx.lineTo(right, mapY(42)); ctx.stroke();
    ctx.setLineDash([]);
    if (temperatureHistory.length < 2) return;
    const first = temperatureHistory[0].time;
    const duration = Math.max(1, temperatureHistory.at(-1).time - first);
    ctx.beginPath();
    temperatureHistory.forEach((point, index) => {
      const x = left + ((point.time - first) / duration) * (right - left);
      const y = mapY(point.value);
      index ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f0ad57';
    ctx.stroke();
    const last = temperatureHistory.at(-1);
    ctx.fillStyle = '#fff0d1';
    ctx.beginPath(); ctx.arc(right, mapY(last.value), 3, 0, Math.PI * 2); ctx.fill();
};

