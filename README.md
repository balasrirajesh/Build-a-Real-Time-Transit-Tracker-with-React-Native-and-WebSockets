# Real-Time Transit Tracker

A real-time mobile transit tracking application built with **React Native** (`react-native-maps`, `@gorhom/bottom-sheet`, `react-native-reanimated`) and a **Fastify** WebSocket backend (`@fastify/websocket`, `ws`) packaged with **Docker**.

## Architecture

```text
React Native Client (packages/client)
  ├── GET /routes      ──▶ Fastify Backend (packages/server)
  │                          ├── GeoJSON LineString routes (routes/*.geojson)
  └── WS  /ws          ◀──   └── 3s Haversine Polyline Vehicle Simulation
```

- **Backend (`packages/server`)**:
  - `GET /health` — healthcheck endpoint returning `{ "status": "ok" }`.
  - `GET /routes` — serves static GeoJSON `Feature` (`LineString`) transit routes from `packages/server/routes/`.
  - `WS /ws` — broadcasts simulated vehicle position updates every 3 seconds (`vehicle_id`, `route_id`, `position`, `speed`, `timestamp`).
- **Frontend (`packages/client`)**:
  - Renders routes on `<MapView>` using `<Polyline>` (`data-testid="polyline-route-[route_id]"`).
  - Smoothly animates vehicle markers (`data-testid="vehicle-marker-[vehicle_id]"`) between updates using React Native's `Animated` API.
  - Manages WebSocket reconnection with exponential backoff (`window.getReconnectDelay`, capped at `30000ms`).
  - Opens a `@gorhom/bottom-sheet` detail drawer (`data-testid="vehicle-detail-sheet"`) on marker tap with live speed, timestamp, and Haversine ETA (`window.calculateETA`).

---

## Project Structure

```text
.
├── docker-compose.yml
├── package.json
├── README.md
└── packages/
    ├── server/
    │   ├── Dockerfile
    │   ├── package.json
    │   ├── routes/
    │   │   ├── route-A.geojson
    │   │   └── route-B.geojson
    │   ├── src/
    │   │   ├── server.js
    │   │   └── simulation.js
    │   └── tests/
    │       └── server.test.js
    └── client/
        ├── App.js
        ├── index.js
        ├── package.json
        ├── jest.config.js
        ├── jest.setup.js
        ├── __tests__/
        │   └── App.test.js
        └── src/
            ├── config.js
            ├── components/
            │   ├── AnimatedVehicleMarker.js
            │   └── VehicleDetailSheet.js
            ├── hooks/
            │   └── useWebSocket.js
            └── utils/
                └── geo.js
```

---

## Getting Started

### 1. Run Backend with Docker (Recommended)

From the repository root:

```bash
docker compose up --build -d
```

*(Or `docker-compose up --build -d` depending on your Docker installation.)*

Check health status:

```bash
docker ps
curl http://localhost:3000/health
curl http://localhost:3000/routes
```

### 2. Run Backend Locally (Without Docker)

```bash
cd packages/server
npm install
npm start
```

### 3. Run the React Native Client

```bash
cd packages/client
npm install
npm start
```

In a separate terminal:
- **Android**: `npm run android` (connects to `10.0.2.2:3000`)
- **iOS**: `cd ios && pod install && cd .. && npm run ios` (connects to `localhost:3000`)

> **Note:** The map uses OpenStreetMap `<UrlTile>` layers by default so no Google Maps API key is required for local development. Native `android/` and `ios/` directories can be generated via `npx @react-native-community/cli init` if building native binaries directly.

---

## Running Automated Tests

Run backend tests (`node --test`):

```bash
npm run server:test
```

Run React Native client Jest tests:

```bash
npm run client:test
```

Run both suites from the root:

```bash
npm test
```
