// 5 Interdependent National Sovereignty Chains (Systemic Strategic Analysis)
export const SOVEREIGNTY_CHAINS = [
  {
    id: 'chain-gibraltar',
    name: {
      en: 'Gibraltar Chokepoint & Euro-Med Axis',
      fr: 'Verrou de Gibraltar & Axe Euro-Med',
      ar: 'مضيق جبل طارق والمحور الأورومتوسطي',
    },
    tag: { en: 'MARITIME · ENERGY · FIBER', fr: 'MARITIME · ÉNERGIE · FIBRE', ar: 'البحر · الطاقة · الألياف' },
    center: [-5.45, 35.65],
    zoom: 7.4,
    pitch: 32,
    layers: ['ports', 'pipelines', 'cables', 'rail'],
    choropleth: 'none',
    summary: {
      en: 'Combines Africa’s #1 container hub (Tanger Med), 400 kV submarine power interconnectors with Spain, GME reverse gas flow, Al Boraq HSR, and Medusa/Asilah fiber landings.',
      fr: 'Relie le 1er port d’Afrique (Tanger Med), les interconnexions 400 kV avec l’Espagne, le gazoduc GME, la LGV Al Boraq et les câbles sous-marins Medusa/Asilah.',
      ar: 'يربط ميناء طنجة المتوسط بالربط الكهربائي 400 ك.ف، أنبوب الغاز المغاربي الأوروبي، قطار البراق والكابلات البحرية.',
    },
    nodes: ['Tanger Med 1 & 2', 'Nador West Med', '400 kV Interconnector', 'GME Reverse Flow', 'Asilah & Nador CLS'],
    riskCheck: (state) => {
      const w1 = state.live.marine?.['port-tangermed']?.wave_height;
      const w2 = state.live.marine?.['port-nador']?.wave_height;
      const maxW = Math.max(typeof w1 === 'number' ? w1 : 0, typeof w2 === 'number' ? w2 : 0);
      return maxW >= 2.5 ? `Elevated Strait/Med swell (${maxW.toFixed(1)} m)` : `Nominal sea state (${maxW > 0 ? maxW.toFixed(1) + ' m' : 'monitoring'})`;
    },
  },
  {
    id: 'chain-water-shield',
    name: {
      en: 'National Water Shield (Dams + Desal)',
      fr: 'Bouclier Hydrique (Barrages + Dessalement)',
      ar: 'الدرع المائي (السدود والتحلية)',
    },
    tag: { en: 'WATER SECURITY', fr: 'SÉCURITÉ HYDRIQUE', ar: 'الأمن المائي' },
    center: [-7.35, 33.15],
    zoom: 6.5,
    pitch: 24,
    layers: ['dams', 'desalination', 'waterTransfers'],
    choropleth: 'dust',
    summary: {
      en: 'Connects northern Sebou surpluses via the 67 km Autoroute de l’Eau to Rabat–Casablanca while scaling seawater desalination toward 1.7B m³/yr by 2030.',
      fr: 'Transfère les excédents du Sebou via l’Autoroute de l’Eau (67 km) vers Rabat–Casablanca tout en portant le dessalement vers 1,7 Md m³/an d’ici 2030.',
      ar: 'يربط فائض حوض سبو بالرباط والدار البيضاء عبر الطريق السيار للماء مع رفع قدرة التحلية نحو 1.7 مليار م³ في أفق 2030.',
    },
    nodes: ['Al Wahda & SMBA Dams', "Autoroute de l'Eau (67 km)", 'Casablanca Desal (300M m³)', 'Jorf Lasfar Desal', 'Chtouka-Agadir Desal'],
    riskCheck: (state) => {
      const crit = (state.live.dams || []).filter((d) => typeof d.fill === 'number' && d.fill < 25).length;
      return crit > 0 ? `${crit} monitored dam(s) below 25% critical threshold` : 'No monitored dams below 25% critical threshold';
    },
  },
  {
    id: 'chain-ocp',
    name: {
      en: 'OCP Phosphate & Global Fertilizer Spine',
      fr: 'Colonne Phosphates & Engrais (OCP)',
      ar: 'محور الفوسفاط والأسمدة (OCP)',
    },
    tag: { en: 'FOOD SECURITY · MINING', fr: 'SÉCURITÉ ALIMENTAIRE · MINES', ar: 'الأمن الغذائي · المعادن' },
    center: [-7.95, 32.65],
    zoom: 7.0,
    pitch: 28,
    layers: ['mining', 'pipelines', 'industry', 'ports', 'desalination'],
    choropleth: 'none',
    summary: {
      en: 'Links Khouribga, Benguerir, Youssoufia & Boucraa reserves via the 187 km gravity slurry pipeline to Jorf Lasfar & Safi renewable-powered chemical and export hubs.',
      fr: 'Relie Khouribga, Benguerir, Youssoufia et Boucraa via le slurry pipeline de 187 km aux plateformes chimiques et portuaires de Jorf Lasfar et Safi.',
      ar: 'يربط مناجم خريبكة وبن جرير واليوسفية وبوكراع عبر الأنبوب الناقل (187 كلم) بمنصتي الجرف الأصفر وآسفي.',
    },
    nodes: ['Khouribga Basin', '187 km Slurry Pipeline', 'Jorf Lasfar Chemical Hub', 'UM6P & Toubkal HPC', 'Phosboucraa Conveyor'],
    riskCheck: (state) => {
      const w = state.live.marine?.['port-jorf']?.wave_height;
      return typeof w === 'number' ? `Jorf Lasfar export berth swell: ${w.toFixed(1)} m` : 'Jorf Lasfar marine telemetry syncing';
    },
  },
  {
    id: 'chain-green-h2',
    name: {
      en: 'Solar, Wind & Green Hydrogen Corridor',
      fr: 'Corridor Renouvelables & Hydrogène Vert',
      ar: 'ممر الطاقات المتجددة والهيدروجين الأخضر',
    },
    tag: { en: 'ENERGY TRANSITION', fr: 'TRANSITION ÉNERGÉTIQUE', ar: 'الانتقال الطاقي' },
    center: [-10.2, 28.8],
    zoom: 5.4,
    pitch: 26,
    layers: ['solar', 'wind', 'mining', 'pipelines'],
    choropleth: 'dust',
    summary: {
      en: 'Pairs Noor Ouarzazate & Midelt solar power with ultra-high-yield Atlantic wind farms (Tarfaya, Boujdour, Aftissat) and sovereign Green H2 export zones.',
      fr: 'Combine Noor Ouarzazate/Midelt aux parcs éoliens atlantiques (Tarfaya, Boujdour, Aftissat) et aux zones souveraines Offre Maroc Hydrogène Vert.',
      ar: 'يجمع بين نور ورزازات وميدلت والمحطات الريحية الأطلسية ومناطق عرض المغرب للهيدروجين الأخضر.',
    },
    nodes: ['Noor Ouarzazate (580 MW)', 'Noor Midelt (800 MW)', 'Tarfaya & Aftissat Wind', 'Guelmim–Laâyoune–Dakhla H2'],
    riskCheck: (state) => {
      const d8 = state.live.dust?.['MA-08']?.dust ?? 0;
      const d11 = state.live.dust?.['MA-11']?.dust ?? 0;
      const peak = Math.max(d8, d11);
      return peak >= 80 ? `High Saharan dust affecting solar irradiance (${Math.round(peak)} µg/m³)` : `Clear irradiance corridor (${Math.round(peak)} µg/m³ dust)`;
    },
  },
  {
    id: 'chain-atlantic',
    name: {
      en: 'Atlantic Initiative (Tiznit–Dakhla–Sahel)',
      fr: 'Initiative Atlantique (Tiznit–Dakhla–Sahel)',
      ar: 'المبادرة الأطلسية (تزنيت-الداخلة-الساحل)',
    },
    tag: { en: 'GEOPOLITICS · ATLANTIC', fr: 'GÉOPOLITIQUE · ATLANTIQUE', ar: 'جيوسياسة · الأطلسي' },
    center: [-14.2, 25.8],
    zoom: 5.8,
    pitch: 28,
    layers: ['ports', 'rail', 'cables', 'desalination', 'wind'],
    choropleth: 'none',
    summary: {
      en: 'Strategic Atlantic facade anchored by the 1,055 km Tiznit–Dakhla Expressway, Dakhla Atlantic deepwater port, wind-powered desalination, and West African subsea fiber.',
      fr: 'Façade atlantique structurée par la voie express Tiznit–Dakhla (1 055 km), le port Dakhla Atlantique, le dessalement éolien et la fibre ouest-africaine.',
      ar: 'الواجهة الأطلسية المهيكلة بالطريق السريع تزنيت-الداخلة (1055 كلم)، ميناء الداخلة الأطلسي، التحلية الريحية والألياف البحرية.',
    },
    nodes: ['Tiznit–Dakhla Expressway', 'Dakhla Atlantic Port', 'Dakhla 60 MW Wind-Desal', 'Dakhla Subsea Gateway', 'Laâyoune Port'],
    riskCheck: (state) => {
      const w = state.live.marine?.['port-dakhla']?.wave_height;
      const dust = state.live.dust?.['MA-12']?.dust;
      return `Dakhla swell: ${typeof w === 'number' ? w.toFixed(1) + ' m' : '—'} · Dust: ${typeof dust === 'number' ? Math.round(dust) + ' µg/m³' : '—'}`;
    },
  },
];

// Official National Sovereignty Trajectories toward 2030 Targets
export const TARGETS_2030 = [
  {
    id: 'renewables',
    label: { en: 'Renewable Electricity Share', fr: 'Part des Renouvelables (Mix Élec.)', ar: 'حصة الطاقات المتجددة' },
    current: 42,
    target: 52,
    unit: '%',
    note: { en: 'Target 52% by 2030 (Masen / ONEE)', fr: 'Objectif 52% en 2030 (Masen / ONEE)', ar: 'هدف 52% بحلول 2030 (مازن / المكتب الوطني)' },
    color: '#34D399',
  },
  {
    id: 'desal-cap',
    label: { en: 'Seawater Desalination Capacity', fr: 'Capacité de Dessalement', ar: 'قدرة تحلية مياه البحر' },
    current: 0.32,
    target: 1.7,
    unit: 'B m³/yr',
    note: { en: 'Target 1.7B m³/yr by 2030 (National Water Plan)', fr: 'Objectif 1,7 Md m³/an en 2030 (PNAEPI)', ar: 'هدف 1.7 مليار م³/سنة بحلول 2030' },
    color: '#2DD4BF',
  },
  {
    id: 'hsr-km',
    label: { en: 'High-Speed Rail (Al Boraq)', fr: 'Réseau LGV (Al Boraq)', ar: 'شبكة القطار فائق السرعة' },
    current: 200,
    target: 630,
    unit: 'km',
    note: { en: 'Tangier–Kenitra → Marrakech extension (ONCF 2030)', fr: 'Extension Tanger–Kénitra → Marrakech (ONCF 2030)', ar: 'تمديد طنجة-القنيطرة نحو مراكش (2030)' },
    color: '#F43F5E',
  },
  {
    id: 'port-teu',
    label: { en: 'Tanger Med + Nador Container Cap.', fr: 'Capacité Conteneurs Tanger + Nador', ar: 'طاقة الحاويات طنجة + الناظور' },
    current: 10.2,
    target: 14.5,
    unit: 'M TEU',
    note: { en: 'Tanger Med 10.2M TEU + Nador West Med ramp-up', fr: 'Tanger Med 10,2M EVP + montée en puissance Nador West Med', ar: 'طنجة المتوسط 10.2 مليون حاوية + الناظور غرب المتوسط' },
    color: '#38BDF8',
  },
];
