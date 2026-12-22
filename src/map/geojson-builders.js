import { pickName } from '../i18n/index.js';

function pt(coords, props) {
  return { type: 'Feature', geometry: { type: 'Point', coordinates: coords }, properties: props };
}

function line(coords, props) {
  return { type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: props };
}

function fc(features) {
  return { type: 'FeatureCollection', features };
}

export function buildEnrichedAdminGeo(state, level = 'regions') {
  const src = level === 'provinces' ? state.staticData.provincesGeo : state.staticData.regionsGeo;
  if (!src) return fc([]);
  const metaMap = new Map((state.staticData.regionsMeta || []).map((r) => [r.code, r]));

  return fc(
    src.features.map((f) => {
      const code = f.properties.code || '';
      const regCode = code.slice(0, 5); // MA-01 from MA-01 or MA-01-051
      const regMeta = metaMap.get(regCode);
      const w = state.live.weather?.[regCode];
      const d = state.live.dust?.[regCode];
      return {
        ...f,
        properties: {
          ...f.properties,
          regCode,
          population: regMeta?.population ?? 0,
          density: regMeta?.density ?? 0,
          temp: w?.temperature_2m ?? null,
          dust: d?.dust ?? null,
        },
      };
    })
  );
}

export function buildAllLayerGeoJSON(state) {
  const s = state.staticData;
  const l = state.live;

  const dams = fc((l.dams || []).map((d) => pt(d.coords, {
    id: d.id,
    type: 'dam',
    name: pickName(d.name),
    fill: d.fill ?? -1,
    prevFill: d.prevFill ?? -1,
    volume: d.volume ?? 0,
    basin: d.basin,
    date: d.date,
    region: d.region,
  })));

  const desalination = fc((s.water?.desalination || []).map((p) => pt(p.coords, {
    id: p.id,
    type: 'desalination',
    name: pickName(p.name),
    capacity: p.capacity_m3_yr,
    status: p.status,
    region: p.region,
  })));

  const waterTransfers = fc((s.water?.waterTransfers || []).map((t) => line(t.coords, {
    id: t.id,
    type: 'waterTransfer',
    name: pickName(t.name),
    status: t.status,
  })));

  const quakes = fc((l.quakes || []).map((q) => pt(q.coords, {
    id: q.id,
    type: 'quake',
    name: q.place || 'Seismic Event',
    mag: q.mag ?? 2.5,
    depth: q.depth ?? 10,
    time: q.time,
  })));

  const eonet = fc((l.eonet || []).map((ev) => pt(ev.coords, {
    id: ev.id,
    type: 'eonet',
    name: ev.title,
    category: ev.category,
    date: ev.date,
  })));

  const solar = fc((s.energy?.solar || []).map((p) => pt(p.coords, {
    id: p.id,
    type: 'solar',
    name: pickName(p.name),
    mw: p.capacity_mw,
    status: p.status,
    region: p.region,
  })));

  const wind = fc((s.energy?.wind || []).map((p) => pt(p.coords, {
    id: p.id,
    type: 'wind',
    name: pickName(p.name),
    mw: p.capacity_mw,
    status: p.status,
    region: p.region,
  })));

  const pipelines = fc([
    ...(s.energy?.pipelines || []).map((p) => line(p.coords, { id: p.id, type: 'pipeline', name: pickName(p.name), status: p.status, kind: 'energy' })),
    ...(s.industry?.slurryPipeline || []).map((p) => line(p.coords, { id: p.id, type: 'pipeline', name: pickName(p.name), status: p.status, kind: 'slurry' })),
  ]);

  const mining = fc([
    ...(s.industry?.mining || []).map((m) => pt(m.coords, { id: m.id, type: 'mining', name: pickName(m.name), sub: m.type, region: m.region })),
    ...(s.energy?.hydrogenZones || []).map((h) => pt(h.coords, { id: h.id, type: 'hydrogen', name: pickName(h.name), sub: h.note, region: h.region })),
  ]);

  const industry = fc((s.industry?.hubs || []).map((h) => pt(h.coords, {
    id: h.id,
    type: 'industry',
    name: pickName(h.name),
    sector: h.sector,
    region: h.region,
  })));

  const ports = fc([
    ...(s.maritime?.ports || []).map((p) => {
      const m = l.marine?.[p.id];
      return pt(p.coords, {
        id: p.id,
        type: 'port',
        name: pickName(p.name),
        role: p.role,
        wave: m?.wave_height ?? -1,
        sst: m?.sea_surface_temperature ?? null,
        region: p.region,
      });
    }),
    ...(s.maritime?.chokepoint ? [pt(s.maritime.chokepoint.coords, {
      id: s.maritime.chokepoint.id,
      type: 'chokepoint',
      name: pickName(s.maritime.chokepoint.name),
      role: s.maritime.chokepoint.note,
      wave: l.marine?.['port-tangermed']?.wave_height ?? -1,
      region: 'MA-01',
    })] : []),
  ]);

  const rail = fc([
    ...(s.maritime?.rail || []).map((r) => line(r.coords, { id: r.id, type: 'rail', name: pickName(r.name), status: r.status, kind: r.id === 'hsr-alboraq' ? 'hsr' : 'planned' })),
    ...(s.maritime?.expressway || []).map((e) => line(e.coords, { id: e.id, type: 'expressway', name: pickName(e.name), status: e.status, kind: 'expressway' })),
  ]);

  const airports = fc((s.maritime?.airports || []).map((a) => pt(a.coords, {
    id: a.id,
    type: 'airport',
    code: a.id,
    name: pickName(a.name),
    region: a.region,
  })));

  const flights = fc((l.flights || []).map((fl) => pt(fl.coords, {
    id: fl.icao24,
    type: 'flight',
    name: fl.callsign || fl.icao24,
    origin: fl.origin || 'Unknown',
    altitude: fl.altitude_m ?? 0,
    velocity: fl.velocity_ms ?? 0,
    heading: fl.heading ?? 0,
  })));

  const cables = fc((s.digital?.cables || []).map((c) => line(c.coords, {
    id: c.id,
    type: 'cable',
    name: pickName(c.name),
  })));

  const cableNodes = fc([
    ...(s.digital?.landings || []).map((c) => pt(c.coords, { id: c.id, type: 'landing', name: pickName(c.name), sub: c.cables.join(', '), region: c.region })),
    ...(s.digital?.compute || []).map((c) => pt(c.coords, { id: c.id, type: 'compute', name: pickName(c.name), sub: c.note, region: c.region })),
  ]);

  const hubs2030 = fc((s.hubs2030 || []).map((h) => pt(h.coords, {
    id: h.id,
    type: 'hub2030',
    name: pickName(h.name),
    capacity: h.capacity,
    status: h.status,
    region: h.region,
  })));

  const newsGeo = fc((l.news || []).filter((n) => Array.isArray(n.coords)).map((n, idx) => pt(n.coords, {
    id: `news-${idx}`,
    type: 'news',
    name: n.title,
    source: n.source,
    topic: n.topic || 'general',
    place: n.place || '',
    link: n.link,
    pubDate: n.pubDate || '',
    region: n.region || null,
  })));

  const agri = fc((s.agri?.ormva || []).map((o) => {
    const sm = l.agriSoil?.[o.id];
    return pt(o.coords, {
      id: o.id,
      type: 'agri',
      name: pickName(o.name),
      sub: `${o.crops} (${(o.area_ha / 1000).toFixed(0)}k ha)`,
      soilMoisture: sm?.soilMoisture ?? null,
      et0: sm?.et0 ?? null,
      rain3d: sm?.rain3d ?? null,
      region: o.region,
    });
  }));

  const snowpack = fc((s.agri?.snowPeaks || []).map((p) => {
    const sp = l.snowpack?.[p.id];
    return pt(p.coords, {
      id: p.id,
      type: 'snowpack',
      name: pickName(p.name),
      sub: `${p.range} · Feeds ${p.feeds}`,
      snowDepthCm: sp?.snowDepthCm ?? 0,
      snowfall3dCm: sp?.snowfall3dCm ?? 0,
      temp: sp?.temp ?? null,
      region: p.region,
    });
  }));

  const fires = fc((l.fires || []).map((f) => pt(f.coords, {
    id: f.id,
    type: 'fire',
    name: f.title,
    sub: f.date ? f.date.slice(0, 10) : 'Active Wildfire',
  })));

  const fisheries = fc((s.blueCyber?.fishingPorts || []).map((p) => pt(p.coords, {
    id: p.id,
    type: 'fisheries',
    name: pickName(p.name),
    role: p.role,
    region: p.region,
  })));

  const ferries = fc((s.blueCyber?.ferries || []).map((f) => line(f.coords, {
    id: f.id,
    type: 'ferry',
    name: pickName(f.name),
  })));

  const datacenters = fc((s.blueCyber?.datacenters || []).map((d) => pt(d.coords, {
    id: d.id,
    type: 'datacenter',
    name: pickName(d.name),
    sub: `${d.tier} · ${d.role}`,
    region: d.region,
  })));

  const health = fc((s.social?.hospitals || []).map((h) => pt(h.coords, {
    id: h.id,
    type: 'health',
    name: pickName(h.name),
    sub: `${h.beds} beds · ${h.kind}`,
    region: h.region,
  })));

  const borders = fc([
    ...(s.social?.borders || []).map((b) => pt(b.coords, { id: b.id, type: 'border', name: pickName(b.name), sub: b.role, region: b.region })),
    ...(s.social?.unesco || []).map((u) => pt(u.coords, { id: u.id, type: 'unesco', name: pickName(u.name), sub: u.role, region: u.region })),
  ]);

  const motorways = fc((s.social?.motorways || []).map((m) => line(m.coords, {
    id: m.id,
    type: 'motorway',
    name: pickName(m.name),
  })));

  const gdelt = fc((l.gdelt || []).map((g) => pt(g.coords, {
    id: g.id,
    type: 'gdelt',
    name: g.name,
    sub: `GDELT 72h · ${g.count} mention(s)`,
  })));

  return {
    dams, desalination, waterTransfers, quakes, eonet,
    solar, wind, pipelines, mining, industry,
    ports, rail, airports, flights, cables, cableNodes, hubs2030, newsGeo,
    agri, snowpack, fires, fisheries, ferries, datacenters, health, borders, motorways, gdelt,
  };
}
