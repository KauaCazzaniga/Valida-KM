const axios = require('axios');

const GOOGLE_ROUTES_API_KEY = process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
const ROUTES_API_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';

function buildWaypoint({ placeId, address, lat, lng }) {
  if (placeId) {
    return { placeId };
  }
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { location: { latLng: { latitude: lat, longitude: lng } } };
  }
  if (address) {
    return { address };
  }
  throw new Error('Waypoint invalido: informe placeId, address ou lat/lng.');
}

function parseDurationSeconds(duration) {
  if (typeof duration !== 'string') return 0;
  const match = duration.match(/^\s*(\d+(?:\.\d+)?)s\s*$/);
  return match ? Number(match[1]) : 0;
}

/**
 * Calcula a distancia em KM entre dois pontos via rota real (carro)
 */
async function calculateRoute(origin, destination) {
  if (!GOOGLE_ROUTES_API_KEY) {
    throw new Error('GOOGLE_ROUTES_API_KEY nao configurada.');
  }

  try {
    const response = await axios.post(
      ROUTES_API_URL,
      {
        origin: buildWaypoint(origin),
        destination: buildWaypoint(destination),
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE',
        regionCode: 'BR',
        languageCode: 'pt-BR',
        units: 'METRIC'
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_ROUTES_API_KEY,
          'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration,routes.legs.startLocation,routes.legs.endLocation'
        }
      }
    );

    const route = response.data.routes?.[0];
    if (!route) {
      throw new Error('Rota nao encontrada.');
    }

    const distanceMeters = route.distanceMeters;
    const durationSeconds = parseDurationSeconds(route.duration);
    const leg = route.legs?.[0];
    const startLatLng = leg?.startLocation?.latLng;
    const endLatLng = leg?.endLocation?.latLng;

    return {
      distanceKm: parseFloat((distanceMeters / 1000).toFixed(2)),
      durationMin: Math.round(durationSeconds / 60),
      startLatLng,
      endLatLng
    };
  } catch (error) {
    const message = error.response?.data?.error?.message || error.message;
    throw new Error(`Erro ao calcular rota: ${message}`);
  }
}

/**
 * Fluxo completo: calcula rota e retorna dados normalizados
 */
async function validateRoute({ originAddress, destinationAddress, originPlaceId, destinationPlaceId }) {
  const route = await calculateRoute(
    { placeId: originPlaceId, address: originAddress },
    { placeId: destinationPlaceId, address: destinationAddress }
  );

  return {
    origin: {
      address: originAddress,
      placeId: originPlaceId || null,
      coordinates: route.startLatLng
        ? { lat: route.startLatLng.latitude, lng: route.startLatLng.longitude }
        : null
    },
    destination: {
      address: destinationAddress,
      placeId: destinationPlaceId || null,
      coordinates: route.endLatLng
        ? { lat: route.endLatLng.latitude, lng: route.endLatLng.longitude }
        : null
    },
    distanceKm: route.distanceKm,
    durationMin: route.durationMin
  };
}

module.exports = { calculateRoute, validateRoute };
