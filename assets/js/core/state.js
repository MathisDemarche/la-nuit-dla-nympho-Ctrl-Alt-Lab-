  const $ = (id) => document.getElementById(id);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Keep the top-down world renderer compatible with older canvas engines.
  const canvasPrototype = window.CanvasRenderingContext2D?.prototype;
  if (canvasPrototype) {
    const nativeEllipse = canvasPrototype.ellipse;
    canvasPrototype.ellipse = function (x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterclockwise) {
      if (typeof nativeEllipse === 'function') {
        try { return nativeEllipse.call(this, x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterclockwise); } catch {}
      }
      this.save();
      this.translate(x, y);
      this.rotate(rotation);
      this.scale(radiusX, radiusY);
      this.arc(0, 0, 1, startAngle, endAngle, counterclockwise);
      this.restore();
    };
  }
  if (canvasPrototype && !canvasPrototype.roundRect) {
    canvasPrototype.roundRect = function (x, y, width, height, radius = 0) {
      const r = Math.min(Math.abs(radius), Math.abs(width) / 2, Math.abs(height) / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + width, y, x + width, y + height, r);
      this.arcTo(x + width, y + height, x, y + height, r);
      this.arcTo(x, y + height, x, y, r);
      this.arcTo(x, y, x + width, y, r);
      this.closePath();
    };
  }

  const WORLD = { width: 6000, height: 4050 };
  const WORLD_VERSION = 2;
  const SAVE_KEY = 'namib-raid-save-v2';
  const BASE = { x: 705, y: 3105, name: 'Camp Horizon' };
  const BEACON = { x: 2175, y: 1470, name: 'Balise CH2019' };
  const RELAY = { x: 3810, y: 630, name: 'Relais de crête' };
  const SAMPLE = { x: 4410, y: 2595, name: 'Station scientifique · dépôt' };
  const CACHE = { x: 4530, y: 2768, name: 'Cache d’eau' };
  const RETURN_GATE = { x: 2340, y: 2685, name: 'Hélisurface · point de retour' };
  const OASIS = [
    { x: 1695, y: 2415, name: 'Oasis des Aiguilles' },
    { x: 5055, y: 1275, name: 'Oasis du Vent' },
  ];
  const OASIS_MERCHANTS = [
    { name: 'Yara · mécanicienne', lines: ['Le sable revient dans la pompe chaque après-midi. Purge avant de toucher à la vanne.', 'La vieille piste vers T1 est balisée, mais le sanctuaire n’est pas encore ouvert.'] },
    { name: 'Idris · gardien du puits', lines: ['Le filtre est bon, mais le vent a fendu le joint. Rince, filtre, puis scelle.', 'Sana surveille la girouette au sud. Elle cherche une trousse intacte pour son équipe.'] },
  ];
  const FIELD_TECH = { x: 3360, y: 3075, name: 'Atelier météo · Sana' };
  const TEMPLES = [
    { x: 1140, y: 885, name: 'Temple des Éclats', id: 'T1' },
    { x: 5415, y: 3030, name: 'Temple du Vent', id: 'T2' },
  ];
  const INVENTORY_CAPACITY_KG = 12;
  const ITEM_WEIGHTS = { medical: 0.6, water: 1.2, battery: 2 };
  const SUPPLY_DROPS = [
    { x: 2880, y: 3550, id: 'C1', name: 'Caisse de convoi · C1', item: 'water', label: 'gourde de secours' },
    { x: 3020, y: 1120, id: 'C2', name: 'Caisse de convoi · C2', item: 'battery', label: 'cellule QrX16' },
    { x: 5600, y: 2150, id: 'C3', name: 'Caisse de convoi · C3', item: 'medical', label: 'trousse médicale' },
  ];
  const IOT_STATIONS = [
    { x: 1540, y: 720, id: 'I1', name: 'Balise nord' },
    { x: 3020, y: 2200, id: 'I2', name: 'Balise centrale' },
    { x: 5010, y: 3350, id: 'I3', name: 'Balise sud' },
  ];
  const CYCLE_SECONDS = 900;
  const DEMO_SECONDS = 24;
  const keys = new Set();
  const trail = [];
  const temperatureHistory = [];
  const events = [];
  const thresholds = { tempWarning: 42, tempAlarm: 46, groundWarning: 52, groundAlarm: 56, humidityWarning: 16, humidityAlarm: 12, windWarning: 45, windAlarm: 55, solarWarning: 20, solarAlarm: 8 };

  const worldCanvas = $('world');
  const worldContext = worldCanvas.getContext('2d');
  const chartCanvas = $('telemetry-chart');
  const chartContext = chartCanvas.getContext('2d');
  const mapCanvas = $('mini-map');
  const mapContext = mapCanvas.getContext('2d');
  const previewMapCanvas = $('tablet-preview-map');
  const previewMapContext = previewMapCanvas.getContext('2d');

  const player = { x: BASE.x + 38, y: BASE.y + 13, vx: 0, vy: 0, angle: -Math.PI / 2 };
  const rover = { x: BASE.x + 88, y: BASE.y + 8, angle: -Math.PI / 2 };
  const camera = { x: 0, y: 0 };
  const resources = { health: 100, water: 100, battery: 100 };
  const inventory = { medical: 2, water: 2, battery: 1 };
  let missionStep = 0;
  let missionScore = 0;
  let onFoot = true;
  let walkCycle = 0;
  let gameSeconds = 450; // Le raid commence à midi, dans le cycle accéléré.
  let lastFrame = 0;
  let sampleAccumulator = 0;
  let footstepAccumulator = 0;
  let engineSoundAccumulator = 0;
  let trackAccumulator = 0;
  let demoUntil = 0;
  let toastUntil = 0;
  let toastText = '';
  let soundOn = true;
  let audioContext = null;
  let lastMapDraw = 0;
  let gameLoopRunning = false;
  let worldRenderWarningShown = false;
  let saveAccumulator = 0;
  let savedEvents = [];
  let hasExpeditionProgress = false;
  let questState = {};
  let oasisPumpDone = [false, false];
  let cacheQuestDone = false;
  let cacheSequenceProgress = 0;
  let fieldTechDone = false;
  let fieldTechProgress = 0;
  let supplyDropsCollected = [false, false, false];
  let iotStationsScanned = [false, false, false];
  let activeOasis = -1;
  let marketNpcLine = 0;
  let pumpProgress = 0;
  let questAnimationFrame = 0;
  let currentReadings = { temperature: 38, groundTemp: 44, humidity: 22, wind: 17, solar: 50 };
  const renderedResources = {};
  let lastSpeedReadout = '';
  let miniMapErrorReported = false;
  let frameErrorReported = false;

  const movementMap = {
    arrowup: 'north', z: 'north', w: 'north',
    arrowdown: 'south', s: 'south',
    arrowleft: 'west', q: 'west', a: 'west',
    arrowright: 'east', d: 'east',
  };
  const missionTargets = [BASE, BASE, BEACON, RELAY, SAMPLE, RETURN_GATE, BASE, TEMPLES[0], IOT_STATIONS[0], FIELD_TECH, RELAY, TEMPLES[1]];
  const missionMessages = [
    'Paquetage vérifié · radio, eau et trousse médicale opérationnelles.',
    'Panneaux solaires entretenus · charge du camp restaurée.',
    'CH2019 confirme le périmètre · aucune présence dangereuse détectée.',
    'Relais de crête réaligné · liaison avec le QG restaurée.',
    'Prélèvement enregistré · six litres répartis entre le kit et QrX16.',
    'Plan de retour validé · rapport transmis au QG et retour sécurisé.',
    'Message fantôme décodé · Amara, météorologue de terrain, est bloquée au Temple du Vent.',
    'Archive du Temple des Éclats récupérée · le signal d’Amara est authentifié.',
    'Balises CH2019 triangulées · la position d’Amara est confirmée.',
    'Fenêtre météo calculée avec Sana · une accalmie permet l’extraction.',
    'Relais de crête rétabli · le QG et Amara communiquent de nouveau.',
    'Amara secourue · rapport final transmis et expédition rentrée au camp.',
  ];
  const missionRewards = [100, 140, 180, 180, 250, 300, 180, 220, 220, 200, 260, 400];
  const missionGuidance = [
    'Radio vérifiée. Contrôle les réserves, puis prends QrX16. Je te guide à chaque étape.',
    'Le panneau sud produit moins que prévu. Reconnecte les deux segments pour relancer la charge.',
    'QrX16 peut te déposer près de la balise. Descends, puis verrouille le retour CH2019 dans la fenêtre verte.',
    'Au relais, règle 145,8 MHz. Six petits crans devraient suffire; surveille la qualité du signal.',
    'Au dépôt, stabilise la sonde dans la bande verte, puis répartis 4 L dans QrX16 et 2 L dans le kit.',
    'Au point H, choisis le retour selon le bilan vital, puis transmets position, santé et données scientifiques.',
    'CH2019 capte un ancien SOS. Reproduis le motif pour découvrir qui appelle.',
    'Le premier signal pointe vers T1. Oriente les miroirs du Temple des Éclats pour ouvrir son archive.',
    'L’archive donne trois mesures de capteurs. Classe-les du signal le plus fort au plus faible pour localiser Amara.',
    'Sana doit calculer une fenêtre d’accalmie. Oriente les trois girouettes d’après ses relevés : nord, est, puis sud.',
    'Au relais, reconnecte les canaux indiqués par Sana et transmets les coordonnées au QG.',
    'Amara attend au Temple du Vent. Choisis une extraction adaptée aux conditions puis transmets position, état vital et signal.',
  ];

