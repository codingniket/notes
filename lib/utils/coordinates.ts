// Keeps map movement and persisted coordinate precision consistent.

const EARTH_RADIUS_METERS = 6_371_000;
export const COORDINATE_DECIMAL_PLACES = 6;
const COORDINATE_SCALE = 10 ** COORDINATE_DECIMAL_PLACES;

export type Coordinate = { latitude: number; longitude: number };

export function normalizeCoordinate(value: number) {
  return Math.round((value + Number.EPSILON) * COORDINATE_SCALE) / COORDINATE_SCALE;
}

export function normalizePosition(position: Coordinate): Coordinate {
  return {
    latitude: normalizeCoordinate(position.latitude),
    longitude: normalizeCoordinate(position.longitude)
  };
}

export function coordinatesMatch(a: Coordinate, b: Coordinate) {
  const first = normalizePosition(a);
  const second = normalizePosition(b);
  return first.latitude === second.latitude && first.longitude === second.longitude;
}

/** Moves a coordinate by local north/east distances while accounting for latitude. */
export function movePositionMeters(position: Coordinate, northMeters: number, eastMeters: number): Coordinate {
  const latitudeRadians = (position.latitude * Math.PI) / 180;
  const latitudeDelta = (northMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const longitudeScale = Math.max(Math.abs(Math.cos(latitudeRadians)), 0.000001);
  const longitudeDelta = (eastMeters / (EARTH_RADIUS_METERS * longitudeScale)) * (180 / Math.PI);
  const latitude = Math.max(-90, Math.min(90, position.latitude + latitudeDelta));
  const longitude = ((position.longitude + longitudeDelta + 540) % 360) - 180;
  return { latitude, longitude };
}
