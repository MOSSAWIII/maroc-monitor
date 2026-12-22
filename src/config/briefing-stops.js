// 6-Stop "60-Second Live Briefing" Camera Choreography
export const BRIEFING_STOPS = [
  {
    id: 'gibraltar',
    lens: 'maritime',
    center: [-5.52, 35.85],
    zoom: 8.2,
    pitch: 35,
    tag: { en: 'STRAIT OF GIBRALTAR', fr: 'DÉTROIT DE GIBRALTAR', ar: 'مضيق جبل طارق' },
    title: {
      en: 'Tanger Med & The Europe–Africa Chokepoint',
      fr: 'Tanger Med & Le Verrou Europe–Afrique',
      ar: 'طنجة المتوسط ومضيق جبل طارق',
    },
    desc: {
      en: 'Africa & the Mediterranean’s #1 container hub sits directly on a 100,000+ vessel/year chokepoint, anchored by 400 kV submarine power links, GME reverse gas flow, and Asilah–Nador fiber.',
      fr: 'Premier port à conteneurs d’Afrique et de Méditerranée, au cœur d’un détroit de +100 000 navires/an, adossé aux interconnexions 400 kV, au GME et aux câbles sous-marins.',
      ar: 'أول ميناء حاويات في إفريقيا والمتوسط على ممر بحري يعبره أكثر من 100 ألف سفينة سنوياً، مدعوماً بالربط الكهربائي والكابلات البحرية.',
    },
    metrics: (state) => {
      const m = state.live.marine?.['port-tangermed'];
      const w = state.live.weather?.['MA-01'];
      return [
        typeof m?.wave_height === 'number' ? `Tanger Med Swell: ${m.wave_height.toFixed(1)} m` : 'Tanger Med: 10M+ TEU',
        typeof m?.sea_surface_temperature === 'number' ? `Sea Temp: ${m.sea_surface_temperature.toFixed(1)}°C` : '400 kV Grid Link',
        typeof w?.temperature_2m === 'number' ? `Tangier: ${Math.round(w.temperature_2m)}°C` : 'Al Boraq 320 km/h',
      ];
    },
  },
  {
    id: 'casa-water',
    lens: 'water',
    center: [-7.45, 33.62],
    zoom: 7.8,
    pitch: 30,
    tag: { en: 'ATLANTIC ECONOMIC AXIS', fr: 'AXE ATLANTIQUE', ar: 'المحور الأطلسي' },
    title: {
      en: 'Casablanca–Rabat: Water Security & 32% of GDP',
      fr: 'Casablanca–Rabat : Sécurité Hydrique & 32% du PIB',
      ar: 'الدار البيضاء-الرباط: الأمن المائي و32% من الناتج',
    },
    desc: {
      en: 'The Sebou–Bouregreg Autoroute de l’Eau and Africa’s largest seawater desalination plant (300M m³/yr) shield Morocco’s demographic and financial engine from multi-year drought.',
      fr: 'L’Autoroute de l’Eau Sebou–Bouregreg et la plus grande station de dessalement d’Afrique (300M m³/an) sécurisent le poumon économique du Royaume.',
      ar: 'الطريق السيار للماء سبو-أبي رقراق وأكبر محطة تحلية بإفريقيا (300 مليون م³/سنة) تحمي القلب الاقتصادي للمملكة.',
    },
    metrics: (state) => {
      const w = state.live.weather?.['MA-06'];
      const d = state.live.dams?.find((x) => x.id === 'sidi-mohamed-ben-abdellah');
      return [
        'Casa Desal: 300M m³/yr',
        d ? `SMBA Dam: ${Math.round(d.fill)}%` : 'Sebou Transfer: 15 m³/s',
        w ? `Casablanca: ${Math.round(w.temperature_2m)}°C` : 'RGPH 2024: 7.69M',
      ];
    },
  },
  {
    id: 'ocp-spine',
    lens: 'energy',
    center: [-7.75, 32.85],
    zoom: 7.6,
    pitch: 32,
    tag: { en: 'GLOBAL FOOD SECURITY', fr: 'SÉCURITÉ ALIMENTAIRE MONDIALE', ar: 'الأمن الغذائي العالمي' },
    title: {
      en: 'OCP Phosphate Spine: Khouribga → Jorf Lasfar',
      fr: 'Colonne Phosphatière OCP : Khouribga → Jorf Lasfar',
      ar: 'محور الفوسفاط: خريبكة ← الجرف الأصفر',
    },
    desc: {
      en: 'A 187 km gravity-fed slurry pipeline links the world’s largest phosphate reserves in Khouribga directly to Jorf Lasfar’s renewable-powered desalination and fertilizer hub.',
      fr: 'Un slurry pipeline de 187 km relie par gravité les plus grandes réserves mondiales de phosphates à Khouribga au complexe chimique et portuaire de Jorf Lasfar.',
      ar: 'أنبوب بطول 187 كلم يربط أكبر احتياطي فوسفاط في العالم بخريبكة بالمنصة الكيميائية والمينائية للجرف الأصفر.',
    },
    metrics: (state) => {
      const m = state.live.marine?.['port-jorf'];
      return [
        'Slurry Pipeline: 187 km · 38 Mt/yr',
        'Jorf Desal: 110M m³/yr',
        typeof m?.wave_height === 'number' ? `Jorf Swell: ${m.wave_height.toFixed(1)} m` : 'UM6P Toubkal HPC',
      ];
    },
  },
  {
    id: 'atlas-seismic',
    lens: 'water',
    center: [-8.02, 31.42],
    zoom: 7.5,
    pitch: 35,
    tag: { en: 'HIGH ATLAS & TENSIFT', fr: 'HAUT ATLAS & TENSIFT', ar: 'الأطلس الكبير وتانسيفت' },
    title: {
      en: 'High Atlas Seismic Belt & Mountain Reservoirs',
      fr: 'Ceinture Sismique du Haut Atlas & Réservoirs',
      ar: 'الحزام الزلزالي للأطلس الكبير والسدود الجبلية',
    },
    desc: {
      en: 'Live USGS CDN seismic telemetry monitors the High Atlas and Rif tectonic belts alongside Tensift basin dams and Marrakech’s 2030 HSR corridor.',
      fr: 'Le suivi sismique USGS CDN surveille les ceintures du Haut Atlas et du Rif aux côtés des barrages du Tensift et de l’extension LGV 2030.',
      ar: 'رصد زلزالي مباشر للأطلس الكبير والريف إلى جانب سدود حوض تانسيفت وتمديد قطار البراق نحو مراكش.',
    },
    metrics: (state) => {
      const qCount = state.live.quakes?.length ?? 0;
      const w = state.live.weather?.['MA-07'];
      return [
        `USGS Tremors (30d): ${qCount}`,
        w ? `Marrakech: ${Math.round(w.temperature_2m)}°C` : 'Al Haouz Watch',
        'Toubkal AI Supercomputer',
      ];
    },
  },
  {
    id: 'noor-solar',
    lens: 'energy',
    center: [-6.65, 31.02],
    zoom: 7.4,
    pitch: 32,
    tag: { en: 'SOLAR & SAHARAN DUST', fr: 'SOLAIRE & POUSSIÈRES SAHARIENNES', ar: 'الطاقة الشمسية والغبار الصحراوي' },
    title: {
      en: 'Noor Ouarzazate & The Draa-Tafilalet Frontier',
      fr: 'Noor Ouarzazate & Le Front Drâa-Tafilalet',
      ar: 'مركب نور ورزازات وجبهة درعة-تافيلالت',
    },
    desc: {
      en: 'The 580 MW Noor Ouarzazate CSP+PV complex anchors Morocco’s 52% renewable target, monitored live against Copernicus CAMS Saharan dust transport.',
      fr: 'Le complexe solaire Noor Ouarzazate (580 MW) ancre l’objectif de 52% de renouvelables, suivi face aux flux de poussières sahariennes CAMS.',
      ar: 'مركب نور ورزازات (580 ميغاواط) يرسخ هدف 52% من الطاقات المتجددة مع رصد مباشر للغبار الصحراوي.',
    },
    metrics: (state) => {
      const d = state.live.dust?.['MA-08'];
      const w = state.live.weather?.['MA-08'];
      return [
        'Noor Ouarzazate: 580 MW',
        d ? `Saharan Dust: ${Math.round(d.dust)} µg/m³` : 'Noor Midelt: 800 MW',
        w ? `Errachidia: ${Math.round(w.temperature_2m)}°C` : 'Target: 52% Renewables',
      ];
    },
  },
  {
    id: 'dakhla-atlantic',
    lens: 'maritime',
    center: [-15.85, 24.15],
    zoom: 6.8,
    pitch: 30,
    tag: { en: 'ATLANTIC GATEWAY', fr: 'PORTAIL ATLANTIQUE', ar: 'البوابة الأطلسية' },
    title: {
      en: 'Dakhla Atlantic Port, Wind Desalination & H2',
      fr: 'Port Dakhla Atlantique, Dessalement Éolien & H2',
      ar: 'ميناء الداخلة الأطلسي والتحلية الريحية والهيدروجين',
    },
    desc: {
      en: 'Connected by the 1,055 km Tiznit–Dakhla Expressway, Dakhla Atlantic pairs deepwater West Africa trade with wind-powered desalination, green hydrogen, and subsea fiber.',
      fr: 'Relié par la voie express Tiznit–Dakhla (1 055 km), Dakhla Atlantique associe port en eaux profondes, dessalement éolien, hydrogène vert et fibre sous-marine.',
      ar: 'عبر الطريق السريع تزنيت-الداخلة (1055 كلم)، يجمع ميناء الداخلة الأطلسي بين التجارة الإفريقية والتحلية الريحية والهيدروجين الأخضر.',
    },
    metrics: (state) => {
      const m = state.live.marine?.['port-dakhla'];
      const w = state.live.weather?.['MA-12'];
      return [
        typeof m?.wave_height === 'number' ? `Dakhla Swell: ${m.wave_height.toFixed(1)} m` : 'Deepwater Atlantic Hub',
        typeof w?.wind_speed_10m === 'number' ? `Wind: ${Math.round(w.wind_speed_10m)} km/h` : '60 MW Wind Desal',
        'Expressway: 1,055 km',
      ];
    },
  },
];
