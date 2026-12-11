const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm([lon1, lat1], [lon2, lat2]) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function buildRouteTrack(routeFeature) {
  const coords = routeFeature.geometry.coordinates;
  const cumulativeDistances = [0];

  for (let i = 1; i < coords.length; i++) {
    const segLen = haversineKm(coords[i - 1], coords[i]);
    cumulativeDistances.push(cumulativeDistances[i - 1] + segLen);
  }

  return {
    routeId: routeFeature.properties.route_id,
    coords,
    cumulativeDistances,
    totalLengthKm: cumulativeDistances[cumulativeDistances.length - 1],
  };
}

function interpolatePosition(track, distanceKm) {
  const { coords, cumulativeDistances, totalLengthKm } = track;
  if (totalLengthKm === 0) return coords[0];

  const wrapped = ((distanceKm % totalLengthKm) + totalLengthKm) % totalLengthKm;

  for (let i = 0; i < cumulativeDistances.length - 1; i++) {
    const startDist = cumulativeDistances[i];
    const endDist = cumulativeDistances[i + 1];

    if (wrapped >= startDist && wrapped <= endDist) {
      const segLen = endDist - startDist;
      const t = segLen === 0 ? 0 : (wrapped - startDist) / segLen;
      const [lon1, lat1] = coords[i];
      const [lon2, lat2] = coords[i + 1];
      return [
        Number((lon1 + (lon2 - lon1) * t).toFixed(6)),
        Number((lat1 + (lat2 - lat1) * t).toFixed(6)),
      ];
    }
  }

  return coords[coords.length - 1];
}

function createSimulation(routes) {
  const tracks = new Map();
  routes.forEach((route) => {
    const track = buildRouteTrack(route);
    tracks.set(track.routeId, track);
  });

  // Seed initial vehicles spaced along the routes
  const vehicles = [
    { id: 'v1', routeId: 'A1', speed: 45, distanceKm: 0 },
    { id: 'v2', routeId: 'A1', speed: 38, distanceKm: 1.5 },
    { id: 'v3', routeId: 'B2', speed: 42, distanceKm: 0.2 },
    { id: 'v4', routeId: 'B2', speed: 50, distanceKm: 2.0 },
  ];

  function tick(elapsedSeconds = 3) {
    const timestamp = new Date().toISOString();

    return vehicles
      .filter((v) => tracks.has(v.routeId))
      .map((v) => {
        const track = tracks.get(v.routeId);
        v.distanceKm += (v.speed / 3600) * elapsedSeconds;
        const position = interpolatePosition(track, v.distanceKm);

        return {
          vehicle_id: v.id,
          route_id: v.routeId,
          position,
          speed: v.speed,
          timestamp,
        };
      });
  }

  return { tick };
}

module.exports = { createSimulation, haversineKm };