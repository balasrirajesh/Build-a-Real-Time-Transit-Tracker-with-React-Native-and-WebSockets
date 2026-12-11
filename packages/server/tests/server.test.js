const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const WebSocket = require('ws');
const { buildServer } = require('../src/server');
const { createSimulation, haversineKm } = require('../src/simulation');

describe('Fastify Transit Tracker Backend', () => {
  let app;
  let baseUrl;
  let wsUrl;

  before(async () => {
    app = buildServer({ logger: false, broadcastIntervalMs: 3000 });
    const address = await app.listen({ port: 0, host: '127.0.0.1' });
    baseUrl = address;
    wsUrl = address.replace('http://', 'ws://') + '/ws';
  });

  after(async () => {
    await app.close();
  });

  it('GET /health returns 200 and { status: "ok" }', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { status: 'ok' });
  });

  it('GET /routes returns at least two valid GeoJSON LineString Features', async () => {
    const res = await fetch(`${baseUrl}/routes`);
    assert.equal(res.status, 200);
    const routes = await res.json();

    assert.ok(Array.isArray(routes));
    assert.ok(routes.length >= 2);

    for (const route of routes) {
      assert.equal(route.type, 'Feature');
      assert.equal(typeof route.properties?.route_id, 'string');
      assert.equal(route.geometry?.type, 'LineString');
      assert.ok(Array.isArray(route.geometry.coordinates));
      assert.ok(route.geometry.coordinates.length >= 2);
      for (const coord of route.geometry.coordinates) {
        assert.equal(coord.length, 2);
        assert.equal(typeof coord[0], 'number');
        assert.equal(typeof coord[1], 'number');
      }
    }
  });

  it('WS /ws accepts connections and broadcasts vehicle positions within ~3s', async () => {
    const message = await new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const timeout = setTimeout(() => {
        ws.terminate();
        reject(new Error('Timed out waiting for WebSocket vehicle broadcast'));
      }, 4500);

      ws.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      ws.on('message', (data) => {
        clearTimeout(timeout);
        ws.close();
        resolve(JSON.parse(data.toString()));
      });
    });

    assert.ok(Array.isArray(message));
    assert.ok(message.length >= 1);

    for (const vehicle of message) {
      assert.equal(typeof vehicle.vehicle_id, 'string');
      assert.equal(typeof vehicle.route_id, 'string');
      assert.ok(Array.isArray(vehicle.position));
      assert.equal(vehicle.position.length, 2);
      assert.equal(typeof vehicle.position[0], 'number');
      assert.equal(typeof vehicle.position[1], 'number');
      assert.equal(typeof vehicle.speed, 'number');
      assert.equal(typeof vehicle.timestamp, 'string');
      assert.ok(!Number.isNaN(Date.parse(vehicle.timestamp)));
    }
  });

  it('simulation advances vehicles smoothly along routes', () => {
    assert.ok(haversineKm([-74.006, 40.7128], [-74.0018, 40.7189]) > 0);
    const routes = [
      {
        type: 'Feature',
        properties: { route_id: 'A1' },
        geometry: {
          type: 'LineString',
          coordinates: [
            [-74.006, 40.7128],
            [-74.0018, 40.7189],
            [-74.006, 40.7128],
          ],
        },
      },
    ];
    const sim = createSimulation(routes);
    const t1 = sim.tick(3);
    const t2 = sim.tick(3);
    assert.equal(t1.length, 2);
    assert.notDeepEqual(t1[0].position, t2[0].position);
  });
});
