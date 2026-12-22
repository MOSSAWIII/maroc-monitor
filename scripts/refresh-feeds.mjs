import fs from 'node:fs';
import path from 'node:path';

const OUT_FILE = path.join(process.cwd(), 'data', 'live-feeds.json');

const RSS_SOURCES = [
  { name: 'Hespress FR', url: 'https://fr.hespress.com/feed' },
  { name: 'Medias24', url: 'https://medias24.com/feed/' },
  { name: 'TelQuel', url: 'https://telquel.ma/feed' },
  { name: 'Morocco World News', url: 'https://www.moroccoworldnews.com/feed' },
];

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
  for (const block of matches.slice(0, 6)) {
    const title = decodeXml((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = decodeXml((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const pubDate = decodeXml((block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    if (title && link.startsWith('http')) {
      items.push({ title, link, pubDate, source: sourceName });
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
      headers: { 'User-Agent': 'MarocMonitor-FeedBot/1.0 (+https://mossawiii.github.io/maroc-monitor/)' },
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
      console.log(`RSS OK  | ${src.name}: ${parsed.length} items`);
      all.push(...parsed);
    } catch (err) {
      console.log(`RSS ERR | ${src.name}: ${err.message}`);
    }
  }
  // Sort newest first by pubDate if parseable
  return all
    .sort((a, b) => (Date.parse(b.pubDate) || 0) - (Date.parse(a.pubDate) || 0))
    .slice(0, 18);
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
    console.log(`OPENSKY | ${states.length} airborne aircraft over Morocco`);
    return states;
  } catch (err) {
    console.log(`OPENSKY ERR | ${err.message}`);
    return [];
  }
}

async function main() {
  const existing = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8')) : { news: [], flights: [] };
  const [news, flights] = await Promise.all([collectNews(), collectAirspace()]);

  const payload = {
    generatedAt: new Date().toISOString(),
    news: news.length ? news : existing.news || [],
    flights: flights.length ? flights : existing.flights || [],
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${OUT_FILE} (${payload.news.length} news, ${payload.flights.length} flights)`);
}

main();
