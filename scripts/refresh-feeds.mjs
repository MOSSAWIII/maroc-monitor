import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const OUT_LIVE = path.join(DATA_DIR, 'live-feeds.json');
const OUT_HISTORY = path.join(DATA_DIR, 'history.json');
const OUT_MACRO = path.join(DATA_DIR, 'macro-wb.json');

const RSS_SOURCES = [
  { name: 'Hespress FR', url: 'https://fr.hespress.com/feed' },
  { name: 'Medias24', url: 'https://medias24.com/feed/' },
  { name: 'MAP Express', url: 'https://www.mapexpress.ma/feed/' },
];

// Moroccan city/region gazetteer for automatic news geolocation
const PLACE_GAZETTEER = [
  { rx: /\b(tanger|tangier|tanger[- ]med|طنجة)\b/i, place: 'Tangier', region: 'MA-01', coords: [-5.834, 35.759] },
  { rx: /\b(tétouan|tetouan|al hoceima|hoceima|تطوان|الحسيمة)\b/i, place: 'Tetouan / Rif', region: 'MA-01', coords: [-5.368, 35.578] },
  { rx: /\b(nador|oujda|oriental|berkane|الناظور|وجدة)\b/i, place: 'Nador / Oriental', region: 'MA-02', coords: [-2.933, 35.168] },
  { rx: /\b(fès|fes|fez|meknès|meknes|taza|فاس|مكناس)\b/i, place: 'Fez-Meknes', region: 'MA-03', coords: [-5.000, 34.033] },
  { rx: /\b(rabat|salé|sale|kénitra|kenitra|الرباط|سلا|القنيطرة)\b/i, place: 'Rabat-Kenitra', region: 'MA-04', coords: [-6.849, 34.021] },
  { rx: /\b(béni mellal|beni mellal|khouribga|khénifra|خريبكة|بني ملال)\b/i, place: 'Khouribga / Beni Mellal', region: 'MA-05', coords: [-6.906, 32.881] },
  { rx: /\b(casablanca|casa|el jadida|jorf lasfar|mohammedia|settat|الدار البيضاء)\b/i, place: 'Casablanca-Settat', region: 'MA-06', coords: [-7.590, 33.573] },
  { rx: /\b(marrakech|safi|essaouira|benguerir|haouz|مراكش|آسفي)\b/i, place: 'Marrakech-Safi', region: 'MA-07', coords: [-7.981, 31.630] },
  { rx: /\b(ouarzazate|errachidia|midelt|zagora|drâa|draa|ورزازات|الرشيدية)\b/i, place: 'Ouarzazate / Draa', region: 'MA-08', coords: [-6.893, 30.918] },
  { rx: /\b(agadir|souss|taroudant|tiznit|أكادير|سوس)\b/i, place: 'Agadir / Souss', region: 'MA-09', coords: [-9.598, 30.428] },
  { rx: /\b(guelmim|tan-tan|كلميم|طانطان)\b/i, place: 'Guelmim', region: 'MA-10', coords: [-10.057, 28.987] },
  { rx: /\b(laâyoune|laayoune|tarfaya|boujdour|العيون|طرفاية)\b/i, place: 'Laayoune', region: 'MA-11', coords: [-13.203, 27.154] },
  { rx: /\b(dakhla|guerguerat|الداخلة)\b/i, place: 'Dakhla', region: 'MA-12', coords: [-15.958, 23.685] },
];

const TOPIC_RULES = [
  { id: 'water', rx: /\b(eau|barrage|barrages|dessalement|pluie|sécheresse|hydrique|nappe|bassin|ماء|سد|تحلية)\b/i },
  { id: 'energy', rx: /\b(énergie|solaire|éolien|hydrogène|noor|gaz|électricité|carburant|masen|onee|طاقة|هيدروجين)\b/i },
  { id: 'maritime', rx: /\b(port|tanger[- ]med|maritime|navire|pêche|export|détroit|gibraltar|aérien|ram|aéroport|ميناء)\b/i },
  { id: '2030', rx: /\b(2030|mondial|stade|lgv|al boraq|oncf|can 2025|infrastructure|مونديال|البراق)\b/i },
  { id: 'economy', rx: /\b(pib|bam|bank al[- ]maghrib|inflation|bourse|masi|ocp|investiss|banque|budget|dirham|econom|اقتصاد)\b/i },
  { id: 'climate', rx: /\b(météo|climat|séisme|incendie|tempête|chergui|canicule|neige|inondation|مناخ|زلزال)\b/i },
];

function classifyTopic(text) {
  for (const r of TOPIC_RULES) {
    if (r.rx.test(text)) return r.id;
  }
  return 'general';
}

function geolocateText(text) {
  for (const g of PLACE_GAZETTEER) {
    if (g.rx.test(text)) return { place: g.place, region: g.region, coords: g.coords };
  }
  return null;
}

function decodeXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&#8217;/g, '’')
    .replace(/&#8211;/g, '–')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function parseRss(xml, sourceName) {
  const items = [];
  const matches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const block of matches.slice(0, 10)) {
    const title = decodeXml((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = decodeXml((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const pubDate = decodeXml((block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    const desc = decodeXml((block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '');
    if (title && link.startsWith('https://')) {
      const combined = `${title} ${desc}`;
      const geo = geolocateText(combined);
      items.push({
        title,
        link,
        pubDate,
        source: sourceName,
        topic: classifyTopic(combined),
        place: geo?.place || null,
        region: geo?.region || null,
        coords: geo?.coords || null,
      });
    }
  }
  return items;
}

async function fetchWithTimeout(url, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'MarocMonitor-FeedBot/2.0 (+https://mossawiii.github.io/maroc-monitor/)' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function collectNews() {
  const all = [];
  for (const src of RSS_SOURCES) {
    try {
      const res = await fetchWithTimeout(src.url);
      const xml = await res.text();
      const parsed = parseRss(xml, src.name);
      console.log(`RSS OK  | ${src.name}: ${parsed.length} items (${parsed.filter((p) => p.coords).length} geolocated)`);
      all.push(...parsed);
    } catch (err) {
      console.log(`RSS ERR | ${src.name}: ${err.message}`);
    }
  }
  return all
    .sort((a, b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0))
    .slice(0, 24);
}

async function collectAirspace() {
  try {
    const res = await fetchWithTimeout(
      'https://opensky-network.org/api/states/all?lamin=21.0&lomin=-17.0&lamax=36.2&lomax=-1.0',
      12000
    );
    const json = await res.json();
    const states = (json.states || [])
      .filter((s) => typeof s[5] === 'number' && typeof s[6] === 'number' && !s[8])
      .slice(0, 60)
      .map((s) => ({
        icao24: s[0],
        callsign: (s[1] || '').trim() || s[0],
        origin: s[2] || '',
        coords: [Number(s[5].toFixed(3)), Number(s[6].toFixed(3))],
        altitude_m: Math.round(s[7] || 0),
        velocity_ms: Math.round(s[9] || 0),
        heading: Math.round(s[10] || 0),
      }));
    console.log(`OPENSKY | ${states.length} airborne aircraft`);
    return states;
  } catch (err) {
    console.log(`OPENSKY ERR | ${err.message}`);
    return [];
  }
}

async function collectDailySnapshot(flightsCount) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = { date: today, avgDamFill: null, peakDust: null, eurMad: null, usdMad: null, flights: flightsCount };

  try {
    const dams = await fetchWithTimeout('https://moroccoapi.dev/api/v1/dams').then((r) => r.json());
    const fills = (dams.data || []).map((d) => d.latest_level?.filling_rate_pct).filter((v) => typeof v === 'number');
    if (fills.length) entry.avgDamFill = Number((fills.reduce((a, b) => a + b, 0) / fills.length).toFixed(1));
  } catch {}

  try {
    const fx = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD').then((r) => r.json());
    if (fx.rates?.MAD) {
      entry.usdMad = Number(fx.rates.MAD.toFixed(2));
      if (fx.rates.EUR) entry.eurMad = Number((fx.rates.MAD / fx.rates.EUR).toFixed(2));
    }
  } catch {}

  try {
    const dust = await fetchWithTimeout('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=33.57,30.93,27.15,23.68&longitude=-7.59,-6.91,-13.20,-15.96&current=dust').then((r) => r.json());
    const vals = (Array.isArray(dust) ? dust : [dust]).map((x) => x.current?.dust).filter((v) => typeof v === 'number');
    if (vals.length) entry.peakDust = Math.round(Math.max(...vals));
  } catch {}

  return entry;
}

async function collectWorldBankMacro() {
  const indicators = [
    { key: 'gdpGrowth', code: 'NY.GDP.MKTP.KD.ZG', label: 'GDP Growth (%)', unit: '%' },
    { key: 'inflation', code: 'FP.CPI.TOTL.ZG', label: 'CPI Inflation (%)', unit: '%' },
    { key: 'fdiPct', code: 'BX.KLT.DINV.WD.GD.ZS', label: 'FDI Inflows (% GDP)', unit: '%' },
    { key: 'internetPct', code: 'IT.NET.USER.ZS', label: 'Internet Users (%)', unit: '%' },
  ];
  const out = { updatedAt: new Date().toISOString(), source: 'World Bank Open Data (MAR)', series: {} };

  for (const ind of indicators) {
    try {
      const url = `https://api.worldbank.org/v2/country/MAR/indicator/${ind.code}?format=json&per_page=14`;
      const json = await fetchWithTimeout(url, 10000).then((r) => r.json());
      const rows = (json[1] || [])
        .filter((r) => typeof r.value === 'number')
        .slice(0, 10)
        .reverse()
        .map((r) => ({ year: r.date, value: Number(r.value.toFixed(2)) }));
      if (rows.length) {
        out.series[ind.key] = { label: ind.label, unit: ind.unit, points: rows };
        console.log(`WB OK   | ${ind.key}: ${rows.length} yrs (${rows[0].year}-${rows[rows.length - 1].year})`);
      }
    } catch (err) {
      console.log(`WB ERR  | ${ind.key}: ${err.message}`);
    }
  }
  return out;
}

async function collectGdeltMorocco() {
  try {
    const url = 'https://api.gdeltproject.org/api/v2/geo/geo?query=Morocco&format=GeoJSON&timespan=72h&maxpoints=30';
    const json = await fetchWithTimeout(url, 12000).then((r) => r.json());
    const events = (json.features || [])
      .filter((f) => {
        const [lng, lat] = f.geometry?.coordinates || [];
        return typeof lng === 'number' && typeof lat === 'number' && lat >= 20.5 && lat <= 36.6 && lng >= -17.5 && lng <= -0.5;
      })
      .slice(0, 20)
      .map((f, idx) => ({
        id: `gdelt-${idx}`,
        name: f.properties?.name || 'Morocco OSINT Event',
        count: f.properties?.count || 1,
        coords: [Number(f.geometry.coordinates[0].toFixed(3)), Number(f.geometry.coordinates[1].toFixed(3))],
      }));
    console.log(`GDELT   | ${events.length} geolocated events`);
    return events;
  } catch (err) {
    console.log(`GDELT ERR | ${err.message}`);
    return [];
  }
}

async function collectInternetHealth() {
  try {
    const now = Math.floor(Date.now() / 1000);
    const from = now - 86400;
    const url = `https://api.ioda.inetintel.cc.gatech.edu/v2/outages/alerts?entityType=country&entityCode=MA&from=${from}&until=${now}`;
    const json = await fetchWithTimeout(url, 10000).then((r) => r.json());
    const alerts = Array.isArray(json.data) ? json.data : [];
    const status = alerts.length > 0 ? 'anomalies' : 'nominal';
    console.log(`IODA    | MA internet health: ${status} (${alerts.length} alerts in 24h)`);
    return { status, alerts24h: alerts.length, checkedAt: new Date().toISOString(), source: 'IODA (Georgia Tech)' };
  } catch (err) {
    console.log(`IODA ERR | ${err.message}`);
    return { status: 'nominal', alerts24h: 0, checkedAt: new Date().toISOString(), source: 'IODA (fallback)' };
  }
}

async function collectFires() {
  try {
    const url = 'https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&bbox=-17.5,36.6,-0.5,20.5&status=open&limit=20';
    const json = await fetchWithTimeout(url, 10000).then((r) => r.json());
    const fires = (json.events || []).map((ev) => {
      const g = ev.geometry?.[ev.geometry.length - 1];
      return {
        id: ev.id,
        title: ev.title,
        date: g?.date || '',
        coords: Array.isArray(g?.coordinates?.[0]) ? g.coordinates[0][0] : g?.coordinates,
      };
    }).filter((x) => Array.isArray(x.coords) && x.coords.length >= 2);
    console.log(`FIRES   | ${fires.length} active thermal/wildfire events`);
    return fires;
  } catch (err) {
    console.log(`FIRES ERR | ${err.message}`);
    return [];
  }
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const existing = fs.existsSync(OUT_LIVE) ? JSON.parse(fs.readFileSync(OUT_LIVE, 'utf8')) : { news: [], flights: [], gdelt: [], fires: [] };
  const [news, flights, gdelt, fires, internetHealth] = await Promise.all([
    collectNews(),
    collectAirspace(),
    collectGdeltMorocco(),
    collectFires(),
    collectInternetHealth(),
  ]);

  const payload = {
    generatedAt: new Date().toISOString(),
    news: news.length ? news : existing.news || [],
    flights: flights.length ? flights : existing.flights || [],
    gdelt: gdelt.length ? gdelt : existing.gdelt || [],
    fires,
    internetHealth,
  };
  fs.writeFileSync(OUT_LIVE, JSON.stringify(payload, null, 2) + '\n', 'utf8');

  // Update 90-day append-only daily history
  const hist = fs.existsSync(OUT_HISTORY) ? JSON.parse(fs.readFileSync(OUT_HISTORY, 'utf8')) : { days: [] };
  const snap = await collectDailySnapshot(payload.flights.length);
  const idx = hist.days.findIndex((d) => d.date === snap.date);
  if (idx >= 0) hist.days[idx] = snap;
  else hist.days.push(snap);
  hist.days = hist.days.sort((a, b) => a.date.localeCompare(b.date)).slice(-90);
  fs.writeFileSync(OUT_HISTORY, JSON.stringify(hist, null, 2) + '\n', 'utf8');

  // Update World Bank 10-year macro series (keep existing if WB unreachable)
  const macro = await collectWorldBankMacro();
  if (Object.keys(macro.series).length > 0) {
    fs.writeFileSync(OUT_MACRO, JSON.stringify(macro, null, 2) + '\n', 'utf8');
  }

  console.log(`Done: ${payload.news.length} news, ${payload.flights.length} flights, ${hist.days.length} history days, ${Object.keys(macro.series).length} WB series`);
}

main();
