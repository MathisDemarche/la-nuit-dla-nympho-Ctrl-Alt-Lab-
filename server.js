'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const compression = require('compression');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'lazergame', 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');
const LAZER_PUBLIC = path.join(ROOT, 'lazergame', 'public');

const DEFAULT_LEADERBOARD = [
  { name: 'LEVIN-2018', score: 1780, doors: 12, clicks: 19, time: 46.2, extracted: true },
  { name: 'QRX16-PILOT', score: 1450, doors: 9, clicks: 15, time: 52.8, extracted: true },
  { name: 'CH2019-APEX', score: 1190, doors: 8, clicks: 21, time: 60.5, extracted: true },
  { name: 'NAMIB-01', score: 920, doors: 6, clicks: 12, time: 68.1, extracted: true },
];

function sanitizeEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const name = String(raw.name || 'NAMIB-01')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, 14) || 'NAMIB-01';
  const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

  return {
    name,
    score: Math.max(0, Math.min(999999, Math.round(finite(raw.score)))),
    doors: Math.max(0, Math.min(999, Math.round(finite(raw.doors)))),
    clicks: Math.max(0, Math.min(9999, Math.round(finite(raw.clicks)))),
    time: Math.max(1, Math.min(9999, Number(finite(raw.time, 135).toFixed(1)))),
    extracted: Boolean(raw.extracted),
    date: typeof raw.date === 'string' && Number.isFinite(Date.parse(raw.date))
      ? new Date(raw.date).toISOString()
      : new Date().toISOString(),
  };
}

function pruneLeaderboard(entries) {
  if (entries.length <= 120) return entries;
  const keep = new Set();
  const addTop = (compare, count) => [...entries].sort(compare).slice(0, count).forEach((entry) => keep.add(entry));
  addTop((a, b) => b.score - a.score, 40);
  addTop((a, b) => b.doors - a.doors || b.score - a.score, 25);
  addTop((a, b) => a.clicks - b.clicks || b.score - a.score, 25);
  addTop((a, b) => a.time - b.time || b.score - a.score, 25);
  entries.slice(-25).forEach((entry) => keep.add(entry));
  return [...keep];
}

function persistLeaderboard(entries) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temporary = `${LEADERBOARD_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(entries, null, 2), 'utf8');
  fs.renameSync(temporary, LEADERBOARD_FILE);
}

function loadLeaderboard() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    const stored = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf8'));
    if (Array.isArray(stored)) return stored.map(sanitizeEntry).filter(Boolean);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('[Classement] Fichier illisible, réinitialisation.', error.message);
  }
  const seed = DEFAULT_LEADERBOARD.map(sanitizeEntry).filter(Boolean);
  persistLeaderboard(seed);
  return seed;
}

let leaderboardEntries = loadLeaderboard();
const rateLimits = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 20;

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (rateLimits.get(ip) || []).filter((timestamp) => now - timestamp < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    rateLimits.set(ip, recent);
    return true;
  }
  recent.push(now);
  rateLimits.set(ip, recent);
  if (rateLimits.size > 2000) {
    for (const [key, timestamps] of rateLimits) {
      if (!timestamps.length || now - timestamps[timestamps.length - 1] >= RATE_WINDOW_MS) rateLimits.delete(key);
    }
  }
  return false;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
app.use(compression({ threshold: 1024 }));
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  next();
});

app.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store').json({
    status: 'ok',
    service: 'mission-namib',
    activePlayers: liveSessions.size,
    spectators: spectators.size,
    leaderboardCount: leaderboardEntries.length,
    uptimeSec: Math.round(process.uptime()),
  });
});

app.get('/api/leaderboard', (req, res) => {
  res.set('Cache-Control', 'no-store').json({ entries: leaderboardEntries, count: leaderboardEntries.length });
});

app.post('/api/leaderboard', express.json({ limit: '8kb' }), (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (isRateLimited(ip)) return res.status(429).json({ error: 'Trop de scores envoyés. Réessaie dans une minute.' });
  const entry = sanitizeEntry(req.body);
  if (!entry) return res.status(400).json({ error: 'Données de score invalides.' });

  const updatedLeaderboard = pruneLeaderboard([...leaderboardEntries, entry]);
  try {
    persistLeaderboard(updatedLeaderboard);
  } catch (error) {
    console.error('[Classement] Écriture impossible.', error);
    return res.status(503).json({ error: 'Classement temporairement indisponible.' });
  }
  leaderboardEntries = updatedLeaderboard;
  broadcastAllClients({ type: 'leaderboard', entries: leaderboardEntries });
  return res.status(201).json({ saved: entry, entries: leaderboardEntries, count: leaderboardEntries.length });
});

const staticOptions = {
  etag: true,
  lastModified: true,
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (path.extname(filePath).toLowerCase() === '.html') res.setHeader('Cache-Control', 'no-cache');
    else res.setHeader('Cache-Control', 'public, max-age=3600');
  },
};

app.get(['/leaderboard', '/leaderboard/'], (req, res) => {
  res.set('Cache-Control', 'no-store').sendFile(path.join(ROOT, 'leaderboard.html'));
});
app.get('/casino', (req, res) => res.redirect(302, '/SLOT/slot-module.html'));
app.get('/lazergame', (req, res, next) => {
  if (req.path.endsWith('/')) return next();
  const query = req.originalUrl.slice(req.path.length);
  return res.redirect(301, `/lazergame/${query}`);
});
app.get('/index.html', (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(ROOT, 'index.html')));
app.get('/', (req, res) => res.set('Cache-Control', 'no-cache').sendFile(path.join(ROOT, 'index.html')));

app.use('/assets', express.static(path.join(ROOT, 'assets'), staticOptions));
app.use('/SLOT', express.static(path.join(ROOT, 'SLOT'), staticOptions));
app.use('/nuit_de_l_info', express.static(path.join(ROOT, 'nuit_de_l_info'), staticOptions));
app.use('/lazergame', express.static(LAZER_PUBLIC, staticOptions));

app.use((req, res) => {
  res.status(404).set('Cache-Control', 'no-store').sendFile(path.join(ROOT, '404.html'));
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  if (status >= 500) console.error('[Serveur]', error);
  return res.status(status).set('Cache-Control', 'no-store').json({ error: status >= 500 ? 'Erreur serveur.' : error.message });
});

const server = http.createServer(app);
server.headersTimeout = 10_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 5_000;

// Flux d'observation du Dédale : les parties solo/duo restent indépendantes,
// les visiteurs ne reçoivent qu'une copie de leur état de jeu.
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });
const liveSessions = new Map();
const spectators = new Map();

function safeSend(ws, data) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try { ws.send(typeof data === 'string' ? data : JSON.stringify(data)); } catch {}
}

function broadcastAllClients(message) {
  const encoded = JSON.stringify(message);
  wss.clients.forEach((client) => safeSend(client, encoded));
}

function getSessionSummaries() {
  return [...liveSessions.values()].map(({ id, playerName, floor, score, mode }) => ({ id, playerName, floor, score, mode }));
}

function sendSessionState(ws, session) {
  if (!session) return;
  if (session.mapData) safeSend(ws, { type: 'map', sessionId: session.id, ...session.mapData });
  if (session.lastFrame) safeSend(ws, { type: 'frame3d', sessionId: session.id, payload: session.lastFrame });
}

function notifySpectators() {
  const sessions = getSessionSummaries();
  const fallbackId = sessions[0]?.id || null;
  spectators.forEach((meta, ws) => {
    let switched = false;
    if (!meta.targetSessionId || !liveSessions.has(meta.targetSessionId)) {
      meta.targetSessionId = fallbackId;
      switched = Boolean(fallbackId);
    }
    safeSend(ws, { type: 'sessions', sessions, watchedSessionId: meta.targetSessionId });
    if (switched) sendSessionState(ws, liveSessions.get(meta.targetSessionId));
  });
}

function removeLiveSession(id) {
  if (id && liveSessions.delete(id)) notifySpectators();
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.role = 'menu';
  ws.sessionId = null;
  ws.on('pong', () => { ws.isAlive = true; });
  safeSend(ws, { type: 'leaderboard', entries: leaderboardEntries });

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'hello') {
      const role = msg.role === 'spectator' ? 'spectator' : msg.role === 'player' ? 'player' : 'menu';
      if (ws.role === 'spectator' && role !== 'spectator') spectators.delete(ws);
      if (ws.role === 'player' && role !== 'player' && ws.sessionId) removeLiveSession(ws.sessionId);
      ws.role = role;
      if (role === 'player' && typeof msg.sessionId === 'string') ws.sessionId = msg.sessionId.slice(0, 48);
      if (role === 'spectator') {
        const target = typeof msg.targetSessionId === 'string' && liveSessions.has(msg.targetSessionId)
          ? msg.targetSessionId : (liveSessions.keys().next().value || null);
        spectators.set(ws, { targetSessionId: target });
        safeSend(ws, { type: 'sessions', sessions: getSessionSummaries(), watchedSessionId: target });
        if (target) sendSessionState(ws, liveSessions.get(target));
      }
      return;
    }

    if (msg.type === 'watch' && ws.role === 'spectator') {
      const meta = spectators.get(ws);
      if (meta && typeof msg.sessionId === 'string' && liveSessions.has(msg.sessionId)) {
        meta.targetSessionId = msg.sessionId;
        safeSend(ws, { type: 'sessions', sessions: getSessionSummaries(), watchedSessionId: msg.sessionId });
        sendSessionState(ws, liveSessions.get(msg.sessionId));
      }
      return;
    }

    if (msg.type === 'requestMap' && typeof msg.sessionId === 'string') {
      const session = liveSessions.get(msg.sessionId);
      if (session?.mapData) safeSend(ws, { type: 'map', sessionId: session.id, ...session.mapData });
      return;
    }

    if (msg.type === 'map' && typeof msg.sessionId === 'string' && Array.isArray(msg.floors)) {
      const id = msg.sessionId.slice(0, 48);
      ws.role = 'player';
      ws.sessionId = id;
      const session = liveSessions.get(id);
      const mapData = { mapVersion: Number(msg.mapVersion) || 1, floors: msg.floors, stairOrientations: msg.stairOrientations || {} };
      if (session) {
        session.ws = ws;
        session.mapData = mapData;
        session.lastSeen = Date.now();
      } else {
        liveSessions.set(id, { id, ws, playerName: 'NAMIB-01', mode: 'solo', floor: 0, score: 0, mapData, lastFrame: null, lastSeen: Date.now() });
        notifySpectators();
      }
      const encoded = { type: 'map', sessionId: id, ...mapData };
      spectators.forEach((meta, client) => { if (meta.targetSessionId === id) safeSend(client, encoded); });
      return;
    }

    if (msg.type === 'frame3d' && typeof msg.sessionId === 'string' && msg.payload && typeof msg.payload === 'object') {
      const id = msg.sessionId.slice(0, 48);
      ws.role = 'player';
      ws.sessionId = id;
      const p1 = Array.isArray(msg.payload.players) && msg.payload.players[0];
      const summary = {
        playerName: String(msg.payload.playerName || p1?.name || 'NAMIB-01').slice(0, 14),
        floor: typeof p1?.floor === 'number' ? p1.floor : 0,
        score: typeof p1?.score === 'number' ? p1.score : 0,
        mode: msg.payload.mode === 'duo' ? 'duo' : 'solo',
      };
      let session = liveSessions.get(id);
      const isNew = !session;
      if (!session) {
        session = { id, ws, ...summary, mapData: null, lastFrame: null, lastSeen: Date.now() };
        liveSessions.set(id, session);
      }
      Object.assign(session, summary, { ws, lastFrame: msg.payload, lastSeen: Date.now() });
      if (isNew) notifySpectators();
      const encoded = { type: 'frame3d', sessionId: id, payload: msg.payload };
      spectators.forEach((meta, client) => { if (meta.targetSessionId === id) safeSend(client, encoded); });
      return;
    }

    if (msg.type === 'stopStream') removeLiveSession(typeof msg.sessionId === 'string' ? msg.sessionId : ws.sessionId);
  });

  ws.on('close', () => {
    spectators.delete(ws);
    if (ws.sessionId && liveSessions.get(ws.sessionId)?.ws === ws) removeLiveSession(ws.sessionId);
  });
});

const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
  const now = Date.now();
  let changed = false;
  liveSessions.forEach((session, id) => {
    if (now - session.lastSeen > 6000) { liveSessions.delete(id); changed = true; }
  });
  if (changed || (spectators.size && liveSessions.size)) notifySpectators();
}, 25_000);

const spectatorMetaInterval = setInterval(() => {
  if (!spectators.size || !liveSessions.size) return;
  const sessions = getSessionSummaries();
  spectators.forEach((meta, ws) => safeSend(ws, { type: 'sessions', sessions, watchedSessionId: meta.targetSessionId }));
}, 3000);
wss.on('close', () => {
  clearInterval(heartbeatInterval);
  clearInterval(spectatorMetaInterval);
});

server.listen(PORT, HOST, () => {
  const address = server.address();
  const visibleHost = HOST === '0.0.0.0' ? 'localhost' : HOST;
  console.log(`[Mission Namib] http://${visibleHost}:${address.port}`);
  console.log(`[Mission Namib] classement dans ${LEADERBOARD_FILE}`);
});

function shutdown(signal) {
  console.log(`[Mission Namib] arrêt demandé (${signal})`);
  wss.clients.forEach((client) => client.terminate());
  wss.close();
  server.close(() => process.exit(0));
  server.closeIdleConnections?.();
  const forceClose = setTimeout(() => server.closeAllConnections?.(), 5000);
  forceClose.unref();
}
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
