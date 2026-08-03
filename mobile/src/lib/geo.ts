import type { Coordinate } from "@/types";

const EARTH_RADIUS_METERS = 6_371_000;
const SCALE = 1_000_000;

export function normalizePosition(position: Coordinate): Coordinate {
  return {
    latitude: Math.round(position.latitude * SCALE) / SCALE,
    longitude: Math.round(position.longitude * SCALE) / SCALE
  };
}

export function movePositionMeters(
  position: Coordinate,
  northMeters: number,
  eastMeters: number
): Coordinate {
  const latitudeRadians = (position.latitude * Math.PI) / 180;
  const latitude = position.latitude + ((northMeters / EARTH_RADIUS_METERS) * 180) / Math.PI;
  const longitudeScale = Math.max(Math.abs(Math.cos(latitudeRadians)), 0.000001);
  const longitudeDelta = ((eastMeters / (EARTH_RADIUS_METERS * longitudeScale)) * 180) / Math.PI;
  return {
    latitude: Math.max(-90, Math.min(90, latitude)),
    longitude: ((position.longitude + longitudeDelta + 540) % 360) - 180
  };
}

export function distanceMeters(a: Coordinate, b: Coordinate) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const latitudeDelta = radians(b.latitude - a.latitude);
  const longitudeDelta = radians(b.longitude - a.longitude);
  const value =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(value));
}
