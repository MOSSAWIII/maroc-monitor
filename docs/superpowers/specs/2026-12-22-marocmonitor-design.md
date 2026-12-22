# MarocMonitor — Design Specification

**Date:** 2026-12-22  
**Project:** MarocMonitor (*Observatoire Stratégique du Maroc · المرصد الاستراتيجي للمغرب*)  
**Target Deployment:** 100% static web application on GitHub Pages (`c:\Users\ab\Desktop\portfolio`)  
**Status:** Draft for User Review

---

## 1. Product Vision & Thesis

**MarocMonitor** is a full-screen, real-time **Strategic & All-Hazards Geospatial Intelligence Atlas** focused exclusively on Morocco — spanning all **12 regions**, **75 provinces/prefectures (RGPH 2024)**, **9 hydraulic basins**, and the **Strait of Gibraltar–Atlantic maritime corridor** (Tangier to Lagouira).

It fuses:
- **`worldmonitor.app`'s** live multi-layer situational awareness (toggleable strategic & hazard layers, pulsing real-time telemetry, source health monitoring, URL-synced shareable state).
- **`inclusion-financiere-maroc`'s** editorial cartographic polish (75-province territorial precision, crisp serif/mono typography, dark/light themes, clean right-hand dossier panel, trilingual `FR / EN / AR` support with full RTL, and zero-build static speed).

**Core Principle (ALLINT Discipline):** Every live reading and strategic asset carries explicit provenance (`LIVE` / `CACHED` / `STATIC` / `DEGRADED`), UTC timestamp, and source attribution. The app never fakes an "All Clear" or "0 events" when an upstream feed fails.

---

## 2. Research Notes (Verified 2026-12-22)

Live HTTP/CORS telemetry tests (`Origin: https://example.github.io`) and competitive checks established the following load-bearing facts:

- **Verified Direct-CORS Live APIs (HTTP 200, `Access-Control-Allow-Origin: *`, Zero API Keys):**
  - **Moroccan Dams (Live Fill Rates):** `https://moroccoapi.dev/api/v1/dams` (11.7 KB JSON harvested from Maadialna / hydraulic basin agencies)
  - **USGS Seismic CDN Feed:** `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson` (fast CDN-cached GeoJSON; filtered client-side to Morocco bounding box `[20.5–36.5°N, -17.5 to -0.5°E]`)
  - **Open-Meteo Weather (Batch):** `https://api.open-meteo.com/v1/forecast` (temperature, wind gusts, precipitation, solar radiation across all 12 regional capitals in 1 request)
  - **Open-Meteo Air Quality / Saharan Dust (CAMS):** `https://air-quality-api.open-meteo.com/v1/air-quality` (`dust`, `pm2_5`, `pm10`, `european_aqi`)
  - **Open-Meteo Marine:** `https://marine-api.open-meteo.com/v1/marine` (`wave_height`, `wave_period`, `sea_surface_temperature` for Strait of Gibraltar + strategic ports)
  - **Open-Meteo Flood (GloFAS):** `https://flood-api.open-meteo.com/v1/flood` (`river_discharge` across Morocco's major river basins)
  - **NASA EONET v3:** `https://eonet.gsfc.nasa.gov/api/v3/events?bbox=-17.5,36.5,-0.5,20.5` (wildfires & natural hazards)
  - **MAD FX Rates:** `https://open.er-api.com/v6/latest/USD` (live `USD/MAD`, `EUR/MAD`, `GBP/MAD`)
- **Evaluated & Ruled Out for Direct Browser v1.0:**
  - `USGS /fdsnws/event/1/query` — timed out (>8s); replaced by USGS CDN feed.
  - `EMSC seismicportal.eu` — returned HTTP 500 during live audit; ruled out as primary.
  - `OpenSky`, `GDELT`, `IODA`, and Moroccan news RSS — block browser CORS or aggressively rate-limit client IPs; deferred to optional v1.1 GitHub Actions static JSON pipeline (`.github/workflows/refresh-feeds.yml`).
- **Administrative GeoJSON Sources:**
  - 12 Regions & 75 Provinces (RGPH 2024, total population `36,828,330`) from open Morocco GeoJSON repositories (`i-emek/Morocco-Geospatial-Visualisations`, `ZakariaMahmoud/morocco-complete-map-geojson-topojson`), bundled locally as simplified TopoJSON/GeoJSON for instant offline-proof rendering.
- **Methodology Decision:** Ruled out arbitrary "composite stress scores" and fake "what-if multipliers." Every alert and regional ranking uses verifiable physical thresholds and transparent per-domain metrics/percentiles.

---

## 3. Complete Strategic Coverage (8 Pillars Organized into 4 Lenses)

To show **every strategic asset in Morocco** without visual clutter, all 8 strategic pillars are grouped into **4 clean Operational Lenses** in the top bar. Switching a lens toggles its curated set of layers; individual layers remain freely toggleable in the left vertical rail.

### Lens 1: Water, Climate & Hazards *(Live)*
- **Live Dams (`MoroccoAPI`)**: Real-time fill rates (`%`) and reserves (`Mm³`) color-coded (`<15%` critical red, `15–40%` amber, `>40%` teal).
- **Desalination Mega-Plants *(Static)***: Casablanca (300M m³/yr), Chtouka/Agadir, Jorf Lasfar, Safi, Dakhla (wind-powered), Laâyoune, Al Hoceima, Nador.
- **Water Transfer Corridors *(Static)***: Sebou–Bouregreg *Autoroute de l'Eau* inter-basin transfer + planned Oued Laou–Loukkos & Oum Er-Rbia links.
- **Live Weather & Saharan Dust (`Open-Meteo + CAMS`)**: Regional temp, wind, and desert dust (µg/m³) choropleth + station badges.
- **Live River Basin Discharge (`Open-Meteo GloFAS`)**: Daily discharge telemetry across the 9 hydraulic basins (Sebou, Oum Er-Rbia, Bouregreg, Loukkos, Moulouya, Tensift, Souss-Massa, Draa-Oued Noun, Ziz-Rheris).
- **Live Seismic (`USGS CDN`) & Wildfires/Hazards (`NASA EONET`)**: Pulsing epicenter rings scaled by magnitude and active thermal/hazard markers.

### Lens 2: Energy, Mining & Industry *(Strategic)*
- **Solar Complexes**: Noor Ouarzazate (580 MW CSP+PV), Noor Midelt, Noor Laâyoune, Noor Boujdour, Noor Tafilalet, Noor Atlas.
- **Wind Farms**: Tarfaya (301 MW), Aftissat, Boujdour, Midelt, Taza, Akhfenir, Koudia Al Baida.
- **Pipelines & Power Interconnectors**: GME Gas Pipeline (Spain–Morocco reverse flow), Strait of Gibraltar 400 kV submarine power interconnectors, Atlantic Green Hydrogen zones (Guelmim, Laâyoune, Dakhla), Jorf Lasfar / Safi thermal hubs.
- **OCP Phosphate Backbone**: Khouribga, Benguerir, Youssoufia, Boucraa mines + **Khouribga–Jorf Lasfar Slurry Pipeline** + Jorf Lasfar & Safi fertilizer complexes.
- **Industrial, Tech & Finance Hubs**: Tangier Automotive City (Renault), Kenitra Atlantic Free Zone (Stellantis), Midparc Casablanca (Aerospace), Casablanca Finance City (CFC), Technopolis Rabat, Benguerir Green City / UM6P.

### Lens 3: Maritime, Transport & Digital *(Live Marine + Strategic)*
- **Strait of Gibraltar Chokepoint & 10 Strategic Ports** *(with Live `Open-Meteo Marine` wave height, swell period & sea-surface temp)*: Tanger Med 1 & 2, Nador West Med, Casablanca, Mohammedia, Jorf Lasfar, Safi, Agadir, Tan-Tan, Laâyoune, Dakhla Atlantic Port.
- **High-Speed Rail & Corridors**: Al Boraq HSR (Tangier–Kenitra–Rabat–Casablanca) + planned Kenitra–Marrakech–Agadir extension + Tiznit–Dakhla Atlantic Expressway (1,055 km).
- **ONDA International Airports**: CMN, RAK, TNG, AGA, FEZ, RBA, OUD, NDR, EUN, VIL.
- **Subsea Fiber Cables & Digital Sovereignty**: Animated cable arcs and landing stations at **Nador (Medusa)**, **Asilah (Atlas Offshore / Loukkos)**, **Tetouan/Estepona**, **Casablanca**, and **Dakhla (2Africa / West Africa)** + Benguerir Toubkal Supercomputer.

### Lens 4: Territorial Observatory & Vision 2030 *(RGPH 2024)*
- **75 Provinces / 12 Regions Toggle**: Choropleth views for RGPH 2024 Population, Population Density, Live Temperature, Saharan Dust, and Strategic Asset Count, with real percentile rankings.
- **Vision 2030 Megaprojects & Host Hubs**: Grand Stade Hassan II (Benslimane), Rabat, Tangier, Marrakech, Agadir, Fez — linked visually to HSR, Airport, and Desalination corridors.

---

## 4. User Interface & Interaction Design

### Visual System
- **Themes:** **Dark Ops-Room** (default: deep slate-navy ocean `#09131D`, charcoal land `#12202E`, crisp `#2DD4BF` teal & `#F59E0B` amber signal accents) and **Light Editorial** (paper `#F4F6F8`, soft ocean `#E4EDF2`, deep teal `#0B5361` & ochre `#C26D1F` inspired by `inclusion-financiere-maroc`).
- **Typography:** `Newsreader` (editorial serif titles), `Amiri` (Arabic display serif), `IBM Plex Sans` + `IBM Plex Sans Arabic` (UI & body), `IBM Plex Mono` with `font-variant-numeric: tabular-nums` (coordinates, telemetry, KPIs).
- **Localization:** Full **Trilingual `FR / EN / AR`** switcher with CSS logical properties (`margin-inline-start`, `inset-inline-end`, `[dir="rtl"]`) and `Intl.NumberFormat` / `Intl.DateTimeFormat`.

### Spatial Layout
1. **Layer 0 — Full-Screen MapLibre GL JS Canvas (`100vw × 100vh`):**
   - Vector/GeoJSON basemap + bundled Morocco 12-region & 75-province boundaries (full territorial integrity from Tangier to Lagouira).
   - Smooth 60fps zoom/pan, hover tooltips, clickable markers and polygons, pulsing CSS/canvas markers for live events.
2. **Top Command Bar (`48px`):**
   - Brand mark (`MarocMonitor`), `/` instant search (fuzzy search across all 75 provinces, 12 regions, dams, ports, airports, energy plants, cables), **4 Lens buttons**, live **`EUR/MAD` & `USD/MAD` pill**, **Source Health indicator dot** (opens telemetry drawer), **Theme toggle**, and **`FR / EN / AR` switcher**.
3. **Left Vertical Layer Rail (`48px`):**
   - Toggle individual layers with live item-count badges, switch choropleth metric, toggle `12 Regions ↔ 75 Provinces` boundary granularity, reset camera, and launch the **60s Live Briefing**.
4. **Right Intelligence Dossier (`340px`, collapsible on desktop, bottom-sheet drawer on mobile):**
   - **National View (default):**
     - **Signal Convergence Alerts:** Auto-ranked physical anomalies from live feeds (e.g., critical dams `<15%`, Saharan dust `>100 µg/m³`, marine swell `>3.0m`, recent earthquakes `M≥2.5`), each with exact threshold + source badge.
     - **National KPI Strip:** RGPH 2024 Population (`36.83M`), Live Monitored Dams Average Fill, Active Seismic Events (30d), Peak Dust/Heat, Strait of Gibraltar Swell.
     - **Layer Legend & Quick Rankings.**
   - **Selected Entity View (Province, Region, Dam, Port, Plant, or Cable):**
     - Structured dossier with live telemetry badges, RGPH 2024 demographics (for provinces/regions), inventory of strategic assets inside that territory, **custom D3/SVG 7-day trend sparkline** (temperature/precipitation or river discharge), and **1-Click "Export Intel Card (PNG)"**.

### Two Signature Interactive Features
1. **"60-Second Live Briefing" Guided Camera Tour:**
   - Plays a smooth 6-stop MapLibre `flyTo` sequence (*1. Strait of Gibraltar & Tanger Med → 2. Al Boraq & Casablanca Desalination → 3. OCP Khouribga–Jorf Lasfar → 4. Al Haouz & High Atlas Seismic/Water → 5. Noor Ouarzazate → 6. Dakhla Atlantic Port & Subsea Gateway*).
   - Auto-activates the relevant lens at each stop and shows a clean bottom-center narration card populated with **today's real live numbers** (play/pause/next/prev/exit controls).
2. **1-Click "Intel Snapshot Card" Exporter (PNG):**
   - Renders a crisp `1200×630` publication-ready intelligence card via HTML5 Canvas containing the current entity/province title (`FR/EN/AR`), key live metrics, active alert badge, Morocco mini-silhouette with highlighted location, UTC timestamp, and source citations — downloads immediately as PNG for LinkedIn/X/WhatsApp sharing.

### URL State Synchronization
- Active lens, toggled layers, choropleth metric, boundary mode (`regions`/`provinces`), selected entity ID, theme, language, and map camera (`lat,lng,zoom`) sync to URL query parameters (debounced 250ms) so any view can be bookmarked or shared verbatim.

---

## 5. System Architecture & File Structure

Zero-build, clean native ES Modules (`type="module"`) so the repository deploys directly to GitHub Pages with zero compilation step, fast load times, and crisp module boundaries:

```text
c:\Users\ab\Desktop\portfolio\
├── index.html                  # App shell, fonts, MapLibre GL JS & D3 CDN links, SEO/OG meta
├── styles/
│   ├── tokens.css              # Dark/Light CSS variables, typography, logical RTL rules
│   ├── layout.css              # Full-screen map, topbar, rail, dossier, mobile bottom-sheet
│   └── components.css          # Cards, badges, search dropdown, sparklines, briefing overlay
├── src/
│   ├── main.js                 # App bootstrap, URL state sync, keyboard shortcuts ('/', Esc)
│   ├── state/
│   │   └── store.js            # Lightweight reactive state store (lens, layers, selection, telemetry)
│   ├── config/
│   │   ├── layers.js           # Declarative layer registry (id, lens, category, colors, defaults)
│   │   └── briefing-stops.js   # 6-stop guided tour coordinates, zoom/pitch, lens & live metric bindings
│   ├── services/
│   │   ├── cache.js            # localStorage stale-while-revalidate cache with TTL
│   │   ├── feeds.js            # Resilient fetch orchestrator (AbortController timeouts + Source Health)
│   │   └── alerts.js           # Transparent physical-threshold anomaly extractor (no fake scores)
│   ├── map/
│   │   ├── engine.js           # MapLibre GL JS setup, basemap switching, source/layer wiring
│   │   ├── choropleth.js       # 12-region & 75-province fill styling & hover/click picking
│   │   └── animations.js       # Pulsing seismic/hazard markers & animated cable/HSR dashes
│   ├── ui/
│   │   ├── topbar.js           # Lens switcher, FX pill, theme/lang toggles, '/' fuzzy search
│   │   ├── rail.js             # Left vertical layer rail with live count badges
│   │   ├── dossier.js          # National & Entity dossier panels + D3/SVG 7-day sparklines
│   │   ├── health-modal.js     # Source Health & Provenance telemetry drawer
│   │   ├── briefing.js         # 60s Live Briefing controller & narration overlay
│   │   └── card-export.js      # 1200×630 Canvas PNG Intel Snapshot Card generator
│   └── i18n/
│       ├── index.js            # Translator, RTL switcher, Intl number/date formatters
│       ├── en.json             # English strings
│       ├── fr.json             # French strings
│       └── ar.json             # Arabic strings
└── data/
    ├── morocco-regions.geojson     # 12 regions (RGPH 2024, full territory, FR/EN/AR names)
    ├── morocco-provinces.geojson   # 75 provinces/prefectures (RGPH 2024, full territory)
    ├── strategic-water.json        # Desalination plants, water transfer corridors, 9 basins
    ├── strategic-energy.json       # Noor solar, wind farms, GME pipeline, interconnectors, H2 zones
    ├── strategic-industry.json     # OCP mines, slurry pipeline, automotive/aerospace/CFC/UM6P
    ├── strategic-maritime.json     # Strait of Gibraltar, 10 ports, Al Boraq HSR, expressway, airports
    ├── strategic-digital.json      # Subsea cable routes & landing stations, Toubkal supercomputer
    └── strategic-2030.json         # Vision 2030 megaprojects & host hubs
```

---

## 6. Error Handling, Performance & Verification Plan

### Error Handling & Resilience
- Every live feed call uses an `8s` `AbortController` timeout.
- On success: updates state, records latency & `LIVE` status, writes to `localStorage` with timestamp.
- On failure: falls back to last cached `localStorage` payload with `CACHED (Xm ago)` status; if no cache exists, marks feed `DEGRADED` in the Source Health drawer and shows a clean inline notice — never silently displaying `0` or `All Clear`.
- Static strategic GeoJSON layers are bundled in `/data/`, so the map and all 8 strategic pillars work **100% offline** even if every external API is unreachable.

### Performance Budgets
- Zero heavy bundler or framework overhead; native ES modules + MapLibre GL JS + lightweight D3 SVG helpers.
- Open-Meteo batch requests fetch all 12 capitals / 7 ports / 9 basins in **1 HTTP request per API** (4 requests total instead of 28).
- Simplified GeoJSON geometry (<400 KB total) for sub-second first paint on mobile 4G.

### Verification Criteria (Before Shipping)
- **Zero console errors** across Desktop (`1440×900`) and Mobile (`390×844`) viewports.
- **All 4 Lenses & 8 Strategic Pillars** render, hover, click, and open complete dossiers.
- **All 6 Direct-CORS Live Feeds** load with `LIVE` status and gracefully show `CACHED`/`DEGRADED` when offline/blocked.
- **Dark & Light themes** + **`FR / EN / AR` (RTL)** layout pass visual & contrast inspection without clipped or overlapping text.
- **60s Live Briefing** completes all 6 stops smoothly; **PNG Intel Card Export** downloads a valid `1200×630` image; **URL state** restores exact lens/layers/selection on reload.
