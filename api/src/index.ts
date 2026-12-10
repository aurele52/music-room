import swaggerUi from 'swagger-ui-express';
import { readFileSync } from 'node:fs';
import { knownDevicesRouter } from './modules/profile/routes/knownDevices.js';
import 'dotenv/config';
import express from 'express';
import { audioRouter } from './modules/catalog/audio/audio.js';
import { catalogRouter } from './modules/catalog/routes/catalog.js';
import { subscriptionsRouter } from './modules/profile/routes/subscriptions.js';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { setupRealtime } from './shared/realtime.js';
import { prisma } from './shared/db.js';
import { authRouter } from './modules/auth/routes/auth.js';
import { googleRouter } from './modules/auth/routes/google.js';
import { profileRouter } from './modules/profile/routes/profile.js';
import { friendsRouter } from './modules/friends/friends.js';
import { eventsRouter } from './modules/events/routes/events.js';
import { tracksRouter } from './modules/events/routes/tracks.js';
import { playlistsRouter } from './modules/events/playlists/playlists.js';
import { musicSessionsRouter } from './modules/events/routes/musicSessions.js';
import { eventInvitationsRouter } from './modules/events/routes/eventInvitations.js';
import { eventMusicPoliciesRouter } from './modules/events/policies/eventMusicPolicies.js';

const app = express();

// Trust local reverse proxies (Tailscale Serve).
app.set("trust proxy", "loopback");
const server = createServer(app);
const io = new Server(server);

const port = Number(process.env.PORT || 3100);

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '32kb' }));

// Mandatory : journal des actions mobiles reçues par l'API.
// Aucune donnée d'authentification ni corps de requête.
app.use('/api', (req, res, next) => {
  const platform = req.get('X-MusicRoom-Platform');

  if (platform !== 'android' && platform !== 'ios') {
    next();
    return;
  }

  const sanitize = (value: string | undefined) =>
    (value ?? 'unknown')
      .slice(0, 100)
      .replace(/[\r\n\t]/g, ' ');

  const device = sanitize(req.get('X-MusicRoom-Device'));
  const version = sanitize(req.get('X-MusicRoom-Version'));

  // Conserver le chemin complet avant les routeurs.
  // Exclure les parametres potentiellement sensibles.
  const requestPath = req.originalUrl.split('?')[0];

  res.once('finish', () => {
    console.log(JSON.stringify({
      type: 'mobile-action',
      at: new Date().toISOString(),
      platform,
      device,
      version,
      method: req.method,
      path: requestPath,
      status: res.statusCode
    }));
  });

  next();
});

app.use('/api/auth/google', googleRouter);
app.use('/api/auth', authRouter);
app.use('/api/profile', knownDevicesRouter);
app.use('/api/profile', profileRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/events', eventInvitationsRouter);
app.use('/api/events', eventMusicPoliciesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/catalog', catalogRouter);
app.use('/api/subscription', subscriptionsRouter);

app.use('/api/audio', audioRouter);

app.use('/api/tracks', tracksRouter);
app.use('/api/playlists', playlistsRouter);
app.use('/api/sessions', musicSessionsRouter);

app.get('/', (_req, res) => {
  res.json({
    name: 'Music Room API',
    version: '1.0.0',
    status: 'running'
  });
});

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: 'ok',
      api: 'ok',
      database: 'ok'
    });
  } catch {
    res.status(503).json({
      status: 'error',
      api: 'ok',
      database: 'unavailable'
    });
  }
});

// Documentation Swagger.
const swaggerDocument = JSON.parse(
  readFileSync(
    new URL('../../docs/openapi.json', import.meta.url),
    'utf8'
  )
);

app.get('/api/openapi.json', (_req, res) => {
  res.json(swaggerDocument);
});

app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocument, {
    swaggerOptions: {
      persistAuthorization: false,
      validatorUrl: null
    }
  })
);

// Salons événementiels authentifiés.
setupRealtime(io);

server.listen(port, '127.0.0.1', () => {
  console.log(`Music Room API : http://localhost:${port}`);
});

async function shutdown() {
  io.close();
  server.close();
  await prisma.$disconnect();
}

process.on('SIGINT', () => {
  void shutdown().then(() => process.exit(0));
});

process.on('SIGTERM', () => {
  void shutdown().then(() => process.exit(0));
});
