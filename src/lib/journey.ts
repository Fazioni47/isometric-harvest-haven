export interface RegionPoint { latitude: number; longitude: number }

// Coarse animation destination only. Never retain or display precise coordinates.
export function approximateRegion(latitude: number, longitude: number): RegionPoint {
  return {
    latitude: Math.max(-85, Math.min(85, Math.round(latitude / 5) * 5)),
    longitude: Math.max(-180, Math.min(180, Math.round(longitude / 5) * 5)),
  };
}

export function projectGlobe(point: RegionPoint, center: RegionPoint) {
  const rad = Math.PI / 180;
  const lat = point.latitude * rad;
  const c = center.latitude * rad;
  const lon = (point.longitude - center.longitude) * rad;
  const x = Math.cos(lat) * Math.sin(lon);
  const y = Math.cos(c) * Math.sin(lat) - Math.sin(c) * Math.cos(lat) * Math.cos(lon);
  const depth = Math.sin(c) * Math.sin(lat) + Math.cos(c) * Math.cos(lat) * Math.cos(lon);
  // Hidden coastline points sit on the horizon, not on the visible hemisphere.
  const length = Math.hypot(x, y) || 1;
  const factor = depth < 0 ? 1 / length : 1;
  return { x: 250 + x * factor * 185, y: 250 - y * factor * 185, visible: depth >= 0 };
}
