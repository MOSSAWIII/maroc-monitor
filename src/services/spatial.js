// Zero-dependency Geodesic & Spatial Analysis Engine (Haversine, Point-in-Polygon, 50/150km Influence Rings)

const EARTH_R_KM = 6371.0088;
const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

export function distanceKm(c1, c2) {
  if (!Array.isArray(c1) || !Array.isArray(c2)) return Infinity;
  const [lng1, lat1] = c1;
  const [lng2, lat2] = c2;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_R_KM * Math.asin(Math.sqrt(a));
}

function pointInRing(pt, ring) {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInGeometry(pt, geom) {
  if (!pt || !geom) return false;
  if (geom.type === 'Polygon') {
    return pointInRing(pt, geom.coordinates[0]);
  }
  if (geom.type === 'MultiPolygon') {
    return geom.coordinates.some((poly) => pointInRing(pt, poly[0]));
  }
  return false;
}

// Generate a geodesic circle polygon feature at radiusKm around [lng, lat]
export function createGeodesicCircle(center, radiusKm, steps = 64) {
  const [lng, lat] = center;
  const latR = toRad(lat);
  const lngR = toRad(lng);
  const angDist = radiusKm / EARTH_R_KM;
  const coords = [];

  for (let i = 0; i <= steps; i++) {
    const brng = (2 * Math.PI * i) / steps;
    const lat2 = Math.asin(
      Math.sin(latR) * Math.cos(angDist) + Math.cos(latR) * Math.sin(angDist) * Math.cos(brng)
    );
    const lng2 =
      lngR +
      Math.atan2(
        Math.sin(brng) * Math.sin(angDist) * Math.cos(latR),
        Math.cos(angDist) - Math.sin(latR) * Math.sin(lat2)
      );
    coords.push([toDeg(lng2), toDeg(lat2)]);
  }

  return {
    type: 'Feature',
    properties: { radiusKm },
    geometry: { type: 'Polygon', coordinates: [coords] },
  };
}

export function buildInfluenceRingsGeo(center) {
  if (!Array.isArray(center) || center.length < 2) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: [
      createGeodesicCircle(center, 150),
      createGeodesicCircle(center, 50),
    ],
  };
}

export function computeNearestStrategicAssets(center, state) {
  if (!Array.isArray(center) || center.length < 2) return null;

  const findNearest = (list) => {
    let best = null;
    let bestD = Infinity;
    for (const item of list || []) {
      const d = distanceKm(center, item.coords);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best ? { item: best, km: Math.round(bestD) } : null;
  };

  const port = findNearest(state.staticData.maritime?.ports);
  const dam = findNearest(state.live.dams);
  const airport = findNearest(state.staticData.maritime?.airports);
  const gibraltarKm = Math.round(distanceKm(center, [-5.55, 35.93]));

  // Count all strategic assets within 150 km
  const pool = [
    ...(state.live.dams || []).map((x) => ({ ...x, kind: 'Dam' })),
    ...(state.staticData.water?.desalination || []).map((x) => ({ ...x, kind: 'Desal' })),
    ...(state.staticData.maritime?.ports || []).map((x) => ({ ...x, kind: 'Port' })),
    ...(state.staticData.energy?.solar || []).map((x) => ({ ...x, kind: 'Solar' })),
    ...(state.staticData.energy?.wind || []).map((x) => ({ ...x, kind: 'Wind' })),
    ...(state.staticData.industry?.hubs || []).map((x) => ({ ...x, kind: 'Hub' })),
    ...(state.staticData.hubs2030 || []).map((x) => ({ ...x, kind: '2030' })),
  ];
  const within150 = pool
    .map((x) => ({ ...x, km: Math.round(distanceKm(center, x.coords)) }))
    .filter((x) => x.km > 0 && x.km <= 150)
    .sort((a, b) => a.km - b.km);

  return { port, dam, airport, gibraltarKm, within150 };
}

export function getProvinceContainedAssets(provinceCode, state) {
  const feat = (state.staticData.provincesGeo?.features || []).find((f) => f.properties.code === provinceCode);
  if (!feat) return [];
  const pool = [
    ...(state.live.dams || []).map((x) => ({ name: x.name, meta: `${Math.round(x.fill ?? 0)}% · Dam`, coords: x.coords })),
    ...(state.staticData.water?.desalination || []).map((x) => ({ name: x.name, meta: `${x.capacity_m3_yr}M m³ · Desal`, coords: x.coords })),
    ...(state.staticData.maritime?.ports || []).map((x) => ({ name: x.name, meta: 'Port', coords: x.coords })),
    ...(state.staticData.energy?.solar || []).map((x) => ({ name: x.name, meta: `${x.capacity_mw} MW · Solar`, coords: x.coords })),
    ...(state.staticData.energy?.wind || []).map((x) => ({ name: x.name, meta: `${x.capacity_mw} MW · Wind`, coords: x.coords })),
    ...(state.staticData.industry?.hubs || []).map((x) => ({ name: x.name, meta: x.sector, coords: x.coords })),
    ...(state.staticData.maritime?.airports || []).map((x) => ({ name: x.name, meta: `${x.id} · Airport`, coords: x.coords })),
    ...(state.staticData.hubs2030 || []).map((x) => ({ name: x.name, meta: 'Vision 2030', coords: x.coords })),
  ];
  return pool.filter((item) => pointInGeometry(item.coords, feat.geometry));
}
