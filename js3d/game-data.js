// Shared game balance, all 3 maps data, persistence (100% compatible with 2D index.html),
// deterministic parametrized track generator, and procedural Web Audio SFX.

export const SAVE_KEY = 'koala_rio_save_v1';
export const SEG_LEN = 200;
export const METERS_PER_SEG = 2.5;
export const WORLD_PER_METER = SEG_LEN / METERS_PER_SEG; // 80
export const NUM_SEGS = 760; // 1500m goal + finish lagoon
export const GOAL_SEG = 600; // 1500m
export const SPEED_TO_MPS = 0.52;
export const MAX_LVL = 8;

export const UPGRADE_COSTS = {
  liana: [0, 100, 190, 320, 500, 760, 1100, 1600],
  hoja: [0, 120, 220, 370, 580, 880, 1280, 1850],
  ingresos: [0, 150, 280, 460, 720, 1080, 1550, 2200]
};

export const INCOME_MULT = [1.0, 1.3, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6];

// Map 1 — Arroyo Eucalipto
export const ARROYO_BIOMES = [
  {
    start: 0,
    name: 'Pradera de Eucaliptos',
    scenery: 'arroyo_meadow',
    skyTop: [72, 174, 245],
    skyBot: [255, 232, 176],
    fog: [188, 232, 244],
    sun: [255, 246, 210],
    mtnFar: [110, 158, 178],
    mtnNear: [78, 148, 100],
    grassA: [94, 180, 76],
    grassB: [78, 162, 64],
    shoreA: [236, 210, 152],
    shoreB: [220, 192, 134],
    waterA: [26, 186, 206],
    waterB: [18, 152, 178],
    cliffHeight: 8.5,
    aurora: 0,
    ambientNight: 0
  },
  {
    start: 450,
    name: 'Garganta de Piedra Roja',
    scenery: 'arroyo_canyon',
    skyTop: [68, 154, 228],
    skyBot: [255, 198, 132],
    fog: [236, 198, 158],
    sun: [255, 224, 168],
    mtnFar: [176, 110, 84],
    mtnNear: [188, 96, 60],
    grassA: [180, 118, 66],
    grassB: [156, 98, 52],
    shoreA: [232, 182, 126],
    shoreB: [212, 158, 104],
    waterA: [22, 172, 194],
    waterB: [16, 142, 168],
    cliffHeight: 20.0,
    aurora: 0,
    ambientNight: 0
  },
  {
    start: 950,
    name: 'Valle Esmeralda',
    scenery: 'arroyo_emerald',
    skyTop: [86, 174, 240],
    skyBot: [255, 214, 168],
    fog: [192, 228, 222],
    sun: [255, 240, 200],
    mtnFar: [116, 144, 184],
    mtnNear: [62, 138, 106],
    grassA: [84, 178, 100],
    grassB: [66, 156, 84],
    shoreA: [236, 216, 168],
    shoreB: [220, 198, 150],
    waterA: [22, 196, 198],
    waterB: [16, 162, 174],
    cliffHeight: 11.5,
    aurora: 0,
    ambientNight: 0
  },
  {
    start: 1500,
    name: 'Laguna de la Meta',
    scenery: 'arroyo_emerald',
    skyTop: [240, 132, 86],
    skyBot: [255, 224, 138],
    fog: [250, 202, 146],
    sun: [255, 212, 122],
    mtnFar: [158, 100, 122],
    mtnNear: [128, 94, 68],
    grassA: [148, 166, 72],
    grassB: [128, 146, 56],
    shoreA: [244, 204, 134],
    shoreB: [226, 184, 114],
    waterA: [32, 186, 196],
    waterB: [22, 154, 172],
    cliffHeight: 7.0,
    aurora: 0,
    ambientNight: 0.1
  }
];

// Map 2 — Selva Manglar (crocodiles that sway across the lane, fireflies at dusk)
export const MANGLAR_BIOMES = [
  {
    start: 0,
    name: 'Manglar Esmeralda',
    scenery: 'mangrove',
    skyTop: [74, 182, 212],
    skyBot: [224, 246, 196],
    fog: [176, 226, 204],
    sun: [248, 252, 208],
    mtnFar: [86, 148, 130],
    mtnNear: [44, 120, 82],
    grassA: [52, 150, 72],
    grassB: [40, 132, 58],
    shoreA: [170, 148, 94],
    shoreB: [150, 128, 78],
    waterA: [32, 172, 152],
    waterB: [22, 146, 132],
    cliffHeight: 10.5,
    aurora: 0,
    ambientNight: 0
  },
  {
    start: 450,
    name: 'Cascadas de Lianas',
    scenery: 'jungle',
    skyTop: [108, 196, 206],
    skyBot: [232, 248, 218],
    fog: [172, 224, 212],
    sun: [255, 250, 216],
    mtnFar: [66, 128, 118],
    mtnNear: [32, 104, 68],
    grassA: [40, 138, 64],
    grassB: [28, 118, 52],
    shoreA: [134, 120, 88],
    shoreB: [116, 102, 72],
    waterA: [28, 178, 172],
    waterB: [18, 150, 148],
    cliffHeight: 16.5,
    aurora: 0,
    ambientNight: 0
  },
  {
    start: 950,
    name: 'Pantano de Luciérnagas',
    scenery: 'swamp',
    skyTop: [54, 56, 124],
    skyBot: [232, 148, 124],
    fog: [122, 106, 142],
    sun: [255, 184, 138],
    mtnFar: [82, 70, 122],
    mtnNear: [42, 74, 68],
    grassA: [54, 104, 66],
    grassB: [44, 88, 56],
    shoreA: [118, 104, 82],
    shoreB: [102, 90, 70],
    waterA: [34, 124, 128],
    waterB: [24, 102, 110],
    cliffHeight: 11.5,
    aurora: 0,
    ambientNight: 0.42
  },
  {
    start: 1500,
    name: 'Laguna Turquesa',
    scenery: 'jungle',
    skyTop: [250, 146, 100],
    skyBot: [255, 228, 160],
    fog: [248, 204, 152],
    sun: [255, 220, 146],
    mtnFar: [148, 110, 128],
    mtnNear: [68, 112, 74],
    grassA: [86, 162, 74],
    grassB: [70, 144, 60],
    shoreA: [236, 210, 150],
    shoreB: [218, 192, 132],
    waterA: [28, 198, 198],
    waterB: [18, 170, 178],
    cliffHeight: 7.5,
    aurora: 0,
    ambientNight: 0.08
  }
];

// Map 3 — Glaciar Austral (icebergs, snowy logs, whirlpools, falling snow, aurora sky)
export const GLACIAR_BIOMES = [
  {
    start: 0,
    name: 'Bosque de Pinos Nevados',
    scenery: 'pines',
    skyTop: [106, 170, 232],
    skyBot: [224, 238, 252],
    fog: [204, 224, 244],
    sun: [244, 250, 255],
    mtnFar: [164, 184, 214],
    mtnNear: [118, 148, 176],
    grassA: [236, 242, 250],
    grassB: [218, 228, 244],
    shoreA: [194, 214, 232],
    shoreB: [178, 200, 222],
    waterA: [46, 150, 208],
    waterB: [36, 130, 190],
    cliffHeight: 12.0,
    aurora: 0.08,
    ambientNight: 0.05
  },
  {
    start: 450,
    name: 'Glaciar Azul',
    scenery: 'ice',
    skyTop: [88, 150, 226],
    skyBot: [208, 232, 252],
    fog: [186, 218, 246],
    sun: [232, 248, 255],
    mtnFar: [146, 194, 232],
    mtnNear: [104, 168, 216],
    grassA: [212, 234, 250],
    grassB: [192, 220, 244],
    shoreA: [166, 214, 242],
    shoreB: [146, 198, 232],
    waterA: [36, 138, 216],
    waterB: [28, 118, 198],
    cliffHeight: 18.5,
    aurora: 0.25,
    ambientNight: 0.1
  },
  {
    start: 950,
    name: 'Cañón de Cristal',
    scenery: 'crystal',
    skyTop: [46, 62, 136],
    skyBot: [144, 122, 212],
    fog: [112, 116, 184],
    sun: [204, 218, 255],
    mtnFar: [100, 108, 176],
    mtnNear: [74, 94, 152],
    grassA: [196, 208, 238],
    grassB: [178, 194, 228],
    shoreA: [148, 168, 216],
    shoreB: [132, 152, 202],
    waterA: [40, 110, 194],
    waterB: [30, 92, 174],
    cliffHeight: 21.0,
    aurora: 0.72,
    ambientNight: 0.42
  },
  {
    start: 1500,
    name: 'Lago Aurora',
    scenery: 'pines',
    skyTop: [24, 34, 92],
    skyBot: [88, 216, 186],
    fog: [76, 136, 164],
    sun: [176, 255, 232],
    mtnFar: [66, 90, 150],
    mtnNear: [48, 82, 122],
    grassA: [222, 234, 250],
    grassB: [204, 222, 244],
    shoreA: [184, 206, 232],
    shoreB: [168, 192, 222],
    waterA: [36, 152, 202],
    waterB: [28, 130, 186],
    cliffHeight: 9.0,
    aurora: 1.0,
    ambientNight: 0.48
  }
];

export const INFINITE_BIOMES = [
  ARROYO_BIOMES[0],  // 0m: Pradera de Eucaliptos
  ARROYO_BIOMES[1],  // 450m: Garganta de Piedra Roja
  MANGLAR_BIOMES[0], // 900m: Manglar Esmeralda
  MANGLAR_BIOMES[2], // 1350m: Pantano de Luciérnagas
  GLACIAR_BIOMES[1], // 1800m: Glaciar Azul
  GLACIAR_BIOMES[2], // 2250m: Cañón de Cristal (Aurora)
  ARROYO_BIOMES[2],  // 2700m: Valle Esmeralda
  GLACIAR_BIOMES[3]  // 3150m: Lago Aurora
];

export const MAPS = [
  {
    id: 'arroyo',
    num: 1,
    name: 'Arroyo Eucalipto',
    shortName: 'ARROYO EUCALIPTO',
    seed: 20261222,
    biomes: ARROYO_BIOMES,
    legacyScenery: true,
    obstacles: ['rock', 'log'],
    lowObstacle: 'log',
    minObsGap: 14,
    diffBoost: 0,
    curveAmp: 3.0,
    unlockCost: 0,
    hazard: null,
    weather: null,
    dockTheme: 'wood',
    infinite: false
  },
  {
    id: 'manglar',
    num: 2,
    name: 'Selva Manglar',
    shortName: 'SELVA MANGLAR',
    seed: 77031415,
    biomes: MANGLAR_BIOMES,
    legacyScenery: false,
    obstacles: ['croc', 'log'],
    lowObstacle: 'log',
    minObsGap: 13,
    diffBoost: 0.15,
    curveAmp: 3.3,
    unlockCost: 12,
    hazard: null,
    weather: 'fireflies',
    dockTheme: 'bamboo',
    infinite: false
  },
  {
    id: 'glaciar',
    num: 3,
    name: 'Glaciar Austral',
    shortName: 'GLACIAR AUSTRAL',
    seed: 31415926,
    biomes: GLACIAR_BIOMES,
    legacyScenery: false,
    obstacles: ['iceberg', 'snowlog'],
    lowObstacle: 'snowlog',
    minObsGap: 12,
    diffBoost: 0.3,
    curveAmp: 3.2,
    unlockCost: 25,
    hazard: 'whirlpool',
    weather: 'snow',
    dockTheme: 'frost',
    infinite: false
  },
  {
    id: 'infinito',
    num: '∞',
    name: 'Río Infinito',
    shortName: 'RÍO INFINITO',
    seed: 999999,
    biomes: INFINITE_BIOMES,
    legacyScenery: false,
    obstacles: ['rock', 'log', 'croc', 'iceberg', 'snowlog'],
    lowObstacle: 'log',
    minObsGap: 12,
    diffBoost: 0.1,
    curveAmp: 4.5,
    unlockCost: 0,
    hazard: 'whirlpool',
    weather: null,
    dockTheme: 'wood',
    infinite: true
  }
];

export const OBSTACLE_TYPES = new Set(['rock', 'log', 'croc', 'iceberg', 'snowlog']);
export function isObstacle(type) {
  return OBSTACLE_TYPES.has(type);
}

export const KOALA_SKINS = [
  { id: 'classic', name: 'Clásico', cost: 0, fur: '#9aa3a8', head: '#a8b2b8', ear: '#8c969c', arm: '#8d969c', feet: '#737c82', belly: '#eff1f2', tuft: '#c0c8cd', earInner: '#f5efe8', outline: '#40484d', scarf: '#14a6d4', scarfDark: '#0c526e', hat: 'leaf' },
  { id: 'explorer', name: 'Explorador', cost: 10, fur: '#a39484', head: '#b3a392', ear: '#978877', arm: '#968776', feet: '#7a6b5c', belly: '#f4eadc', tuft: '#c4b6a4', earInner: '#f6eadb', outline: '#4a3d30', scarf: '#e0533a', scarfDark: '#7a2414', hat: 'explorer' },
  { id: 'sakura', name: 'Sakura', cost: 18, fur: '#c7a7b4', head: '#d6b7c4', ear: '#bb9aa8', arm: '#b998a6', feet: '#9c7d8a', belly: '#fbeef3', tuft: '#e0c6d0', earInner: '#ffe4ee', outline: '#5a3a48', scarf: '#ff7eb6', scarfDark: '#a02e64', hat: 'flower' },
  { id: 'night', name: 'Nocturno', cost: 28, fur: '#4f5866', head: '#5d6778', ear: '#465061', arm: '#465060', feet: '#353d4a', belly: '#cfd5e6', tuft: '#6b7586', earInner: '#b8bfd6', outline: '#1c2230', scarf: '#9b5cff', scarfDark: '#4a1fa0', hat: 'shades' },
  { id: 'snow', name: 'Nevado', cost: 36, fur: '#e6ebef', head: '#f0f4f7', ear: '#d8dfe5', arm: '#dbe2e8', feet: '#bcc6ce', belly: '#ffffff', tuft: '#f7f9fb', earInner: '#ffd9e0', outline: '#5b6873', scarf: '#3d8bff', scarfDark: '#173f8a', hat: 'beanie' },
  { id: 'gold', name: 'Dorado', cost: 50, fur: '#d9a93c', head: '#e6b84c', ear: '#cc9b30', arm: '#cc9c32', feet: '#a87a1c', belly: '#fff2c7', tuft: '#f0c862', earInner: '#fff4d1', outline: '#6b4706', scarf: '#e8322b', scarfDark: '#7a1410', hat: 'crown' }
];

export const LEAF_SKINS = [
  { id: 'classic', name: 'Eucalipto', cost: 0, classic: true },
  { id: 'autumn', name: 'Otoño', cost: 8, top: '#ffb347', mid: '#f07a28', bot: '#b8431a', stroke: '#6b2408', vein: '#ffe8b4', stem: '#7a3a12', accent: '#ffd23f' },
  { id: 'sakura', name: 'Pétalo Sakura', cost: 15, top: '#ffd6e8', mid: '#ff9cc6', bot: '#e0609a', stroke: '#8c2858', vein: '#fff5fa', stem: '#8c2858', accent: '#ffffff' },
  { id: 'ice', name: 'Cristal de Hielo', cost: 24, top: '#e6fdff', mid: '#8ee8ff', bot: '#3aa8e0', stroke: '#1a5c8c', vein: '#ffffff', stem: '#1a5c8c', accent: '#c8f6ff' },
  { id: 'night', name: 'Nebulosa', cost: 32, top: '#b18cff', mid: '#6d3fd6', bot: '#2e1478', stroke: '#160842', vein: '#ffec8c', stem: '#2e1478', accent: '#ffe066' },
  { id: 'gold', name: 'Hoja de Oro', cost: 45, top: '#fff3a8', mid: '#ffd23f', bot: '#c98a0c', stroke: '#6b4100', vein: '#ffffe6', stem: '#6b4100', accent: '#ffffff' }
];

export const MISSION_DEFS = [
  { id: 'jumps', icon: '🛝', short: 'Rampas', targets: [2, 3, 4, 5], text: (t) => `Salta ${t} rampas` },
  { id: 'coins', icon: '🪙', short: 'Monedas', targets: [120, 150, 200, 260], text: (t) => `Junta ${t} monedas` },
  { id: 'dodgeStreak', icon: '💨', short: 'Seguidos', targets: [4, 5, 6, 8], text: (t) => `Esquiva ${t} obstáculos seguidos` },
  { id: 'gems', icon: '💎', short: 'Gemas', targets: [2, 3, 4, 5], text: (t) => `Consigue ${t} gemas` },
  { id: 'nearMiss', icon: '🔥', short: 'Roces', targets: [2, 3, 4, 6], text: (t) => `Haz ${t} roces al límite` },
  { id: 'boosts', icon: '🌊', short: 'Corrientes', targets: [3, 4, 5, 7], text: (t) => `Usa ${t} corrientes rápidas` },
  { id: 'air', icon: '🪂', short: 'Aire', unit: 's', targets: [3, 4, 5, 7], text: (t) => `Vuela ${t} s en el aire` },
  { id: 'distance', icon: '📏', short: 'Distancia', unit: 'm', targets: [600, 900, 1200, 1500], text: (t) => `Recorre ${t} m` },
  { id: 'noHit', icon: '🛡️', short: 'Sin chocar', unit: 'm', targets: [300, 450, 600, 800], text: (t) => `Llega a ${t} m sin chocar` },
  { id: 'powerups', icon: '🧲', short: 'Power-ups', targets: [1, 2, 2, 3], text: (t) => (t === 1 ? 'Recoge 1 power-up' : `Recoge ${t} power-ups`) }
];

export const MISSION_REWARD_GEMS = 2;
export const MISSION_ALL_BONUS_GEMS = 3;

export function clampInt(v, min, max) {
  return Math.max(min, Math.min(max, Math.floor(v)));
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpColor(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function easeInOutCos(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));
}

export function formatNum(n) {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.floor(n));
}

export function defaultSave() {
  const maps = {};
  for (const m of MAPS) {
    maps[m.id] = { best: 0, done: false, unlocked: m.unlockCost === 0 };
  }
  return {
    coins: 0,
    gems: 0,
    bestDist: 0,
    map1Completed: false,
    sound: true,
    levels: { liana: 1, hoja: 1, ingresos: 1 },
    maps,
    selectedMap: 'arroyo',
    koalaSkin: 'classic',
    leafSkin: 'classic',
    ownedKoala: ['classic'],
    ownedLeaf: ['classic']
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const s = defaultSave();
    const finiteInt = (v) => (Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
    s.coins = finiteInt(parsed.coins);
    s.gems = finiteInt(parsed.gems);
    s.sound = parsed.sound !== false;
    s.levels = {
      liana: clampInt(parsed.levels?.liana ?? 1, 1, MAX_LVL),
      hoja: clampInt(parsed.levels?.hoja ?? 1, 1, MAX_LVL),
      ingresos: clampInt(parsed.levels?.ingresos ?? 1, 1, MAX_LVL)
    };
    for (const m of MAPS) {
      const p = parsed.maps?.[m.id];
      if (p) {
        s.maps[m.id] = {
          best: finiteInt(p.best),
          done: Boolean(p.done),
          unlocked: Boolean(p.unlocked) || m.unlockCost === 0
        };
      }
    }
    s.maps.arroyo.best = Math.max(s.maps.arroyo.best, finiteInt(parsed.bestDist));
    if (parsed.map1Completed) s.maps.arroyo.done = true;
    s.bestDist = s.maps.arroyo.best;
    s.map1Completed = s.maps.arroyo.done;
    if (MAPS.some((m) => m.id === parsed.selectedMap)) s.selectedMap = parsed.selectedMap;

    const validK = new Set(KOALA_SKINS.map((k) => k.id));
    const validL = new Set(LEAF_SKINS.map((k) => k.id));
    s.ownedKoala = Array.from(new Set(['classic', ...(Array.isArray(parsed.ownedKoala) ? parsed.ownedKoala : [])])).filter((id) => validK.has(id));
    s.ownedLeaf = Array.from(new Set(['classic', ...(Array.isArray(parsed.ownedLeaf) ? parsed.ownedLeaf : [])])).filter((id) => validL.has(id));
    s.koalaSkin = s.ownedKoala.includes(parsed.koalaSkin) ? parsed.koalaSkin : 'classic';
    s.leafSkin = s.ownedLeaf.includes(parsed.leafSkin) ? parsed.leafSkin : 'classic';
    return s;
  } catch {
    return defaultSave();
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage unavailable
  }
}

export function getMapById(id) {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}

export function isPrevMapDone(save, map) {
  if (map.infinite) return true;
  const i = MAPS.indexOf(map);
  return i <= 0 || save.maps[MAPS[i - 1].id].done;
}

export function getActiveKoalaSkin(save) {
  return KOALA_SKINS.find((k) => k.id === save.koalaSkin) || KOALA_SKINS[0];
}

export function getActiveLeafSkin(save) {
  return LEAF_SKINS.find((k) => k.id === save.leafSkin) || LEAF_SKINS[0];
}

// Rebalanced 3D speed curve: Lv 8 HOJA feels crisp, fast, and controllable (119 km/h vs old 159 km/h)
export function getStats(save) {
  const lianaLv = save.levels.liana;
  const hojaLv = save.levels.hoja;
  const incLv = save.levels.ingresos;
  return {
    launchMaxSpeed: 60 + (lianaLv - 1) * 5.0,  // Lv1: 60 -> Lv8: 95 km/h
    sledMaxSpeed: 84 + (hojaLv - 1) * 5.0,     // Lv1: 84 -> Lv8: 119 km/h
    dragPerSec: Math.max(1.15, 2.55 - (hojaLv - 1) * 0.20),
    incomeMult: INCOME_MULT[incLv - 1]
  };
}

export const INFINITE_BIOME_SPAN = 450; // meters per biome zone in Infinite mode

export function getInfiniteBiomePalette(meters) {
  const m = Math.max(0, meters);
  const list = INFINITE_BIOMES;
  const zoneFloat = m / INFINITE_BIOME_SPAN;
  const idx = Math.floor(zoneFloat) % list.length;
  const nextIdx = (idx + 1) % list.length;
  const within = m - Math.floor(zoneFloat) * INFINITE_BIOME_SPAN;
  const fadeStart = INFINITE_BIOME_SPAN - 70;
  const t = within > fadeStart ? clamp((within - fadeStart) / 70, 0, 1) : 0;
  const a = list[idx];
  const b = list[nextIdx];
  return {
    name: t > 0.5 ? b.name : a.name,
    scenery: t > 0.5 ? b.scenery : a.scenery,
    skyTop: lerpColor(a.skyTop, b.skyTop, t),
    skyBot: lerpColor(a.skyBot, b.skyBot, t),
    fog: lerpColor(a.fog, b.fog, t),
    sun: lerpColor(a.sun, b.sun, t),
    mtnFar: lerpColor(a.mtnFar, b.mtnFar, t),
    mtnNear: lerpColor(a.mtnNear, b.mtnNear, t),
    grassA: lerpColor(a.grassA, b.grassA, t),
    grassB: lerpColor(a.grassB, b.grassB, t),
    shoreA: lerpColor(a.shoreA, b.shoreA, t),
    shoreB: lerpColor(a.shoreB, b.shoreB, t),
    waterA: lerpColor(a.waterA, b.waterA, t),
    waterB: lerpColor(a.waterB, b.waterB, t),
    cliffHeight: lerp(a.cliffHeight, b.cliffHeight, t),
    aurora: lerp(a.aurora || 0, b.aurora || 0, t),
    ambientNight: lerp(a.ambientNight || 0, b.ambientNight || 0, t)
  };
}

export function biomeAt(map, meters) {
  if (map.infinite) {
    const idx = Math.floor(Math.max(0, meters) / INFINITE_BIOME_SPAN) % INFINITE_BIOMES.length;
    return INFINITE_BIOMES[idx];
  }
  let b = map.biomes[0];
  for (const cand of map.biomes) {
    if (meters >= cand.start) b = cand;
  }
  return b;
}

export function getBiomePalette(map, meters) {
  if (map.infinite) return getInfiniteBiomePalette(meters);
  const list = map.biomes;
  let a = list[0];
  let b = list[0];
  let t = 0;
  for (let i = 0; i < list.length - 1; i++) {
    if (meters >= list[i].start) {
      a = list[i];
      b = list[i + 1];
      const fadeStart = b.start - 70;
      t = meters > fadeStart ? clamp((meters - fadeStart) / 70, 0, 1) : 0;
    }
  }
  if (meters >= list[list.length - 1].start) {
    a = list[list.length - 1];
    b = a;
    t = 0;
  }
  return {
    name: t > 0.5 ? b.name : a.name,
    scenery: t > 0.5 ? b.scenery : a.scenery,
    skyTop: lerpColor(a.skyTop, b.skyTop, t),
    skyBot: lerpColor(a.skyBot, b.skyBot, t),
    fog: lerpColor(a.fog, b.fog, t),
    sun: lerpColor(a.sun, b.sun, t),
    mtnFar: lerpColor(a.mtnFar, b.mtnFar, t),
    mtnNear: lerpColor(a.mtnNear, b.mtnNear, t),
    grassA: lerpColor(a.grassA, b.grassA, t),
    grassB: lerpColor(a.grassB, b.grassB, t),
    shoreA: lerpColor(a.shoreA, b.shoreA, t),
    shoreB: lerpColor(a.shoreB, b.shoreB, t),
    waterA: lerpColor(a.waterA, b.waterA, t),
    waterB: lerpColor(a.waterB, b.waterB, t),
    cliffHeight: lerp(a.cliffHeight, b.cliffHeight, t),
    aurora: lerp(a.aurora || 0, b.aurora || 0, t),
    ambientNight: lerp(a.ambientNight || 0, b.ambientNight || 0, t)
  };
}

// =========================================================================
// DETERMINISTIC PARAMETRIZED TRACK GENERATOR (IDENTICAL LAYOUT TO 2D)
// =========================================================================
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addWhirlpool(segs, center, x) {
  for (let k = -1; k <= 1; k++) {
    const s = segs[center + k];
    if (s) s.hazards.push({ type: 'whirlpool', x, w: 0.46, center: k === 0 });
  }
}

function placeScenery(kind, rng, side, seg, i) {
  const push = (type, xMin, xRange, sMin, sRange) => {
    seg.scenery.push({ type, x: side * (xMin + rng() * xRange), s: sMin + rng() * sRange });
  };
  if (kind === 'mangrove') {
    if (rng() < 0.34) push('mangrove', 1.48, 1.4, 0.85, 0.5);
    else if (rng() < 0.22) push('fern', 1.14, 0.32, 0.8, 0.5);
    else if (rng() < 0.14) push('palm', 1.58, 1.3, 0.9, 0.4);
  } else if (kind === 'jungle') {
    if (rng() < 0.36) push('palm', 1.5, 1.5, 0.85, 0.5);
    else if (rng() < 0.24) push('fern', 1.12, 0.35, 0.85, 0.5);
    else if (rng() < 0.1) push('hut', 2.1, 0.6, 0.95, 0.2);
  } else if (kind === 'swamp') {
    if (rng() < 0.32) push('mangrove', 1.5, 1.5, 0.9, 0.5);
    else if (rng() < 0.2) push('reeds', 1.12, 0.18, 0.85, 0.4);
    else if (rng() < 0.12) push('lantern', 1.28, 0, 1, 0);
  } else if (kind === 'pines') {
    if (rng() < 0.42) push(rng() < 0.65 ? 'snowpine' : 'pine', 1.5, 1.5, 0.85, 0.55);
    else if (rng() < 0.08) push('igloo', 2.1, 0.7, 0.9, 0.25);
    else if (i % 5 === 0 && rng() < 0.5) push('lantern', 1.28, 0, 1, 0);
  } else if (kind === 'ice') {
    if (rng() < 0.32) push('iceCrystal', 1.42, 1.4, 0.85, 0.6);
    else if (rng() < 0.24) push('snowpine', 1.6, 1.4, 0.8, 0.45);
    else if (rng() < 0.07) push('igloo', 2.1, 0.7, 0.9, 0.25);
  } else if (kind === 'crystal') {
    if (rng() < 0.42) push('iceCrystal', 1.4, 1.5, 0.9, 0.7);
    else if (rng() < 0.14) push('snowpine', 1.7, 1.3, 0.8, 0.4);
  }
}

export function buildTrack(map) {
  const rng = mulberry32(map.seed);
  const segs = [];
  const minGap = map.minObsGap;
  const obsType = (p) => (rng() < p ? map.obstacles[0] : map.obstacles[1]);

  for (let i = 0; i < NUM_SEGS; i++) {
    segs.push({
      idx: i,
      z: i * SEG_LEN,
      y: 0,
      curve: 0,
      items: [],
      scenery: [],
      boosts: [],
      hazards: [],
      arch: null
    });
  }

  let curIdx = 12;
  while (curIdx < NUM_SEGS - 60) {
    const enter = 14 + Math.floor(rng() * 14);
    const hold = 24 + Math.floor(rng() * 34);
    const exit = 14 + Math.floor(rng() * 14);
    const amp = (curIdx < 40 ? 1.2 : map.curveAmp) * (rng() < 0.5 ? -1 : 1) * (0.35 + rng() * 0.65);
    for (let k = 0; k < enter && curIdx + k < NUM_SEGS; k++) {
      segs[curIdx + k].curve = amp * easeInOutCos(k / enter);
    }
    for (let k = 0; k < hold && curIdx + enter + k < NUM_SEGS; k++) {
      segs[curIdx + enter + k].curve = amp;
    }
    for (let k = 0; k < exit && curIdx + enter + hold + k < NUM_SEGS; k++) {
      segs[curIdx + enter + hold + k].curve = amp * (1 - easeInOutCos(k / exit));
    }
    curIdx += enter + hold + exit + 12 + Math.floor(rng() * 18);
  }

  let y = 0;
  let hillStart = 0;
  let hillEnd = 36;
  let hillFrom = 0;
  let hillTo = -360;
  for (let i = 0; i < NUM_SEGS; i++) {
    if (i >= hillEnd) {
      hillStart = i;
      const len = 38 + Math.floor(rng() * 34);
      hillEnd = i + len;
      hillFrom = y;
      const drop = -len * 14;
      const wave = (rng() - 0.35) * 620;
      hillTo = hillFrom + drop + wave;
    }
    const t = easeInOutCos((i - hillStart) / Math.max(1, hillEnd - hillStart));
    y = lerp(hillFrom, hillTo, t);
    segs[i].y = y;
  }

  segs[3].arch = { type: 'start', label: `MAPA ${map.num} · ${map.shortName}` };
  segs[200].arch = { type: 'milestone', label: '500m' };
  segs[400].arch = { type: 'milestone', label: '1000m' };
  segs[GOAL_SEG].arch = { type: 'goal', label: 'META 1500m' };

  if (!map.legacyScenery) {
    for (let i = 2; i < NUM_SEGS - 10; i++) {
      const kind = biomeAt(map, i * METERS_PER_SEG).scenery;
      for (const side of [-1, 1]) placeScenery(kind, rng, side, segs[i], i);
    }
  }

  for (let i = 2; map.legacyScenery && i < NUM_SEGS - 10; i++) {
    const meters = i * METERS_PER_SEG;
    for (const side of [-1, 1]) {
      if (meters < 450) {
        if (i % 4 === 0 && rng() < 0.72) {
          segs[i].scenery.push({ type: 'fence', x: side * (1.22 + rng() * 0.06), s: 1 });
        }
        if (rng() < 0.38) {
          segs[i].scenery.push({ type: 'eucalyptus', x: side * (1.55 + rng() * 1.45), s: 0.85 + rng() * 0.55 });
        } else if (rng() < 0.14) {
          segs[i].scenery.push({ type: 'lantern', x: side * 1.28, s: 1 });
        } else if (rng() < 0.22) {
          segs[i].scenery.push({ type: 'reeds', x: side * (1.12 + rng() * 0.18), s: 0.8 + rng() * 0.45 });
        }
      } else if (meters < 950) {
        if (rng() < 0.32) {
          segs[i].scenery.push({ type: 'redrock', x: side * (1.45 + rng() * 1.3), s: 0.9 + rng() * 0.8 });
        } else if (rng() < 0.22) {
          segs[i].scenery.push({ type: 'eucalyptus', x: side * (1.65 + rng() * 1.35), s: 0.78 + rng() * 0.42 });
        } else if (rng() < 0.16) {
          segs[i].scenery.push({ type: 'reeds', x: side * (1.1 + rng() * 0.14), s: 0.85 + rng() * 0.4 });
        }
      } else {
        if (rng() < 0.26) {
          segs[i].scenery.push({ type: rng() < 0.55 ? 'blossomPink' : 'blossomAmber', x: side * (1.45 + rng() * 1.5), s: 0.88 + rng() * 0.55 });
        } else if (rng() < 0.15) {
          segs[i].scenery.push({ type: 'eucalyptus', x: side * (1.6 + rng() * 1.5), s: 0.9 + rng() * 0.5 });
        } else if (rng() < 0.08) {
          segs[i].scenery.push({ type: 'cabin', x: side * (2.15 + rng() * 0.65), s: 1.0 + rng() * 0.2 });
        } else if (rng() < 0.12) {
          segs[i].scenery.push({ type: 'lantern', x: side * 1.28, s: 1 });
        }
      }
    }
  }

  const lanes = [-0.58, 0, 0.58];
  let idx = 18;
  let lastObsIdx = 12;
  let nextPowerupIdx = 44;
  let powerupToggle = 0;
  while (idx < GOAL_SEG - 12) {
    const meters = idx * METERS_PER_SEG;
    const difficulty = clamp(meters / 1500 + map.diffBoost, 0, 1.4);

    if (idx >= nextPowerupIdx && idx < GOAL_SEG - 25) {
      const pLane = lanes[Math.floor(rng() * 3)];
      const pType = powerupToggle % 2 === 0 ? 'magnet' : 'shield';
      powerupToggle += 1;
      segs[Math.min(GOAL_SEG - 8, idx + 4)].items.push({
        type: pType,
        x: pLane,
        y: 22,
        collected: false
      });
      nextPowerupIdx = idx + 75 + Math.floor(rng() * 35);
    }

    const roll = rng();
    if (roll < 0.28) {
      const isDouble = idx > 30 && rng() < 0.42;
      const activeLanes = isDouble
        ? (rng() < 0.5 ? [lanes[0], lanes[1]] : [lanes[1], lanes[2]])
        : [lanes[Math.floor(rng() * 3)]];
      const len = isDouble ? 5 + Math.floor(rng() * 2) : 4 + Math.floor(rng() * 2);
      for (let k = 0; k < len && idx + k < GOAL_SEG - 6; k++) {
        for (const bLane of activeLanes) {
          segs[idx + k].boosts.push({ x: bLane, w: isDouble ? 0.52 : 0.48, double: isDouble });
          segs[idx + k].items.push({ type: 'coin', x: bLane, y: 18, collected: false });
        }
      }
      const segTarget = idx + 1;
      const otherLanes = lanes.filter((l) => activeLanes.every((a) => Math.abs(l - a) > 0.3));
      if (otherLanes.length > 0 && idx >= 28 && segTarget < GOAL_SEG - 6 && segTarget - lastObsIdx >= minGap && rng() < 0.45) {
        const blockLane = otherLanes[Math.floor(rng() * otherLanes.length)];
        if (map.hazard === 'whirlpool' && rng() < 0.5) {
          addWhirlpool(segs, segTarget, blockLane);
        } else {
          segs[segTarget].items.push({ type: obsType(0.5), x: blockLane, y: 0, hit: false });
        }
        lastObsIdx = segTarget;
      }
      idx += len + 11;
    } else if (roll < 0.46) {
      const lane = lanes[Math.floor(rng() * 3)];
      segs[idx].items.push({ type: 'ramp', x: lane, y: 0, used: false });
      for (let k = 1; k <= 6 && idx + k < GOAL_SEG - 6; k++) {
        const arcY = Math.sin((k / 6) * Math.PI) * 145 + 24;
        segs[idx + k].items.push({
          type: k === 3 && rng() < 0.55 ? 'gem' : 'coin',
          x: lane,
          y: arcY,
          collected: false
        });
      }
      const segTarget = idx + 3;
      if (idx >= 28 && segTarget < GOAL_SEG - 6 && segTarget - lastObsIdx >= minGap && rng() < 0.6) {
        segs[segTarget].items.push({ type: map.lowObstacle, x: lane, y: 0, hit: false });
        lastObsIdx = segTarget;
      }
      idx += 16;
    } else if (roll < 0.72) {
      const startLane = lanes[Math.floor(rng() * 3)];
      const endLane = lanes[Math.floor(rng() * 3)];
      const count = 6;
      for (let k = 0; k < count && idx + k < GOAL_SEG - 6; k++) {
        const cx = lerp(startLane, endLane, k / (count - 1));
        segs[idx + k].items.push({
          type: k === count - 1 && rng() < 0.48 ? 'gem' : 'coin',
          x: cx,
          y: 16,
          collected: false
        });
      }
      const segTarget = idx + 3;
      if (idx >= 28 && segTarget < GOAL_SEG - 6 && segTarget - lastObsIdx >= minGap && rng() < 0.55 + difficulty * 0.15) {
        const safeClear = lerp(startLane, endLane, 0.5);
        const candidates = lanes.filter((l) => Math.abs(l - safeClear) > 0.42);
        if (candidates.length > 0) {
          segs[segTarget].items.push({
            type: obsType(0.55),
            x: candidates[Math.floor(rng() * candidates.length)],
            y: 0,
            hit: false
          });
          lastObsIdx = segTarget;
        }
      }
      idx += 13;
    } else {
      const safeLane = lanes[Math.floor(rng() * 3)];
      if (idx >= 28 && idx < GOAL_SEG - 6 && idx - lastObsIdx >= minGap) {
        const blocked = lanes.filter((l) => l !== safeLane);
        const blockCount = rng() < 0.28 + difficulty * 0.2 ? 2 : 1;
        for (let b = 0; b < blockCount; b++) {
          const obsX = blocked[b] + (rng() - 0.5) * 0.08;
          if (map.hazard === 'whirlpool' && b === 1 && rng() < 0.6) {
            addWhirlpool(segs, idx, blocked[b]);
          } else {
            segs[idx].items.push({ type: obsType(0.58), x: obsX, y: 0, hit: false });
          }
        }
        lastObsIdx = idx;
      }
      for (let k = -1; k <= 2; k++) {
        if (idx + k >= 0 && idx + k < GOAL_SEG - 6) {
          segs[idx + k].items.push({
            type: k === 1 && rng() < 0.3 ? 'gem' : 'coin',
            x: safeLane,
            y: 18,
            collected: false
          });
        }
      }
      idx += Math.max(13, 16 - Math.floor(difficulty * 2));
    }
  }

  for (const seg of segs) {
    for (const it of seg.items) {
      if (it.type === 'croc') {
        it.baseX = it.x;
        it.phase = rng() * Math.PI * 2;
        it.swayAmp = 0.12 + rng() * 0.06;
      }
    }
  }

  return segs;
}

// =========================================================================
// PROCEDURAL WEB AUDIO ENGINE
// =========================================================================
export class SoundFX {
  constructor(getEnabled) {
    this.getEnabled = getEnabled;
    this.ctx = null;
    this.coinStreak = 0;
    this.lastCoinAt = 0;
    this.lastStretchStep = -1;
  }

  unlock() {
    if (!this.getEnabled()) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, endFreq, dur, type = 'sine', vol = 0.14, delay = 0) {
    if (!this.getEnabled() || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol = 0.09, filterFreq = 900) {
    if (!this.getEnabled() || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  stretch(power) {
    const step = Math.floor(power * 10);
    if (step !== this.lastStretchStep && step > 0) {
      this.lastStretchStep = step;
      this.tone(180 + step * 30, 210 + step * 32, 0.06, 'triangle', 0.055);
    }
  }

  launch(perfect) {
    this.lastStretchStep = -1;
    this.tone(150, 520, 0.16, 'triangle', 0.16);
    this.tone(240, 120, 0.24, 'sine', 0.11, 0.06);
    this.noise(0.18, 0.08, 1200);
    if (perfect) {
      this.tone(587, 587, 0.14, 'triangle', 0.12, 0.05);
      this.tone(880, 1046, 0.22, 'triangle', 0.12, 0.12);
    }
  }

  coin() {
    const now = performance.now();
    if (now - this.lastCoinAt < 480) {
      this.coinStreak = Math.min(8, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinAt = now;
    const base = 660 + this.coinStreak * 55;
    this.tone(base, base * 1.25, 0.09, 'sine', 0.12);
    this.tone(base * 1.5, base * 1.5, 0.12, 'triangle', 0.07, 0.04);
  }

  gem() {
    this.tone(784, 784, 0.12, 'triangle', 0.13, 0);
    this.tone(1046, 1046, 0.14, 'triangle', 0.12, 0.06);
    this.tone(1318, 1568, 0.24, 'sine', 0.12, 0.12);
  }

  boost() {
    this.tone(280, 740, 0.26, 'sawtooth', 0.065);
    this.tone(420, 980, 0.24, 'triangle', 0.09, 0.03);
    this.noise(0.22, 0.08, 1600);
  }

  doubleBoost() {
    this.tone(300, 920, 0.28, 'sawtooth', 0.065, 0);
    this.tone(460, 1220, 0.26, 'triangle', 0.1, 0.025);
    this.noise(0.24, 0.09, 1900);
  }

  jump() {
    this.tone(240, 560, 0.22, 'sine', 0.13);
    this.noise(0.14, 0.07, 1300);
  }

  splash() {
    this.noise(0.22, 0.11, 800);
    this.tone(210, 95, 0.16, 'sine', 0.08);
  }

  hit() {
    this.tone(160, 62, 0.22, 'square', 0.1);
    this.noise(0.2, 0.13, 420);
  }

  upgrade() {
    this.tone(440, 440, 0.09, 'triangle', 0.13, 0);
    this.tone(554, 554, 0.09, 'triangle', 0.13, 0.07);
    this.tone(659, 880, 0.2, 'triangle', 0.13, 0.14);
  }

  nearMiss(streak) {
    const s = Math.min(8, Math.max(1, streak));
    const f1 = 540 + s * 90;
    const f2 = 810 + s * 115;
    this.tone(f1, f1 * 1.12, 0.08, 'triangle', 0.13, 0);
    this.tone(f2, f2 * 1.16, 0.14, 'sine', 0.13, 0.055);
  }

  powerup(kind) {
    if (kind === 'magnet') {
      this.tone(440, 587, 0.1, 'triangle', 0.13, 0);
      this.tone(587, 784, 0.11, 'triangle', 0.13, 0.06);
      this.tone(880, 1174, 0.18, 'sine', 0.12, 0.12);
    } else {
      this.tone(523, 784, 0.1, 'sine', 0.12, 0);
      this.tone(784, 1046, 0.12, 'sine', 0.12, 0.05);
      this.tone(1174, 1568, 0.2, 'triangle', 0.11, 0.1);
    }
  }

  shieldPop() {
    this.noise(0.16, 0.11, 1400);
    this.tone(520, 260, 0.12, 'sine', 0.12, 0);
    this.tone(660, 990, 0.18, 'triangle', 0.11, 0.05);
  }

  missionDone() {
    this.tone(587, 587, 0.08, 'triangle', 0.12, 0);
    this.tone(880, 880, 0.1, 'triangle', 0.12, 0.06);
    this.tone(1174, 1318, 0.2, 'sine', 0.12, 0.12);
  }

  goal() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    const delays = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    notes.forEach((n, i) => {
      this.tone(n, n, i === notes.length - 1 ? 0.42 : 0.14, 'triangle', 0.14, delays[i]);
    });
  }
}
