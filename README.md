# MarocMonitor — Strategic & All-Hazards Atlas of Morocco

**Live Atlas:** https://mossawiii.github.io/maroc-monitor/

A full-screen, real-time territorial, climate, water, energy, maritime, and digital intelligence atlas focused exclusively on Morocco — covering all **12 regions**, **75 provinces (RGPH 2024)**, **9 hydraulic basins**, and the **Strait of Gibraltar–Atlantic corridor** (Tangier to Lagouira).

## Key Capabilities

- **4 Operational Lenses / 8 Strategic Pillars:**
  1. **Water, Climate & Hazards *(Live)*:** Live Moroccan dams (`MoroccoAPI`), desalination mega-plants, *Autoroute de l'Eau* water transfers, 9 hydraulic basins (`Open-Meteo GloFAS`), live weather & Saharan dust (`Open-Meteo CAMS`), live earthquakes (`USGS CDN`), and natural hazards (`NASA EONET v3`).
  2. **Energy, Mining & Industry:** Noor Solar complexes, major wind farms, GME gas pipeline, 400 kV Gibraltar power interconnectors, Atlantic Green Hydrogen zones, OCP phosphate mines & 187 km Khouribga–Jorf Lasfar slurry pipeline, plus Tangier Auto City, Kenitra AFZ, Midparc Aerospace, CFC, Technopolis, and UM6P Benguerir.
  3. **Maritime, Transport & Digital:** Strait of Gibraltar chokepoint + 10 strategic ports with live marine swell/SST (`Open-Meteo Marine`), Al Boraq HSR + Marrakech–Agadir extension, 1,055 km Tiznit–Dakhla Expressway, 10 ONDA airports, and subsea fiber cables (Medusa Nador, Asilah, Casablanca, Dakhla) + Toubkal Supercomputer.
  4. **Territorial Observatory & Vision 2030:** 12 Regions & 75 Provinces (RGPH 2024) choropleths and Vision 2030 megaprojects.
- **ALLINT Telemetry Discipline:** Explicit `LIVE` / `CACHED` / `DEGRADED` status and latency per upstream feed, `localStorage` stale-while-revalidate fallback, and physical-threshold alerts with source attribution.
- **60-Second Live Briefing:** 6-stop guided MapLibre camera tour across Morocco's strategic spine populated with live telemetry.
- **1-Click Intel Snapshot Card (PNG):** Exports a `1200×630` publication-ready intelligence brief card directly from the browser.
- **Zero-Build Static Architecture:** Native ES modules + MapLibre GL JS + D3 v7 + trilingual `FR / EN / AR` (full logical CSS RTL) + Dark Ops / Light Editorial themes + URL-synced shareable state.
