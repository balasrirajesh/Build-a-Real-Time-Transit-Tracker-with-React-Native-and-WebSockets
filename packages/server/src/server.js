const fs = require('fs');
const path = require('path');

const Fastify = require('fastify');



const fastifyWebsocket = require('@fastify/websocket');
const fastifyCors = require('@fastify/cors');
const { createSimulation } = require('./simulation');

const DEFAULT_ROUTES_DIR = path.join(__dirname, '..', 'routes');

function loadRoutes(routesDir = DEFAULT_ROUTES_DIR) {
  const files = fs
    .readdirSync(routesDir)
    .filter((f) => f.endsWith('.geojson'))
    .sort();

  return files.map((file) => {
    const raw = fs.readFileSync(path.join(routesDir, file), 'utf-8');
    return JSON.parse(raw);
  });
}

function buildServer(options = {}) {
  const {
    logger = true,
    routesDir = DEFAULT_ROUTES_DIR,
    broadcastIntervalMs = Number(process.env.BROADCAST_INTERVAL_MS) || 3000,
  } = options;

  const fastify = Fastify({ logger });
  const routes = loadRoutes(routesDir);
  const simulation = createSimulation(routes);

  fastify.register(fastifyCors, { origin: '*' });
  fastify.register(fastifyWebsocket);

  fastify.get('/health', async () => {
    return { status: 'ok' };
  });

  fastify.get('/routes', async () => {
    return routes;
  });

  fastify.register(async function (app) {
    app.get('/ws', { websocket: true }, (socket) => {
      app.log.info('Client connected to /ws');

      socket.on('message', (message) => {
        app.log.info(`Received message: ${message.toString()}`);
      });

      socket.on('close', () => {
        app.log.info('Client disconnected from /ws');
      });
    });
  });

  let broadcastTimer = null;

  function broadcastVehicleUpdates() {
    if (!fastify.websocketServer) return;
    const payload = JSON.stringify(simulation.tick(broadcastIntervalMs / 1000));

    fastify.websocketServer.clients.forEach((client) => {
      if (client.readyState === 1) {
        client.send(payload);
      }
    });
  }

  fastify.addHook('onReady', async () => {
    broadcastTimer = setInterval(broadcastVehicleUpdates, broadcastIntervalMs);
  });

  fastify.addHook('onClose', async () => {
    if (broadcastTimer) {
      clearInterval(broadcastTimer);
      broadcastTimer = null;
    }
  });

  return fastify;
}

const start = async () => {
  const fastify = buildServer();
  try {
    const port = Number(process.env.PORT) || 3000;
    const host = process.env.HOST || '0.0.0.0';
    await fastify.listen({ port, host });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

if (require.main === module) {
  start();
}

module.exports = { buildServer, loadRoutes };
