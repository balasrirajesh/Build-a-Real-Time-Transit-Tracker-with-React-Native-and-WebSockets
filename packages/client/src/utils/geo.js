const EARTH_RADIUS_KM = 6371;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates great-circle distance in kilometers between two lat/lon coordinates.
 */
export function haversineDistanceKm(posA, posB) {
  const dLat = toRadians(posB.latitude - posA.latitude);
  const dLon = toRadians(posB.longitude - posA.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(posA.latitude)) *
      Math.cos(toRadians(posB.latitude)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Computes estimated time of arrival in minutes using Haversine distance and speed.
 */
export function calculateETA({ currentPosition, nextStopPosition, speedKmh }) {
  if (!speedKmh || speedKmh <= 0) {
    return Infinity;
  }

  const distanceKm = haversineDistanceKm(currentPosition, nextStopPosition);
  return (distanceKm / speedKmh) * 60;
}

/**
 * Finds the nearest stop on the vehicle's route to estimate the next stop ETA.
 */
export function findNextStop(vehicle, routes) {
  if (!vehicle || !Array.isArray(routes)) {
    return null;
  }

  const route = routes.find((r) => r.properties?.route_id === vehicle.route_id);
  if (!route) {
    return null;
  }

  const currentPosition = {
    latitude: vehicle.position[1],
    longitude: vehicle.position[0],
  };

  const stops = route.properties?.stops;
  if (Array.isArray(stops) && stops.length > 0) {
    let closest = stops[0];
    let minDistance = Infinity;

    for (const stop of stops) {
      const coord = {
        latitude: stop.coordinate[1],
        longitude: stop.coordinate[0],
      };
      const dist = haversineDistanceKm(currentPosition, coord);
      if (dist > 0.02 && dist < minDistance) {
        minDistance = dist;
        closest = stop;
      }
    }

    return {
      name: closest.name,
      coordinate: {
        latitude: closest.coordinate[1],
        longitude: closest.coordinate[0],
      },
    };
  }

  const coords = route.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length === 0) {
    return null;
  }

  const lastCoord = coords[coords.length - 1];
  return {
    name: `Route ${vehicle.route_id} Terminal`,
    coordinate: {
      latitude: lastCoord[1],
      longitude: lastCoord[0],
    },
  };
}

export function registerGeoGlobals() {
  if (typeof window !== 'undefined') {
    window.calculateETA = calculateETA;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.calculateETA = calculateETA;
  }
}

registerGeoGlobals();
