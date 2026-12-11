// Qibla geometry. Kaaba coordinates (Masjid al-Haram, Makkah): 21.4225 N, 39.8262 E.
export const KAABA = { latitude: 21.4225, longitude: 39.8262 };
const R2D = 180 / Math.PI, D2R = Math.PI / 180;

/** Initial great-circle bearing from a point to the Kaaba, degrees clockwise from true north (0-360). */
export function qiblaBearing(latitude, longitude) {
  const φ1 = latitude * D2R, φ2 = KAABA.latitude * D2R, Δλ = (KAABA.longitude - longitude) * D2R;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (Math.atan2(y, x) * R2D + 360) % 360;
}

/** Great-circle distance to the Kaaba in kilometres (haversine, mean Earth radius 6371 km). */
export function distanceToKaabaKm(latitude, longitude) {
  const φ1 = latitude * D2R, φ2 = KAABA.latitude * D2R;
  const Δφ = φ2 - φ1, Δλ = (KAABA.longitude - longitude) * D2R;
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/** Signed smallest difference (-180..180) of the Qibla relative to the device heading. 0 = facing Qibla. */
export function relativeQibla(bearing, heading) {
  return ((bearing - heading + 540) % 360) - 180;
}

/** Read a compass heading from a DeviceOrientationEvent. Returns null when the event has no usable heading. */
export function headingFromEvent(e) {
  if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
    return { heading: e.webkitCompassHeading, absolute: true, source: 'webkitCompassHeading' };
  }
  if (typeof e.alpha === 'number' && e.absolute === true) {
    return { heading: (360 - e.alpha) % 360, absolute: true, source: 'absolute alpha' };
  }
  return null; // relative alpha has an arbitrary zero: never present it as a compass
}
