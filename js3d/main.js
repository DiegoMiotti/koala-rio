import * as THREE from '../vendor/three.module.min.js';
import {
  MAPS,
  KOALA_SKINS,
  LEAF_SKINS,
  SEG_LEN,
  WORLD_PER_METER,
  NUM_SEGS,
  SPEED_TO_MPS,
  MAX_LVL,
  UPGRADE_COSTS,
  MISSION_DEFS,
  MISSION_REWARD_GEMS,
  MISSION_ALL_BONUS_GEMS,
  isObstacle,
  clamp,
  clampInt,
  lerp,
  formatNum,
  loadSave,
  persistSave,
  getMapById,
  isPrevMapDone,
  getActiveKoalaSkin,
  getActiveLeafSkin,
  getStats,
  getBiomePalette,
  buildTrack,
  SoundFX
} from './game-data.js';
import {
  AIR_Y_SCALE,
  LEAD_SEGS,
  disposeObject3D,
  buildRiverSpine,
  sampleSpine,
  createWaterMesh,
  createTerrainMesh,
  createBoostMeshes,
  createWhirlpoolMeshes,
  createSkyDome,
  createClouds,
  WeatherSystem3D,
  ParticleSystem3D
} from './world.js';
import {
  createPlayerRig,
  createDockAndSlingshot,
  buildArches,
  buildRiverItems,
  buildSceneryInstances
} from './models.js';
import {
  InfiniteRiverManager,
  getInfiniteDifficultyTier,
  getInfiniteWeatherAt
} from './infinite.js';

// =========================================================================
// DOM REFERENCES
// =========================================================================
const canvas = document.getElementById('gameCanvas');
const gameRoot = document.getElementById('gameRoot');
const floatingLayer = document.getElementById('floatingLayer');
const webglFallback = document.getElementById('webglFallback');

const el = {
  hubHud: document.getElementById('hubHud'),
  launchHud: document.getElementById('launchHud'),
  playingHud: document.getElementById('playingHud'),
  summaryModal: document.getElementById('summaryModal'),
  settingsModal: document.getElementById('settingsModal'),
  skinsModal: document.getElementById('skinsModal'),

  hubCoins: document.getElementById('hubCoins'),
  hubGems: document.getElementById('hubGems'),
  hubTitleWrap: document.getElementById('hubTitleWrap'),
  sandboxBadge: document.getElementById('sandboxBadge'),
  mapPrevBtn: document.getElementById('mapPrevBtn'),
  mapNextBtn: document.getElementById('mapNextBtn'),
  mapBadge: document.getElementById('mapBadge'),
  mapName: document.getElementById('mapName'),
  mapCheck: document.getElementById('mapCheck'),
  hubRecord: document.getElementById('hubRecord'),
  mapLockNote: document.getElementById('mapLockNote'),
  playBtn: document.getElementById('playBtn'),
  trySandboxBtn: document.getElementById('trySandboxBtn'),
  swipeHint: document.getElementById('swipeHint'),

  cardLiana: document.getElementById('cardLiana'),
  cardHoja: document.getElementById('cardHoja'),
  cardIngresos: document.getElementById('cardIngresos'),
  lvlLiana: document.getElementById('lvlLiana'),
  lvlHoja: document.getElementById('lvlHoja'),
  lvlIngresos: document.getElementById('lvlIngresos'),
  statLiana: document.getElementById('statLiana'),
  statHoja: document.getElementById('statHoja'),
  statIngresos: document.getElementById('statIngresos'),
  pipsLiana: document.getElementById('pipsLiana'),
  pipsHoja: document.getElementById('pipsHoja'),
  pipsIngresos: document.getElementById('pipsIngresos'),
  buyLiana: document.getElementById('buyLiana'),
  buyHoja: document.getElementById('buyHoja'),
  buyIngresos: document.getElementById('buyIngresos'),

  skinsBtn: document.getElementById('skinsBtn'),
  skinsGems: document.getElementById('skinsGems'),
  skinTabKoala: document.getElementById('skinTabKoala'),
  skinTabLeaf: document.getElementById('skinTabLeaf'),
  skinGrid: document.getElementById('skinGrid'),
  skinsCloseBtn: document.getElementById('skinsCloseBtn'),

  launchCoins: document.getElementById('launchCoins'),
  launchPct: document.getElementById('launchPct'),
  launchBarFill: document.getElementById('launchBarFill'),
  launchTag: document.getElementById('launchTag'),
  launchMissions: document.getElementById('launchMissions'),
  dragGuide: document.getElementById('dragGuide'),
  backToHubBtn: document.getElementById('backToHubBtn'),

  runCoins: document.getElementById('runCoins'),
  runGems: document.getElementById('runGems'),
  comboPill: document.getElementById('comboPill'),
  magnetPill: document.getElementById('magnetPill'),
  shieldPill: document.getElementById('shieldPill'),
  missionTracker: document.getElementById('missionTracker'),
  distanceReadout: document.getElementById('distanceReadout'),
  biomePill: document.getElementById('biomePill'),
  infiniteHudRow: document.getElementById('infiniteHudRow'),
  livesReadout: document.getElementById('livesReadout'),
  tierReadout: document.getElementById('tierReadout'),
  eventBanner: document.getElementById('eventBanner'),
  progressRail: document.getElementById('progressRail'),
  progressFill: document.getElementById('progressFill'),
  progressMarker: document.getElementById('progressMarker'),
  speedoVal: document.getElementById('speedoVal'),
  speedoArc: document.getElementById('speedoArc'),
  steerLeftBtn: document.getElementById('steerLeftBtn'),
  steerRightBtn: document.getElementById('steerRightBtn'),

  summaryTitle: document.getElementById('summaryTitle'),
  newRecordPill: document.getElementById('newRecordPill'),
  sumDist: document.getElementById('sumDist'),
  sumBest: document.getElementById('sumBest'),
  sumSpeed: document.getElementById('sumSpeed'),
  sumAir: document.getElementById('sumAir'),
  sumCoins: document.getElementById('sumCoins'),
  sumMult: document.getElementById('sumMult'),
  sumGems: document.getElementById('sumGems'),
  summaryMissions: document.getElementById('summaryMissions'),
  retryBtn: document.getElementById('retryBtn'),
  toHubBtn: document.getElementById('toHubBtn'),
  upgradeBadge: document.getElementById('upgradeBadge'),

  hubSettingsBtn: document.getElementById('hubSettingsBtn'),
  launchSettingsBtn: document.getElementById('launchSettingsBtn'),
  playSettingsBtn: document.getElementById('playSettingsBtn'),
  settingsTitle: document.getElementById('settingsTitle'),
  soundToggleBtn: document.getElementById('soundToggleBtn'),
  camToggleBtn: document.getElementById('camToggleBtn'),
  qualityToggleBtn: document.getElementById('qualityToggleBtn'),
  sandboxToggleBtn: document.getElementById('sandboxToggleBtn'),
  resumeBtn: document.getElementById('resumeBtn'),
  restartRunBtn: document.getElementById('restartRunBtn'),
  pauseToHubBtn: document.getElementById('pauseToHubBtn')
};

// =========================================================================
// GAME STATE & SAVE (WITH OPTIONAL NON-DESTRUCTIVE SANDBOX MODE)
// =========================================================================
let save = loadSave();
let realSaveBackup = null;
const sfx = new SoundFX(() => save.sound);

function curMap() {
  return getMapById(save.selectedMap);
}

function isInfinite() {
  return Boolean(curMap().infinite);
}

function saveProgress() {
  if (state.sandboxMode) return; // Never overwrite real localStorage during sandbox preview!
  persistSave(save);
}

let track = null;
let spine = null;
let infRiver = null;

const state = {
  mode: 'hub', // 'hub' | 'launch' | 'playing' | 'summary'
  paused: false,
  skinsOpen: false,
  skinTab: 'koala',
  sandboxMode: false,
  time: 0,
  width: 390,
  height: 680,
  camMode: 'dynamic', // 'dynamic' | 'close'
  highQuality: true,

  // Run physics
  posZ: 0,
  playerX: 0,
  steerVel: 0,
  speed: 0,
  maxRunSpeed: 0,
  airY: 0,
  airVy: 0,
  airTime: 0,
  runAirTotal: 0,
  squash: 1,
  invuln: 0,
  boostTimer: 0,
  doubleBoostTimer: 0,
  comboStreak: 0,
  comboTimer: 0,
  nearMissFlash: 0,
  magnetTimer: 0,
  whirlpoolTimer: 0,
  hasShield: false,
  shake: 0,
  goalCelebrated: false,
  goalFinishing: false,
  finishTimer: 0,

  // Infinite survival mode
  lives: 3,
  infTier: 1,
  lastInfMilestone: 0,
  activeWeather: null,

  // Run counters
  runCoins: 0,
  runGems: 0,
  runAirBonus: 0,
  distMeters: 0,
  lastDistMilestone: 0,
  runMissions: [],
  runMissionGems: 0,
  missionJumps: 0,
  missionDodgeStreak: 0,
  missionBestDodge: 0,
  missionNearMiss: 0,
  missionBoosts: 0,
  missionPowerups: 0,
  missionHitCount: 0,
  missionNoHitDist: 0,
  lastBoostSeg: -1,

  // Launch slingshot
  pullPower: 0,
  pullTarget: 0,
  isPulling: false,
  pullPointerId: null,
  pullStartY: 0,
  launchKeyDown: false,
  perfectLaunch: false,
  hubSwipePointerId: null,
  hubSwipeStartY: 0,

  // Steering inputs
  leftPointers: new Set(),
  rightPointers: new Set(),
  keyLeft: false,
  keyRight: false,

  bannerTimer: 0,
  splashAccum: 0
};

// =========================================================================
// THREE.JS SCENE SETUP
// =========================================================================
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
} catch (err) {
  console.error('WebGL init failed:', err);
  if (webglFallback) webglFallback.classList.remove('hidden');
  throw err;
}

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const fog = new THREE.Fog(0xbce8f4, 78, 215);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(58, 1, 0.25, 360);

// Warm vibrant outdoor lighting
const hemiLight = new THREE.HemisphereLight(0xb2e8ff, 0x5c8c42, 1.2);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5d6, 1.45);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 95;
sunLight.shadow.camera.left = -26;
sunLight.shadow.camera.right = 26;
sunLight.shadow.camera.top = 26;
sunLight.shadow.camera.bottom = -26;
sunLight.shadow.bias = -0.0012;
scene.add(sunLight);
scene.add(sunLight.target);

const fillLight = new THREE.DirectionalLight(0xfff2dc, 0.65);
fillLight.position.set(-10, 14, -18);
scene.add(fillLight);

// Persistent Sky, Weather & Particle systems
const sky = createSkyDome();
scene.add(sky.mesh);
const weather = new WeatherSystem3D(scene);
const particles = new ParticleSystem3D(scene);

// Dynamic per-map world objects
let worldGroup = null;
let water = null;
let boosts = null;
let whirlpools = null;
let clouds = null;
let dockSlingshot = null;
let riverItems = null;
let playerRig = null;

function getTrackSeg(segIdx) {
  if (isInfinite() && infRiver) return infRiver.getSeg(segIdx);
  if (!track) return null;
  return track[clampInt(segIdx, 0, NUM_SEGS - 1)] || null;
}

function sampleActiveSpine(segFloat, out = null) {
  if (isInfinite() && infRiver) return infRiver.sampleSpine(segFloat, out);
  return sampleSpine(spine, segFloat, out);
}

function getDockSpineArray() {
  if (!isInfinite() || !infRiver) return spine;
  const arr = [];
  for (let idx = -LEAD_SEGS; idx <= 6; idx++) {
    arr.push(infRiver.nodes.get(idx) || infRiver.nodes.get(0));
  }
  return arr;
}

function rebuildDockAndSlingshot() {
  if (dockSlingshot && worldGroup) {
    worldGroup.remove(dockSlingshot.group);
    disposeObject3D(dockSlingshot.group);
  }
  dockSlingshot = createDockAndSlingshot(getDockSpineArray(), curMap(), save.levels.liana, save.levels.ingresos);
  if (worldGroup) worldGroup.add(dockSlingshot.group);
}

function rebuildPlayerRig() {
  if (playerRig) {
    scene.remove(playerRig.root);
    disposeObject3D(playerRig.root);
  }
  playerRig = createPlayerRig(getActiveKoalaSkin(save), getActiveLeafSkin(save), save.levels.hoja);
  scene.add(playerRig.root);
}

function snapAtmosphereToCurrent() {
  const pal = getBiomePalette(curMap(), state.distMeters);
  sky.material.uniforms.uTopColor.value.setRGB(pal.skyTop[0] / 255, pal.skyTop[1] / 255, pal.skyTop[2] / 255);
  sky.material.uniforms.uBotColor.value.setRGB(pal.skyBot[0] / 255, pal.skyBot[1] / 255, pal.skyBot[2] / 255);
  sky.material.uniforms.uAurora.value = pal.aurora || 0;
  sky.material.uniforms.uNight.value = pal.ambientNight || 0;
  fog.color.setRGB(pal.fog[0] / 255, pal.fog[1] / 255, pal.fog[2] / 255);
  if (water) water.material.uniforms.uFogColor.value.copy(fog.color);
  sunLight.color.setRGB(pal.sun[0] / 255, pal.sun[1] / 255, pal.sun[2] / 255);
  sky.material.uniforms.uSunColor.value.copy(sunLight.color);
  if (water) water.material.uniforms.uSunColor.value.copy(sunLight.color);
}

function rebuildMapWorld() {
  const map = curMap();
  if (infRiver) {
    infRiver.dispose();
    infRiver = null;
  }
  if (worldGroup) {
    scene.remove(worldGroup);
    disposeObject3D(worldGroup);
  }

  worldGroup = new THREE.Group();
  scene.add(worldGroup);

  if (map.infinite) {
    track = null;
    spine = null;
    water = null;
    boosts = null;
    whirlpools = null;
    clouds = null;
    riverItems = null;

    const freshSeed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    infRiver = new InfiniteRiverManager(worldGroup, map, freshSeed);
    dockSlingshot = createDockAndSlingshot(getDockSpineArray(), map, save.levels.liana, save.levels.ingresos);
    worldGroup.add(dockSlingshot.group);
    state.activeWeather = getInfiniteWeatherAt(0);
    weather.setMode(state.activeWeather);
  } else {
    track = buildTrack(map);
    spine = buildRiverSpine(track, map);

    clouds = createClouds(spine);
    worldGroup.add(clouds);

    water = createWaterMesh(spine);
    worldGroup.add(water.mesh);

    const terrainMesh = createTerrainMesh(spine);
    worldGroup.add(terrainMesh);

    boosts = createBoostMeshes(track, spine);
    worldGroup.add(boosts.group);

    whirlpools = createWhirlpoolMeshes(track, spine);
    worldGroup.add(whirlpools.group);

    const archesGroup = buildArches(track, spine, map);
    worldGroup.add(archesGroup);

    const sceneryGroup = buildSceneryInstances(track, spine, map);
    worldGroup.add(sceneryGroup);

    dockSlingshot = createDockAndSlingshot(spine, map, save.levels.liana, save.levels.ingresos);
    worldGroup.add(dockSlingshot.group);

    riverItems = buildRiverItems(track, spine);
    worldGroup.add(riverItems.group);

    state.activeWeather = map.weather;
    weather.setMode(state.activeWeather);
  }

  snapAtmosphereToCurrent();
}

rebuildMapWorld();
rebuildPlayerRig();

// =========================================================================
// FLOATING TEXT POPUPS
// =========================================================================
function spawnFloatingText(text, color = '#ffe66d') {
  if (!floatingLayer) return;
  const node = document.createElement('div');
  node.className = 'float-pop';
  node.textContent = text;
  node.style.color = color;
  floatingLayer.appendChild(node);
  setTimeout(() => node.remove(), 950);
}

// =========================================================================
// SANDBOX / TEST MODE (NON-DESTRUCTIVE PREVIEW OF ALL MAPS, UPGRADES & SKINS)
// =========================================================================
function enableSandboxMode(enable) {
  if (enable === state.sandboxMode) return;
  if (enable) {
    realSaveBackup = JSON.parse(JSON.stringify(save));
    state.sandboxMode = true;
    save.coins = 99999;
    save.gems = 999;
    for (const m of MAPS) {
      save.maps[m.id].unlocked = true;
    }
    save.ownedKoala = KOALA_SKINS.map((k) => k.id);
    save.ownedLeaf = LEAF_SKINS.map((l) => l.id);
    spawnFloatingText('🧪 MODO PRUEBA ACTIVO', '#d6b4ff');
  } else {
    const keepMap = save.selectedMap;
    state.sandboxMode = false;
    if (realSaveBackup) {
      save = realSaveBackup;
      realSaveBackup = null;
      if (MAPS.some((m) => m.id === keepMap)) save.selectedMap = keepMap;
    }
    rebuildPlayerRig();
    rebuildDockAndSlingshot();
    spawnFloatingText('Guardado real restaurado', '#9ef4ff');
  }
  syncHubUI();
  if (state.skinsOpen) renderSkinsModal();
}

// =========================================================================
// UI SYNC, MAPS, UPGRADES & LIVE 3D SKINS SHOP
// =========================================================================
function canAffordAnyUpgrade() {
  return ['liana', 'hoja', 'ingresos'].some((key) => {
    const lv = save.levels[key];
    return lv < MAX_LVL && save.coins >= UPGRADE_COSTS[key][lv];
  });
}

function renderUpgradeCard(key, lvlEl, statEl, pipsEl, btnEl, cardEl, label) {
  const lv = save.levels[key];
  lvlEl.textContent = String(lv);
  statEl.textContent = label;
  while (pipsEl.firstChild) pipsEl.removeChild(pipsEl.firstChild);
  for (let i = 1; i < MAX_LVL; i++) {
    const pip = document.createElement('span');
    pip.className = i < lv ? `pip filled ${key}` : 'pip';
    pipsEl.appendChild(pip);
  }

  if (lv >= MAX_LVL) {
    btnEl.textContent = 'MÁX';
    btnEl.disabled = true;
    cardEl.classList.remove('affordable');
  } else {
    const cost = UPGRADE_COSTS[key][lv];
    while (btnEl.firstChild) btnEl.removeChild(btnEl.firstChild);
    const coin = document.createElement('span');
    coin.className = 'mini-coin';
    btnEl.appendChild(coin);
    btnEl.appendChild(document.createTextNode(String(cost)));
    const ok = save.coins >= cost;
    btnEl.disabled = !ok;
    cardEl.classList.toggle('affordable', ok);
  }
}

function selectMapDelta(delta) {
  const idx = MAPS.indexOf(curMap());
  const next = (idx + delta + MAPS.length) % MAPS.length;
  save.selectedMap = MAPS[next].id;
  saveProgress();
  state.posZ = 0;
  state.distMeters = 0;
  rebuildMapWorld();
  syncHubUI();
}

function unlockSelectedMap() {
  const map = curMap();
  const mp = save.maps[map.id];
  if (mp.unlocked) return true;
  if (isPrevMapDone(save, map)) {
    mp.unlocked = true;
    saveProgress();
    sfx.upgrade();
    syncHubUI();
    return true;
  }
  if (save.gems >= map.unlockCost) {
    save.gems -= map.unlockCost;
    mp.unlocked = true;
    saveProgress();
    sfx.upgrade();
    syncHubUI();
    return true;
  }
  return false;
}

function syncHubUI() {
  const st = getStats(save);
  const map = curMap();
  const mp = save.maps[map.id];
  const idx = MAPS.indexOf(map);

  el.hubCoins.textContent = formatNum(save.coins);
  el.hubGems.textContent = formatNum(save.gems);
  el.launchCoins.textContent = formatNum(save.coins);
  el.sandboxBadge.classList.toggle('hidden', !state.sandboxMode);

  el.mapName.textContent = `MAPA ${map.num} · ${map.shortName}`;
  el.mapBadge.classList.toggle('locked', !mp.unlocked);
  el.mapCheck.classList.toggle('hidden', map.infinite || !mp.done);
  el.hubRecord.textContent = map.infinite
    ? `Récord infinito: ${mp.best} m · Sin meta`
    : `Récord: ${mp.best} m · Meta: 1500 m`;

  if (mp.unlocked) {
    el.mapLockNote.classList.add('hidden');
    el.trySandboxBtn.classList.add('hidden');
    el.swipeHint.classList.remove('hidden');
    el.playBtn.textContent = '▶ JUGAR EN 3D';
    el.playBtn.classList.remove('locked', 'amber');
    el.playBtn.classList.add('green');
    el.playBtn.disabled = false;
  } else {
    const prev = MAPS[idx - 1];
    el.swipeHint.classList.add('hidden');
    if (isPrevMapDone(save, map)) {
      el.mapLockNote.textContent = `¡Desbloqueado por completar Mapa ${prev.num}!`;
      el.playBtn.textContent = '🔓 DESBLOQUEAR GRATIS';
      el.playBtn.classList.remove('green');
      el.playBtn.classList.add('amber', 'locked');
      el.playBtn.disabled = false;
      el.trySandboxBtn.classList.add('hidden');
    } else {
      el.mapLockNote.textContent = `Completa Mapa ${prev.num} o usa ${map.unlockCost} 💎`;
      el.playBtn.textContent = `🔓 ${map.unlockCost} 💎`;
      el.playBtn.classList.remove('green');
      el.playBtn.classList.add('amber', 'locked');
      el.playBtn.disabled = save.gems < map.unlockCost;
      el.trySandboxBtn.classList.remove('hidden');
    }
    el.mapLockNote.classList.remove('hidden');
  }

  renderUpgradeCard('liana', el.lvlLiana, el.statLiana, el.pipsLiana, el.buyLiana, el.cardLiana, `${Math.round(st.launchMaxSpeed)} km/h`);
  renderUpgradeCard('hoja', el.lvlHoja, el.statHoja, el.pipsHoja, el.buyHoja, el.cardHoja, `Máx ${Math.round(st.sledMaxSpeed)}`);
  renderUpgradeCard('ingresos', el.lvlIngresos, el.statIngresos, el.pipsIngresos, el.buyIngresos, el.cardIngresos, `×${st.incomeMult.toFixed(1)}`);

  el.soundToggleBtn.textContent = save.sound ? 'ACTIVADO' : 'SILENCIO';
  el.soundToggleBtn.classList.toggle('green', save.sound);
  el.soundToggleBtn.classList.toggle('danger', !save.sound);

  el.camToggleBtn.textContent = state.camMode === 'dynamic' ? 'DINÁMICA' : 'CERCANA';
  el.qualityToggleBtn.textContent = state.highQuality ? 'ALTO' : 'LIGERO';

  el.sandboxToggleBtn.textContent = state.sandboxMode ? 'ACTIVO' : 'NO';
  el.sandboxToggleBtn.classList.toggle('green', state.sandboxMode);
  el.sandboxToggleBtn.classList.toggle('purple', !state.sandboxMode);
}

function buyUpgrade(key) {
  sfx.unlock();
  const lv = save.levels[key];
  if (lv >= MAX_LVL) return;
  const cost = UPGRADE_COSTS[key][lv];
  if (save.coins < cost) return;
  save.coins -= cost;
  save.levels[key] = lv + 1;
  saveProgress();
  sfx.upgrade();

  if (key === 'hoja') {
    rebuildPlayerRig();
    particles.spawnSparkle(playerRig.root.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0x56f7ff, 22);
    if (save.levels.hoja === 4) spawnFloatingText('✨ ¡RIELES DE ORO!', '#ffe066');
    else if (save.levels.hoja === 6) spawnFloatingText('✨ ¡ALAS ESTABILIZADORAS!', '#ffe066');
    else if (save.levels.hoja === 8) spawnFloatingText('👑 ¡HOJA MÁXIMA!', '#62f8ff');
  } else if (key === 'liana') {
    rebuildDockAndSlingshot();
    particles.spawnSparkle(playerRig.root.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x6bff88, 20);
    if (save.levels.liana === 4) spawnFloatingText('🌿 ¡LIANA REFORZADA!', '#7cff88');
    else if (save.levels.liana === 6) spawnFloatingText('💎 ¡LIANA ENCANTADA!', '#62f8ff');
  } else if (key === 'ingresos') {
    rebuildDockAndSlingshot();
    const n0 = sampleActiveSpine(0);
    const chestPos = n0.pos.clone().addScaledVector(n0.right, -n0.halfW * 0.72).add(new THREE.Vector3(0, 1.1, 0));
    particles.spawnSparkle(chestPos, 0xffd23f, 22);
    if (save.levels.ingresos === 3) spawnFloatingText('🪙 ¡COFRE EN EL MUELLE!', '#ffe066');
    else if (save.levels.ingresos === 6) spawnFloatingText('👑 ¡TESORO REAL!', '#ffe066');
  }

  syncHubUI();
}

// =========================================================================
// LIVE 3D SKINS DRAWER
// =========================================================================
const HAT_EMOJI = {
  leaf: '🌱',
  explorer: '🤠',
  flower: '🌸',
  shades: '🕶️',
  beanie: '🧶',
  crown: '👑'
};

const LEAF_EMOJI = {
  classic: '🍃',
  autumn: '🍁',
  sakura: '🌸',
  ice: '❄️',
  night: '✨',
  gold: '👑'
};

function openSkinsModal() {
  sfx.unlock();
  state.skinsOpen = true;
  clearInputs();
  if (el.hubTitleWrap) el.hubTitleWrap.classList.add('hidden');
  el.skinsModal.classList.remove('hidden');
  renderSkinsModal();
}

function closeSkinsModal() {
  sfx.unlock();
  state.skinsOpen = false;
  if (el.hubTitleWrap) el.hubTitleWrap.classList.remove('hidden');
  el.skinsModal.classList.add('hidden');
  syncHubUI();
}

function renderSkinsModal() {
  el.skinsGems.textContent = formatNum(save.gems);
  el.skinTabKoala.classList.toggle('active', state.skinTab === 'koala');
  el.skinTabLeaf.classList.toggle('active', state.skinTab === 'leaf');
  el.skinGrid.innerHTML = '';

  const isKoala = state.skinTab === 'koala';
  const list = isKoala ? KOALA_SKINS : LEAF_SKINS;
  const owned = isKoala ? save.ownedKoala : save.ownedLeaf;
  const equippedId = isKoala ? save.koalaSkin : save.leafSkin;

  for (const skin of list) {
    const isOwned = owned.includes(skin.id);
    const isEq = equippedId === skin.id;
    const card = document.createElement('div');
    card.className = 'skin-item' + (isEq ? ' equipped' : (!isOwned ? ' locked' : ''));

    const swatch = document.createElement('div');
    swatch.className = 'skin-swatch';
    if (isKoala) {
      swatch.style.background = `radial-gradient(circle at 35% 30%, ${skin.belly}, ${skin.head} 52%, ${skin.scarf} 100%)`;
      swatch.textContent = HAT_EMOJI[skin.hat] || '🐨';
    } else {
      const top = skin.classic ? '#5df090' : skin.top;
      const bot = skin.classic ? '#167a34' : skin.bot;
      swatch.style.background = `linear-gradient(135deg, ${top} 0%, ${bot} 100%)`;
      swatch.textContent = LEAF_EMOJI[skin.id] || '🍃';
    }
    card.appendChild(swatch);

    const nm = document.createElement('div');
    nm.className = 'skin-name';
    nm.textContent = skin.name;
    card.appendChild(nm);

    const btn = document.createElement('button');
    btn.className = 'action-btn skin-btn ' + (isEq ? 'green' : (isOwned ? 'blue' : 'amber'));
    if (isEq) {
      btn.textContent = '✓ EN USO';
      btn.disabled = true;
    } else if (isOwned) {
      btn.textContent = 'EQUIPAR';
    } else {
      btn.textContent = `${skin.cost} 💎`;
      btn.disabled = save.gems < skin.cost;
    }

    btn.addEventListener('click', () => {
      sfx.unlock();
      if (isOwned) {
        if (isKoala) save.koalaSkin = skin.id;
        else save.leafSkin = skin.id;
        saveProgress();
        sfx.upgrade();
        rebuildPlayerRig();
        particles.spawnSparkle(playerRig.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xffe066, 18);
        renderSkinsModal();
      } else if (save.gems >= skin.cost) {
        save.gems -= skin.cost;
        owned.push(skin.id);
        if (isKoala) save.koalaSkin = skin.id;
        else save.leafSkin = skin.id;
        saveProgress();
        sfx.upgrade();
        rebuildPlayerRig();
        particles.spawnSparkle(playerRig.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), 0x62f8ff, 24);
        renderSkinsModal();
      }
    });

    card.appendChild(btn);
    el.skinGrid.appendChild(card);
  }
}

// =========================================================================
// MISSIONS
// =========================================================================
function rollRunMissions() {
  const mapIdx = MAPS.indexOf(curMap());
  const pool = [...MISSION_DEFS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  state.runMissions = pool.slice(0, 3).map((def) => {
    const tIdx = Math.min(def.targets.length - 1, mapIdx + (Math.random() < 0.35 ? 1 : 0));
    const target = def.targets[tIdx];
    return { id: def.id, icon: def.icon, short: def.short, unit: def.unit || '', text: def.text(target), target, progress: 0, done: false };
  });
}

function missionValue(id) {
  switch (id) {
    case 'jumps': return state.missionJumps;
    case 'coins': return state.runCoins + state.runAirBonus;
    case 'dodgeStreak': return state.missionBestDodge;
    case 'gems': return state.runGems;
    case 'nearMiss': return state.missionNearMiss;
    case 'boosts': return state.missionBoosts;
    case 'air': return Math.floor(state.runAirTotal);
    case 'distance': return Math.floor(state.distMeters);
    case 'noHit': return Math.floor(state.missionNoHitDist);
    case 'powerups': return state.missionPowerups;
    default: return 0;
  }
}

function checkMissions() {
  let changed = false;
  for (const m of state.runMissions) {
    const val = Math.min(m.target, missionValue(m.id));
    if (val !== m.progress) {
      m.progress = val;
      changed = true;
    }
    if (!m.done && val >= m.target) {
      m.done = true;
      changed = true;
      state.runMissionGems += MISSION_REWARD_GEMS;
      sfx.missionDone();
      spawnFloatingText(`✓ ${m.short} +${MISSION_REWARD_GEMS}💎`, '#7af7ff');
      particles.spawnSparkle(playerRig.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x6bff95, 16);
    }
  }
  if (changed) renderMissionTracker();
}

function renderLaunchMissions() {
  el.launchMissions.innerHTML = '';
  const title = document.createElement('div');
  title.className = 'mission-board-title';
  title.textContent = 'MISIONES DE LA RONDA';
  el.launchMissions.appendChild(title);
  for (const m of state.runMissions) {
    const row = document.createElement('div');
    row.className = 'mission-row';
    row.innerHTML = `<span class="m-icon">${m.icon}</span><span class="m-text">${m.text}</span><span class="m-reward">+${MISSION_REWARD_GEMS}💎</span>`;
    el.launchMissions.appendChild(row);
  }
}

function renderMissionTracker() {
  el.missionTracker.innerHTML = '';
  for (const m of state.runMissions) {
    const chip = document.createElement('div');
    chip.className = m.done ? 'mission-chip done' : 'mission-chip';
    chip.textContent = m.done ? `✓ ${m.short}` : `${m.icon} ${m.progress}/${m.target}${m.unit}`;
    el.missionTracker.appendChild(chip);
  }
}

function renderSummaryMissions(allDoneBonus) {
  el.summaryMissions.innerHTML = '';
  for (const m of state.runMissions) {
    const row = document.createElement('div');
    row.className = m.done ? 'summary-mission done' : 'summary-mission';
    const prog = m.done ? `✓ +${MISSION_REWARD_GEMS}💎` : `${m.progress}/${m.target}${m.unit}`;
    row.innerHTML = `<span>${m.icon}</span><span class="m-text">${m.text}</span><span class="m-prog">${prog}</span>`;
    el.summaryMissions.appendChild(row);
  }
  if (allDoneBonus > 0) {
    const bonus = document.createElement('div');
    bonus.className = 'summary-mission done';
    bonus.innerHTML = `<span>🏆</span><span class="m-text">¡Todas completadas!</span><span class="m-prog">+${allDoneBonus}💎</span>`;
    el.summaryMissions.appendChild(bonus);
  }
}

// =========================================================================
// MODE SWITCHING & RUN LIFECYCLE
// =========================================================================
function clearInputs() {
  state.leftPointers.clear();
  state.rightPointers.clear();
  state.keyLeft = false;
  state.keyRight = false;
  state.launchKeyDown = false;
  state.isPulling = false;
  state.pullPointerId = null;
  state.hubSwipePointerId = null;
  el.steerLeftBtn.classList.remove('active');
  el.steerRightBtn.classList.remove('active');
  canvas.classList.remove('dragging');
}

function resetRunState() {
  const map = curMap();
  if (map.infinite) {
    // Generate a brand-new procedural river with fresh seed on every Infinite run!
    rebuildMapWorld();
  } else {
    track = buildTrack(map);
    if (riverItems && worldGroup) {
      worldGroup.remove(riverItems.group);
      disposeObject3D(riverItems.group);
    }
    riverItems = buildRiverItems(track, spine);
    if (worldGroup) worldGroup.add(riverItems.group);
  }

  state.posZ = 0;
  state.playerX = 0;
  state.steerVel = 0;
  state.speed = 0;
  state.maxRunSpeed = 0;
  state.airY = 0;
  state.airVy = 0;
  state.airTime = 0;
  state.runAirTotal = 0;
  state.squash = 1;
  state.invuln = 0;
  state.boostTimer = 0;
  state.doubleBoostTimer = 0;
  state.comboStreak = 0;
  state.comboTimer = 0;
  state.nearMissFlash = 0;
  state.magnetTimer = 0;
  state.whirlpoolTimer = 0;
  state.hasShield = false;
  state.shake = 0;
  state.goalCelebrated = false;
  state.goalFinishing = false;
  state.finishTimer = 0;
  state.lives = 3;
  state.infTier = 1;
  state.lastInfMilestone = 0;
  state.runCoins = 0;
  state.runGems = 0;
  state.runAirBonus = 0;
  state.distMeters = 0;
  state.lastDistMilestone = 0;
  state.runMissionGems = 0;
  state.missionJumps = 0;
  state.missionDodgeStreak = 0;
  state.missionBestDodge = 0;
  state.missionNearMiss = 0;
  state.missionBoosts = 0;
  state.missionPowerups = 0;
  state.missionHitCount = 0;
  state.missionNoHitDist = 0;
  state.lastBoostSeg = -1;

  rollRunMissions();
  renderLaunchMissions();
  renderMissionTracker();

  state.pullPower = 0;
  state.pullTarget = 0;
  state.isPulling = false;
  state.pullPointerId = null;
  state.launchKeyDown = false;
  state.perfectLaunch = false;
  state.bannerTimer = 0;
  el.eventBanner.classList.remove('show');
  particles.clear();
}

function setMode(next) {
  state.mode = next;
  state.paused = false;
  state.skinsOpen = false;
  clearInputs();
  el.settingsModal.classList.add('hidden');
  el.summaryModal.classList.add('hidden');
  el.skinsModal.classList.add('hidden');
  if (el.hubTitleWrap) el.hubTitleWrap.classList.remove('hidden');

  el.hubHud.classList.toggle('hidden', next !== 'hub');
  el.launchHud.classList.toggle('hidden', next !== 'launch');
  el.playingHud.classList.toggle('hidden', next !== 'playing');

  if (next === 'hub') {
    state.posZ = 0;
    state.playerX = 0;
    state.airY = 0;
    state.distMeters = 0;
    state.hasShield = false;
    state.magnetTimer = 0;
    state.whirlpoolTimer = 0;
    if (isInfinite() && infRiver) {
      // Ensure chunk 0 & upstream are fresh when returning to Hub after a long infinite run
      rebuildMapWorld();
    }
    syncHubUI();
  } else if (next === 'launch') {
    resetRunState();
    syncHubUI();
    updateLaunchHUD();
  } else if (next === 'playing') {
    updatePlayingHUD();
  }
}

function showBanner(text, dur = 1.4) {
  state.bannerTimer = dur;
  el.eventBanner.textContent = text;
  el.eventBanner.classList.add('show');
}

function fireLaunch() {
  if (state.mode !== 'launch') return;
  const power = state.pullPower;
  if (power < 0.12) {
    state.pullTarget = 0;
    state.isPulling = false;
    state.pullPointerId = null;
    return;
  }
  const st = getStats(save);
  const perfect = power >= 0.92;
  state.perfectLaunch = perfect;
  state.speed = st.launchMaxSpeed * (0.48 + 0.52 * power) + (perfect ? 8 : 0);
  state.maxRunSpeed = Math.max(state.maxRunSpeed, state.speed);
  state.isPulling = false;
  state.pullPointerId = null;
  state.launchKeyDown = false;
  state.pullPower = 0;
  state.pullTarget = 0;

  sfx.launch(perfect);
  setMode('playing');
  showBanner(perfect ? '¡IMPULSO PERFECTO!' : (isInfinite() ? '¡RÍO INFINITO!' : '¡A DESLIZARSE!'), 1.6);

  const sp = sampleActiveSpine(0);
  particles.spawnSplash(playerRig.root.position, sp.forward, sp.right, 22, 1.35);
}

function finishRun() {
  const map = curMap();
  const mp = save.maps[map.id];
  const inf = Boolean(map.infinite);
  const dist = (!inf && state.goalCelebrated) ? 1500 : Math.floor(state.distMeters);
  const isNewRecord = dist > mp.best;
  const reachedGoal = !inf && (state.goalCelebrated || dist >= 1500);
  const st = getStats(save);
  const totalCoins = Math.round((state.runCoins + state.runAirBonus) * st.incomeMult);
  checkMissions();
  const allDone = state.runMissions.length > 0 && state.runMissions.every((m) => m.done);
  const allBonus = allDone ? MISSION_ALL_BONUS_GEMS : 0;
  const totalGems = state.runGems + state.runMissionGems + allBonus;

  save.coins += totalCoins;
  save.gems += totalGems;
  if (isNewRecord) mp.best = dist;
  if (reachedGoal) mp.done = true;
  save.bestDist = save.maps.arroyo.best;
  save.map1Completed = save.maps.arroyo.done;
  saveProgress();

  state.mode = 'summary';
  clearInputs();
  el.playingHud.classList.add('hidden');
  el.summaryModal.classList.remove('hidden');

  if (inf) {
    el.summaryTitle.textContent = dist >= 1500 ? `¡LEYENDA DEL RÍO (NV ${state.infTier})!` : '¡FIN DEL RÍO INFINITO!';
    el.summaryTitle.classList.toggle('win', isNewRecord || dist >= 1000);
  } else {
    el.summaryTitle.textContent = reachedGoal ? `¡MAPA ${map.num} COMPLETADO!` : '¡GRAN DESCENSO!';
    el.summaryTitle.classList.toggle('win', reachedGoal);
  }
  el.newRecordPill.classList.toggle('hidden', !isNewRecord);
  el.sumDist.textContent = `${dist} m`;
  el.sumBest.textContent = `${mp.best} m`;
  el.sumSpeed.textContent = `${Math.round(state.maxRunSpeed)} km/h`;
  el.sumAir.textContent = `${state.runAirTotal.toFixed(1)} s`;
  el.sumCoins.textContent = `+${totalCoins}`;
  el.sumMult.textContent = `×${st.incomeMult.toFixed(1)}`;
  el.sumGems.textContent = `+${totalGems}`;
  renderSummaryMissions(allBonus);
  el.upgradeBadge.classList.toggle('hidden', !canAffordAnyUpgrade());

  if (reachedGoal && !state.goalCelebrated) sfx.goal();
}

function openSettings() {
  sfx.unlock();
  state.paused = true;
  clearInputs();
  const inRun = state.mode === 'playing' || state.mode === 'launch';
  el.settingsTitle.textContent = state.mode === 'playing' ? 'PAUSA' : 'AJUSTES 3D';
  el.restartRunBtn.classList.toggle('hidden', state.mode !== 'playing');
  el.pauseToHubBtn.classList.toggle('hidden', !inRun);
  el.settingsModal.classList.remove('hidden');
  syncHubUI();
}

function closeSettings() {
  sfx.unlock();
  state.paused = false;
  el.settingsModal.classList.add('hidden');
}

// =========================================================================
// HUD UPDATES
// =========================================================================
function updateLaunchHUD() {
  const pct = Math.round(state.pullPower * 100);
  const isPerf = state.pullPower >= 0.92;
  el.launchPct.textContent = `${pct}%`;
  el.launchPct.classList.toggle('perfect', isPerf);
  el.launchBarFill.style.width = `${pct}%`;
  el.launchTag.classList.toggle('show', isPerf);
  el.dragGuide.classList.toggle('hidden-soft', state.pullPower > 0.08);
  el.launchMissions.classList.toggle('hidden-soft', state.pullPower > 0.08);
}

function updatePlayingHUD() {
  const inf = isInfinite();
  const dist = Math.floor(state.distMeters);
  el.distanceReadout.textContent = `${dist} m`;
  el.runCoins.textContent = String(state.runCoins + state.runAirBonus);
  el.runGems.textContent = String(state.runGems);
  el.biomePill.textContent = getBiomePalette(curMap(), dist).name;

  if (el.progressRail) el.progressRail.classList.toggle('hidden', inf);
  if (el.infiniteHudRow) {
    el.infiniteHudRow.classList.toggle('hidden', !inf);
    if (inf) {
      const full = '🍃'.repeat(Math.max(0, state.lives));
      const empty = '🖤'.repeat(Math.max(0, 3 - state.lives));
      el.livesReadout.textContent = full + empty;
      el.tierReadout.textContent = `NV ${state.infTier}`;
    }
  }

  if (!inf) {
    const prog = clamp((dist / 1500) * 100, 0, 100);
    el.progressFill.style.height = `${prog}%`;
    el.progressMarker.style.bottom = `${prog}%`;
  }

  const spd = Math.round(state.speed);
  el.speedoVal.textContent = String(spd);
  const maxArc = 193;
  const frac = clamp(state.speed / 145, 0, 1);
  el.speedoArc.setAttribute('stroke-dasharray', `${(maxArc * frac).toFixed(1)} 260`);
  el.speedoArc.setAttribute('stroke', state.doubleBoostTimer > 0 ? '#ffae33' : (state.boostTimer > 0 ? '#ffe14f' : '#2cf0ff'));

  const comboMult = Math.min(5, 1 + state.comboStreak);
  el.comboPill.classList.toggle('hidden', state.comboStreak <= 0);
  if (state.comboStreak > 0) el.comboPill.textContent = `🔥 ×${comboMult}`;
  el.magnetPill.classList.toggle('hidden', state.magnetTimer <= 0);
  if (state.magnetTimer > 0) el.magnetPill.textContent = `🧲 ${Math.ceil(state.magnetTimer)}s`;
  el.shieldPill.classList.toggle('hidden', !state.hasShield);
  checkMissions();
}

// =========================================================================
// INPUT HANDLING
// =========================================================================
function updateSteerClasses() {
  el.steerLeftBtn.classList.toggle('active', state.leftPointers.size > 0 || state.keyLeft);
  el.steerRightBtn.classList.toggle('active', state.rightPointers.size > 0 || state.keyRight);
}

function bindSteerButton(btn, set) {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    sfx.unlock();
    set.add(e.pointerId);
    if (btn.setPointerCapture) {
      try { btn.setPointerCapture(e.pointerId); } catch {}
    }
    updateSteerClasses();
  });
  const release = (e) => {
    set.delete(e.pointerId);
    updateSteerClasses();
  };
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', release);
  btn.addEventListener('pointerleave', release);
}

bindSteerButton(el.steerLeftBtn, state.leftPointers);
bindSteerButton(el.steerRightBtn, state.rightPointers);

canvas.addEventListener('pointerdown', (e) => {
  if (state.paused || state.skinsOpen) return;
  sfx.unlock();
  if (state.mode === 'hub') {
    state.hubSwipePointerId = e.pointerId;
    state.hubSwipeStartY = e.clientY;
  } else if (state.mode === 'launch') {
    state.isPulling = true;
    state.pullPointerId = e.pointerId;
    state.pullStartY = e.clientY;
    state.pullTarget = 0;
    canvas.classList.add('dragging');
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (state.paused || state.skinsOpen) return;
  if (state.mode === 'hub' && state.hubSwipePointerId === e.pointerId) {
    if (state.hubSwipeStartY - e.clientY > 48) {
      state.hubSwipePointerId = null;
      if (save.maps[curMap().id].unlocked) setMode('launch');
    }
  } else if (state.mode === 'launch' && state.isPulling && state.pullPointerId === e.pointerId) {
    const maxDrag = Math.min(180, Math.max(105, state.height * 0.27));
    const dy = e.clientY - state.pullStartY;
    state.pullTarget = clamp(dy / maxDrag, 0, 1);
    sfx.stretch(state.pullTarget);
  }
});

function onCanvasPointerEnd(e) {
  if (state.hubSwipePointerId === e.pointerId) state.hubSwipePointerId = null;
  if (state.mode === 'launch' && state.isPulling && state.pullPointerId === e.pointerId) {
    canvas.classList.remove('dragging');
    state.pullPower = Math.max(state.pullPower, state.pullTarget);
    fireLaunch();
  }
}

canvas.addEventListener('pointerup', onCanvasPointerEnd);
canvas.addEventListener('pointercancel', (e) => {
  if (state.hubSwipePointerId === e.pointerId) state.hubSwipePointerId = null;
  if (state.pullPointerId === e.pointerId) {
    state.isPulling = false;
    state.pullPointerId = null;
    state.pullTarget = 0;
    canvas.classList.remove('dragging');
  }
});

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) {
    e.preventDefault();
  }
  sfx.unlock();
  if (state.skinsOpen) {
    if (e.key === 'Escape') closeSkinsModal();
    return;
  }
  if (state.paused) {
    if (e.key === 'Escape') closeSettings();
    return;
  }
  if (e.key === 'Escape' && state.mode === 'playing') {
    openSettings();
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    state.keyLeft = true;
    updateSteerClasses();
  }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    state.keyRight = true;
    updateSteerClasses();
  }
  if (state.mode === 'launch' && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
    state.launchKeyDown = true;
  }
  if (state.mode === 'hub' && (e.key === 'Enter' || e.key === 'ArrowUp' || e.key === ' ')) {
    if (save.maps[curMap().id].unlocked) setMode('launch');
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    state.keyLeft = false;
    updateSteerClasses();
  }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    state.keyRight = false;
    updateSteerClasses();
  }
  if (state.mode === 'launch' && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') && state.launchKeyDown) {
    state.launchKeyDown = false;
    fireLaunch();
  }
});

window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInputs();
});

// UI Buttons
el.playBtn.addEventListener('click', () => {
  sfx.unlock();
  if (!save.maps[curMap().id].unlocked) {
    unlockSelectedMap();
    return;
  }
  setMode('launch');
});
el.trySandboxBtn.addEventListener('click', () => {
  sfx.unlock();
  enableSandboxMode(true);
});
el.sandboxBadge.addEventListener('click', openSettings);
el.mapPrevBtn.addEventListener('click', () => { sfx.unlock(); selectMapDelta(-1); });
el.mapNextBtn.addEventListener('click', () => { sfx.unlock(); selectMapDelta(1); });

el.skinsBtn.addEventListener('click', openSkinsModal);
el.skinsCloseBtn.addEventListener('click', closeSkinsModal);
el.skinTabKoala.addEventListener('click', () => { sfx.unlock(); state.skinTab = 'koala'; renderSkinsModal(); });
el.skinTabLeaf.addEventListener('click', () => { sfx.unlock(); state.skinTab = 'leaf'; renderSkinsModal(); });

el.backToHubBtn.addEventListener('click', () => { sfx.unlock(); setMode('hub'); });
el.buyLiana.addEventListener('click', () => buyUpgrade('liana'));
el.buyHoja.addEventListener('click', () => buyUpgrade('hoja'));
el.buyIngresos.addEventListener('click', () => buyUpgrade('ingresos'));
el.retryBtn.addEventListener('click', () => { sfx.unlock(); setMode('launch'); });
el.toHubBtn.addEventListener('click', () => { sfx.unlock(); setMode('hub'); });
el.hubSettingsBtn.addEventListener('click', openSettings);
el.launchSettingsBtn.addEventListener('click', openSettings);
el.playSettingsBtn.addEventListener('click', openSettings);
el.resumeBtn.addEventListener('click', closeSettings);
el.restartRunBtn.addEventListener('click', () => { sfx.unlock(); setMode('launch'); });
el.pauseToHubBtn.addEventListener('click', () => { sfx.unlock(); setMode('hub'); });

el.soundToggleBtn.addEventListener('click', () => {
  save.sound = !save.sound;
  saveProgress();
  if (save.sound) sfx.unlock();
  syncHubUI();
});

el.camToggleBtn.addEventListener('click', () => {
  sfx.unlock();
  state.camMode = state.camMode === 'dynamic' ? 'close' : 'dynamic';
  syncHubUI();
});

el.qualityToggleBtn.addEventListener('click', () => {
  sfx.unlock();
  state.highQuality = !state.highQuality;
  renderer.shadowMap.enabled = state.highQuality;
  sunLight.castShadow = state.highQuality;
  resize();
  syncHubUI();
});

el.sandboxToggleBtn.addEventListener('click', () => {
  sfx.unlock();
  enableSandboxMode(!state.sandboxMode);
});

// =========================================================================
// RESIZE
// =========================================================================
function resize() {
  const rect = gameRoot ? gameRoot.getBoundingClientRect() : canvas.getBoundingClientRect();
  state.width = Math.max(300, Math.round(rect.width || window.innerWidth || 390));
  state.height = Math.max(320, Math.round(rect.height || window.innerHeight || 680));
  const maxDpr = state.highQuality ? 1.75 : 1.15;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(state.width, state.height, false);
  camera.aspect = state.width / state.height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
if (typeof ResizeObserver !== 'undefined' && gameRoot) {
  new ResizeObserver(() => resize()).observe(gameRoot);
}
resize();

// =========================================================================
// GAMEPLAY PHYSICS UPDATE (ALL 3 MAPS, CROCODILES, WHIRLPOOLS, COMBOS)
// =========================================================================
function updateGame(dt) {
  state.time += dt;
  if (state.paused) return;

  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0 && state.airTime <= 0.1) {
      el.eventBanner.classList.remove('show');
    }
  }

  if (state.mode === 'launch') {
    if (state.launchKeyDown) {
      state.pullTarget = clamp(state.pullTarget + dt * 0.85, 0, 1);
      sfx.stretch(state.pullTarget);
    } else if (!state.isPulling) {
      state.pullTarget = 0;
    }
    state.pullPower = lerp(state.pullPower, state.pullTarget, Math.min(1, dt * 16));
    updateLaunchHUD();
    return;
  }

  if (state.mode !== 'playing') return;

  if (state.goalFinishing) {
    state.finishTimer += dt;
    state.playerX = lerp(state.playerX, 0, Math.min(1, dt * 4));
    state.steerVel = 0;
    state.boostTimer = 0;
    state.speed = Math.max(0, state.speed - Math.max(52, state.speed * 2.2) * dt);
    const dzFin = state.speed * SPEED_TO_MPS * WORLD_PER_METER * dt;
    state.posZ = Math.min((NUM_SEGS - 12) * SEG_LEN, state.posZ + dzFin);
    state.distMeters = 1500;
    if (state.airY > 0 || state.airVy > 0) {
      state.airY += state.airVy * dt;
      state.airVy -= 560 * dt;
      if (state.airY <= 0) {
        state.airY = 0;
        state.airVy = 0;
        state.squash = 0.75;
        sfx.splash();
      }
    }
    updatePlayingHUD();
    if ((state.speed <= 0.8 && state.airY <= 0 && state.finishTimer >= 0.9) || state.finishTimer >= 1.65) {
      finishRun();
    }
    return;
  }

  const st = getStats(save);
  state.invuln = Math.max(0, state.invuln - dt);
  state.boostTimer = Math.max(0, state.boostTimer - dt);
  state.doubleBoostTimer = Math.max(0, state.doubleBoostTimer - dt);
  state.nearMissFlash = Math.max(0, state.nearMissFlash - dt);
  state.magnetTimer = Math.max(0, state.magnetTimer - dt);
  state.whirlpoolTimer = Math.max(0, state.whirlpoolTimer - dt);
  if (state.missionHitCount === 0) state.missionNoHitDist = Math.max(state.missionNoHitDist, state.distMeters);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.comboTimer = 0;
      state.comboStreak = 0;
    }
  }
  state.shake = Math.max(0, state.shake - dt * 28);
  state.squash = lerp(state.squash, 1, Math.min(1, dt * 11));

  const inf = isInfinite();
  const segIdx = inf ? Math.max(0, Math.floor(state.posZ / SEG_LEN)) : clampInt(Math.floor(state.posZ / SEG_LEN), 0, NUM_SEGS - 1);
  if (inf && infRiver) {
    infRiver.updateStreaming(segIdx);
  }
  const seg = getTrackSeg(segIdx);
  const nextSeg = getTrackSeg(segIdx + 1) || seg;
  if (!seg) return;

  const moveL = state.leftPointers.size > 0 || state.keyLeft ? 1 : 0;
  const moveR = state.rightPointers.size > 0 || state.keyRight ? 1 : 0;
  const inputX = moveR - moveL;

  const steerPower = state.airY > 4 ? 2.25 : 3.15;
  state.steerVel = lerp(state.steerVel, inputX * steerPower, Math.min(1, dt * 11.5));

  const curvePull = seg.curve * (state.speed / 120) * (state.airY > 4 ? 0.14 : 0.23);
  state.playerX += (state.steerVel - curvePull) * dt;

  if (Math.abs(state.playerX) > 0.94) {
    state.playerX = clamp(state.playerX, -1.04, 1.04);
    if (Math.abs(state.playerX) > 0.99 && state.airY <= 4) {
      state.speed = Math.max(inf ? 28 : 0, state.speed - 8 * dt);
    }
  }

  const slope = (nextSeg.y - seg.y) / SEG_LEN;
  const slopeAssist = clamp(-slope * 0.42, -0.35, 1.05);

  if (state.doubleBoostTimer > 0) {
    state.speed = Math.min(st.sledMaxSpeed + 26, state.speed + 26 * dt);
  } else if (state.boostTimer > 0) {
    state.speed = Math.min(st.sledMaxSpeed + 18, state.speed + 20 * dt);
  } else if (inf) {
    // Infinite mode: continuous accelerating river current that grows with distance (stays controllable!)
    const cruiseTarget = Math.min(st.sledMaxSpeed * 0.94, 56 + state.distMeters * 0.015);
    if (state.speed < cruiseTarget) {
      state.speed = Math.min(cruiseTarget, state.speed + (15 + slopeAssist * 4) * dt);
    } else {
      const gentleDrag = state.airY > 4 ? st.dragPerSec * 0.25 : st.dragPerSec * 0.65;
      state.speed = Math.max(cruiseTarget, state.speed + (slopeAssist - gentleDrag) * dt);
    }
    if (state.speed > st.sledMaxSpeed) {
      state.speed = lerp(state.speed, st.sledMaxSpeed, dt * 1.8);
    }
  } else {
    const effectiveDrag = state.airY > 4 ? st.dragPerSec * 0.25 : st.dragPerSec;
    state.speed += (0.25 + slopeAssist - effectiveDrag) * dt;
    if (state.speed > st.sledMaxSpeed) {
      state.speed = lerp(state.speed, st.sledMaxSpeed, dt * 1.8);
    }
    if (state.speed < 5 && state.airY <= 0) {
      state.speed = Math.max(0, state.speed - 14 * dt);
    }
  }

  state.speed = Math.max(0, state.speed);
  state.maxRunSpeed = Math.max(state.maxRunSpeed, state.speed);

  const dz = state.speed * SPEED_TO_MPS * WORLD_PER_METER * dt;
  state.posZ += dz;
  state.distMeters = state.posZ / WORLD_PER_METER;
  if (inf) {
    state.infTier = getInfiniteDifficultyTier(state.distMeters);
  }

  if (state.airY <= 4 && state.speed > 14) {
    state.splashAccum += dt * (state.speed > 80 ? 22 : 12);
    if (state.splashAccum >= 1) {
      const cnt = Math.min(4, Math.floor(state.splashAccum));
      state.splashAccum -= cnt;
      const sp = sampleActiveSpine(state.posZ / SEG_LEN);
      particles.spawnSplash(playerRig.root.position, sp.forward, sp.right, cnt, state.speed > 80 ? 0.95 : 0.65);
    }
  }

  if (state.airY > 0 || state.airVy > 0) {
    state.airY += state.airVy * dt;
    state.airVy -= 560 * dt;
    state.airTime += dt;
    state.runAirTotal += dt;
    const airCoinsPreview = Math.floor(state.airTime * 22);
    el.eventBanner.textContent = `Tiempo en aire: +${airCoinsPreview} 🪙`;
    el.eventBanner.classList.add('show');
    if (state.airY <= 0) {
      state.airY = 0;
      state.airVy = 0;
      const bonus = Math.max(10, Math.floor(state.airTime * 22));
      state.runAirBonus += bonus;
      state.squash = 0.68;
      state.shake = 4.5;
      sfx.splash();
      spawnFloatingText(`+${bonus} 🪙 AIRE`, '#ffe66d');
      showBanner(`¡Aterrizaje! +${bonus} 🪙`, 1.1);
      const sp = sampleActiveSpine(state.posZ / SEG_LEN);
      particles.spawnSplash(playerRig.root.position, sp.forward, sp.right, 16, 1.3);
      state.airTime = 0;
    }
  }

  const playerSegIdx = inf
    ? Math.max(0, Math.floor((state.posZ + 40) / SEG_LEN))
    : clampInt(Math.floor((state.posZ + 40) / SEG_LEN), 0, NUM_SEGS - 1);

  if (state.magnetTimer > 0) {
    const magFrom = Math.max(0, playerSegIdx - 1);
    const magTo = inf ? playerSegIdx + 7 : Math.min(NUM_SEGS - 1, playerSegIdx + 7);
    for (let m = magFrom; m <= magTo; m++) {
      const ms = getTrackSeg(m);
      if (!ms) continue;
      for (const it of ms.items) {
        if (it.collected || (it.type !== 'coin' && it.type !== 'gem')) continue;
        if (Math.abs(it.x - state.playerX) < 1.35) {
          it.x = lerp(it.x, state.playerX, Math.min(1, dt * 11));
          it.y = lerp(it.y, state.airY + 14, Math.min(1, dt * 9));
        }
      }
    }
  }

  const checkFrom = Math.max(0, playerSegIdx - 1);
  const checkTo = inf ? playerSegIdx + 1 : Math.min(NUM_SEGS - 1, playerSegIdx + 1);
  const comboMult = Math.min(5, 1 + state.comboStreak);
  const burstOrigin = playerRig.root.position.clone().add(new THREE.Vector3(0, 0.9, 0));

  for (let i = checkFrom; i <= checkTo; i++) {
    const s = getTrackSeg(i);
    if (!s) continue;

    // Whirlpool hazard slows and gently pulls toward center
    if (i >= playerSegIdx && s.hazards && state.airY <= 10) {
      for (const hz of s.hazards) {
        if (Math.abs(state.playerX - hz.x) < hz.w * 0.72) {
          if (state.whirlpoolTimer <= 0.05) showBanner('¡REMOLINO!', 0.7);
          state.whirlpoolTimer = 0.25;
          state.speed = Math.max(inf ? 26 : 12, state.speed - 34 * dt);
          state.playerX = lerp(state.playerX, hz.x, Math.min(1, dt * 1.6));
        }
      }
    }

    if (i >= playerSegIdx && s.boosts && state.airY <= 12) {
      for (const b of s.boosts) {
        if (Math.abs(state.playerX - b.x) < b.w * 0.72) {
          if (i - state.lastBoostSeg > 6) {
            state.lastBoostSeg = i;
            state.missionBoosts += 1;
          }
          if (b.double) {
            if (state.doubleBoostTimer <= 0.15) {
              sfx.doubleBoost();
              showBanner('¡DOBLE CORRIENTE!', 1.3);
            }
            state.doubleBoostTimer = 1.25;
            state.boostTimer = Math.max(state.boostTimer, 1.25);
            state.speed = Math.min(st.sledMaxSpeed + 26, state.speed + 16 * dt * 8);
          } else {
            if (state.boostTimer <= 0.15) {
              sfx.boost();
              showBanner('¡CORRIENTE RÁPIDA!', 1.2);
            }
            state.boostTimer = Math.max(state.boostTimer, 0.9);
            state.speed = Math.min(st.sledMaxSpeed + 18, state.speed + 11 * dt * 8);
          }
        }
      }
    }

    for (const it of s.items) {
      if (it.type === 'croc' && it.baseX !== undefined) {
        it.x = it.baseX + Math.sin(state.time * (inf ? 2.0 : 1.8) + it.phase) * it.swayAmp;
      }
      if (it.collected || it.hit || it.used) continue;
      if (i < playerSegIdx && isObstacle(it.type) && !it.dodged) {
        it.dodged = true;
        state.missionDodgeStreak += 1;
        if (state.missionDodgeStreak > state.missionBestDodge) {
          state.missionBestDodge = state.missionDodgeStreak;
        }
      }
      const dx = Math.abs(state.playerX - it.x);
      const coinRange = state.magnetTimer > 0 ? 0.56 : 0.34;
      const gemRange = state.magnetTimer > 0 ? 0.56 : 0.36;

      if (it.type === 'coin' && dx < coinRange && Math.abs(state.airY - it.y) < 78) {
        it.collected = true;
        state.runCoins += 5 * comboMult;
        sfx.coin();
        particles.spawnSparkle(burstOrigin, comboMult > 1 ? 0xffae33 : 0xffe047, 8);
      } else if (it.type === 'gem' && dx < gemRange && Math.abs(state.airY - it.y) < 84) {
        it.collected = true;
        state.runGems += 1;
        state.runCoins += 15 * comboMult;
        sfx.gem();
        particles.spawnSparkle(burstOrigin, 0x3ff4ff, 14);
        spawnFloatingText('+1 💎', '#64f6ff');
      } else if (it.type === 'magnet' && dx < 0.40 && Math.abs(state.airY - it.y) < 82) {
        it.collected = true;
        state.missionPowerups += 1;
        state.magnetTimer = 8.5;
        sfx.powerup('magnet');
        showBanner('¡IMÁN DE MONEDAS!', 1.3);
        particles.spawnSparkle(burstOrigin, 0xff5e8a, 16);
        spawnFloatingText('🧲 IMÁN', '#ff9eb8');
      } else if (it.type === 'shield' && dx < 0.40 && Math.abs(state.airY - it.y) < 82) {
        it.collected = true;
        state.missionPowerups += 1;
        if (state.hasShield) {
          if (inf && state.lives < 3) {
            state.lives += 1;
            spawnFloatingText('+1 🍃 VIDA', '#72ff98');
            showBanner('¡ESCUDO EXTRA! +1 🍃', 1.1);
          } else {
            state.runCoins += 35;
            spawnFloatingText('+35 🪙', '#72f6ff');
            showBanner('¡ESCUDO EXTRA! +35 🪙', 1.1);
          }
        } else {
          state.hasShield = true;
          spawnFloatingText('🫧 ESCUDO', '#72f6ff');
          showBanner('¡ESCUDO DE BURBUJA!', 1.3);
        }
        sfx.powerup('shield');
        particles.spawnSparkle(burstOrigin, 0x5ef2ff, 16);
      } else if (i >= playerSegIdx && it.type === 'ramp' && dx < 0.42 && state.airY < 26) {
        it.used = true;
        state.missionJumps += 1;
        state.airVy = 285 + Math.min(165, state.speed * 1.45);
        state.airY = 2;
        state.speed = Math.min(st.sledMaxSpeed + 10, state.speed + 5);
        state.squash = 1.24;
        sfx.jump();
        const sp = sampleActiveSpine(state.posZ / SEG_LEN);
        particles.spawnSplash(playerRig.root.position, sp.forward, sp.right, 10, 1.1);
      } else if (i >= playerSegIdx && isObstacle(it.type) && dx < 0.34 && state.airY < 46) {
        if (state.hasShield) {
          it.hit = true;
          state.hasShield = false;
          state.invuln = 0.9;
          state.speed = Math.min(st.sledMaxSpeed + 8, state.speed + 3);
          state.shake = 5;
          sfx.shieldPop();
          showBanner('¡ESCUDO SALVADOR!', 1.1);
          spawnFloatingText('🫧 ¡SALVADO!', '#7af7ff');
          particles.spawnSparkle(burstOrigin, 0x9efaff, 24);
        } else if (state.invuln <= 0) {
          it.hit = true;
          state.speed = Math.max(inf ? 26 : 0, state.speed * 0.56);
          state.steerVel = (state.playerX >= it.x ? 1 : -1) * 2.2;
          state.invuln = inf ? 1.25 : 0.9;
          state.missionHitCount += 1;
          state.missionDodgeStreak = 0;
          state.comboStreak = 0;
          state.comboTimer = 0;
          state.shake = 10;
          state.squash = 0.72;
          sfx.hit();
          const sp = sampleActiveSpine(state.posZ / SEG_LEN);
          particles.spawnSplash(playerRig.root.position, sp.forward, sp.right, 18, 1.4);
          if (inf) {
            state.lives -= 1;
            if (state.lives <= 0) {
              updatePlayingHUD();
              finishRun();
              return;
            }
            showBanner(`¡CHOCASTE! (${state.lives} 🍃)`, 0.95);
            spawnFloatingText('-1 🍃', '#ff7a66');
          } else {
            showBanner('¡CHOCASTE!', 0.85);
          }
        }
      } else if ((i === playerSegIdx || i === Math.max(0, playerSegIdx - 1)) && isObstacle(it.type) && !it.hit && !it.nearMissed && state.airY < 52 && dx >= 0.34 && dx <= 0.72) {
        it.nearMissed = true;
        state.missionNearMiss += 1;
        state.comboStreak = Math.min(8, state.comboStreak + 1);
        state.comboTimer = 4.2;
        state.nearMissFlash = 0.28;
        const mult = Math.min(5, 1 + state.comboStreak);
        const bonus = 10 * mult;
        state.runCoins += bonus;
        state.speed = Math.min(st.sledMaxSpeed + 12, state.speed + 3.5 + Math.min(3.0, state.comboStreak * 0.7));
        sfx.nearMiss(state.comboStreak);
        showBanner(`¡ESQUIVE AL LÍMITE ×${mult}! +${bonus} 🪙`, 1.15);
        spawnFloatingText(`¡ROCE ×${mult}!`, '#ffe66d');
        particles.spawnSparkle(burstOrigin, 0xffe66d, 12);
      }
    }
  }

  if (inf) {
    // Endless milestones every 500m: bonus coins, gem, confetti & recover +1 leaf heart!
    const milestone = Math.floor(state.distMeters / 500) * 500;
    if (milestone >= 500 && milestone > state.lastInfMilestone) {
      state.lastInfMilestone = milestone;
      state.runCoins += 60;
      state.runGems += 1;
      const healed = state.lives < 3;
      if (healed) state.lives += 1;
      sfx.missionDone();
      particles.spawnConfetti(playerRig.root.position, 55);
      showBanner(`¡${milestone}m · NIVEL ${state.infTier}! ${healed ? '+1 🍃' : '+1 💎'}`, 1.8);
      spawnFloatingText(`+${milestone}m 🏆`, '#ffe66d');
    }
  } else {
    // Fixed map goal finish at 1500m
    if (!state.goalCelebrated && state.distMeters >= 1500) {
      state.goalCelebrated = true;
      state.goalFinishing = true;
      state.finishTimer = 0;
      state.boostTimer = 0;
      state.distMeters = 1500;
      state.runCoins += 150;
      state.runGems += 3;
      save.maps[curMap().id].done = true;
      save.map1Completed = save.maps.arroyo.done;
      saveProgress();
      sfx.goal();
      particles.spawnConfetti(playerRig.root.position, 90);
      showBanner('¡META 1500m! +150 🪙 +3 💎', 2.4);
      updatePlayingHUD();
      return;
    }

    if (state.distMeters >= 500 && state.lastDistMilestone < 500) {
      state.lastDistMilestone = 500;
      particles.spawnConfetti(playerRig.root.position, 32);
      showBanner('¡500 m!', 1.2);
    } else if (state.distMeters >= 1000 && state.lastDistMilestone < 1000) {
      state.lastDistMilestone = 1000;
      particles.spawnConfetti(playerRig.root.position, 42);
      showBanner('¡1000 m!', 1.2);
    }

    if ((state.speed <= 0.4 && state.airY <= 0) || state.posZ >= (NUM_SEGS - 12) * SEG_LEN) {
      finishRun();
      return;
    }
  }

  updatePlayingHUD();
}

// =========================================================================
// 3D VISUAL SYNC, BIOME ATMOSPHERE & CAMERA CHOREOGRAPHY
// =========================================================================
const camPosSmooth = new THREE.Vector3(2.8, 3.0, 5.2);
const camLookSmooth = new THREE.Vector3(0, 1.3, 0);
const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const tmpColorA = new THREE.Color();
const tmpColorB = new THREE.Color();
const tmpColorC = new THREE.Color();
const tmpSunColor = new THREE.Color();
let camInitialized = false;

function updateVisuals(dt) {
  const t = state.time;
  const map = curMap();

  sky.material.uniforms.uTime.value = t;
  if (water) water.material.uniforms.uTime.value = t;
  if (boosts) {
    for (const m of boosts.materials) m.uniforms.uTime.value = t;
  }
  if (whirlpools) whirlpools.material.uniforms.uTime.value = t;

  // Smooth biome sky, aurora, fog & sunlight transition
  const pal = getBiomePalette(map, state.distMeters);
  tmpColorA.setRGB(pal.skyTop[0] / 255, pal.skyTop[1] / 255, pal.skyTop[2] / 255);
  tmpColorB.setRGB(pal.skyBot[0] / 255, pal.skyBot[1] / 255, pal.skyBot[2] / 255);
  tmpColorC.setRGB(pal.fog[0] / 255, pal.fog[1] / 255, pal.fog[2] / 255);
  tmpSunColor.setRGB(pal.sun[0] / 255, pal.sun[1] / 255, pal.sun[2] / 255);

  const lerpRate = Math.min(1, dt * 4);
  sky.material.uniforms.uTopColor.value.lerp(tmpColorA, lerpRate);
  sky.material.uniforms.uBotColor.value.lerp(tmpColorB, lerpRate);
  sky.material.uniforms.uAurora.value = lerp(sky.material.uniforms.uAurora.value, pal.aurora || 0, lerpRate);
  sky.material.uniforms.uNight.value = lerp(sky.material.uniforms.uNight.value, pal.ambientNight || 0, lerpRate);
  fog.color.lerp(tmpColorC, lerpRate);
  if (water) water.material.uniforms.uFogColor.value.copy(fog.color);

  sunLight.color.lerp(tmpSunColor, lerpRate);
  sunLight.intensity = lerp(sunLight.intensity, 1.48 - (pal.ambientNight || 0) * 0.42, lerpRate);
  hemiLight.intensity = lerp(hemiLight.intensity, 1.2 - (pal.ambientNight || 0) * 0.25, lerpRate);
  sky.material.uniforms.uSunColor.value.copy(sunLight.color);
  if (water) water.material.uniforms.uSunColor.value.copy(sunLight.color);

  const sunsetFactor = map.infinite
    ? clamp((pal.ambientNight || 0) * 1.15, 0, 1)
    : clamp((state.distMeters - 1350) / 180, 0, 1);
  sky.material.uniforms.uSunDir.value.set(0.28, lerp(0.42, 0.16, sunsetFactor), -0.86).normalize();

  if (clouds) {
    for (const cl of clouds.children) {
      cl.position.x = cl.userData.baseX + Math.sin(t * 0.18 * cl.userData.drift + cl.userData.phase) * 3.5;
    }
  }

  // Player world position on 3D spline
  const pullBackSegs = state.mode === 'launch' ? -state.pullPower * 1.15 : 0;
  const segFloat = (state.mode === 'hub' ? 0 : state.posZ / SEG_LEN) + pullBackSegs;
  const sp = sampleActiveSpine(segFloat);

  const worldX = sp.pos.x + sp.right.x * (state.playerX * sp.halfW);
  const worldZ = sp.pos.z + sp.right.z * (state.playerX * sp.halfW);
  const waterY = sp.pos.y;
  const bob = state.airY <= 1 ? Math.sin(t * (state.mode === 'playing' ? 12 : 3.2)) * 0.07 : 0;

  playerRig.root.position.set(worldX, waterY, worldZ);
  playerRig.root.rotation.set(0, -sp.yaw, 0);

  const airMeters = state.airY * AIR_Y_SCALE;
  playerRig.actorGroup.position.y = airMeters + bob;

  const sq = state.squash;
  const sqXZ = 1 + (1 - sq) * 0.35;
  playerRig.actorGroup.scale.set(sqXZ, sq, sqXZ);

  const airPitch = state.airY > 2 ? clamp(state.airVy * 0.0011, -0.32, 0.42) : sp.pitch * 0.85;
  const pullTilt = state.mode === 'launch' ? state.pullPower * 0.24 : 0;
  const steerRoll = state.mode === 'playing' ? clamp(-state.steerVel * 0.14, -0.42, 0.42) : 0;
  const whirlSpin = state.whirlpoolTimer > 0 ? Math.sin(t * 22) * 0.35 : 0;
  const steerYaw = (state.mode === 'playing' ? clamp(-state.steerVel * 0.09, -0.26, 0.26) : 0) + whirlSpin;

  playerRig.actorGroup.rotation.set(airPitch - pullTilt, steerYaw, steerRoll);

  // Expressive Koala animations
  const speedNorm = clamp(state.speed / 115, 0, 1.25);
  if (state.mode === 'hub') {
    playerRig.headGroup.rotation.y = Math.sin(t * 1.35) * 0.22;
    playerRig.headGroup.rotation.x = Math.sin(t * 2.1) * 0.06;
    playerRig.headGroup.rotation.z = Math.sin(t * 1.7) * 0.08;
    playerRig.koalaGroup.rotation.x = Math.sin(t * 2.6) * 0.03;
  } else if (state.mode === 'launch') {
    const tremor = state.pullPower >= 0.92 ? Math.sin(t * 55) * 0.05 : 0;
    playerRig.headGroup.rotation.y = tremor;
    playerRig.headGroup.rotation.x = -state.pullPower * 0.18;
    playerRig.headGroup.rotation.z = tremor;
    playerRig.koalaGroup.rotation.x = -state.pullPower * 0.25;
  } else {
    playerRig.headGroup.rotation.y = clamp(-state.steerVel * 0.16, -0.38, 0.38);
    playerRig.headGroup.rotation.x = state.airY > 12 ? 0.16 : -speedNorm * 0.12;
    playerRig.headGroup.rotation.z = clamp(-state.steerVel * 0.08, -0.2, 0.2);
    playerRig.koalaGroup.rotation.x = -speedNorm * 0.14;
  }

  const armJump = state.airY > 10 ? -0.95 : 0.78;
  playerRig.arms[0].rotation.x = lerp(playerRig.arms[0].rotation.x, armJump, Math.min(1, dt * 10));
  playerRig.arms[1].rotation.x = lerp(playerRig.arms[1].rotation.x, armJump, Math.min(1, dt * 10));

  const earBounce = Math.sin(t * (6 + speedNorm * 16)) * (0.04 + speedNorm * 0.09);
  playerRig.ears[0].rotation.z = earBounce;
  playerRig.ears[1].rotation.z = -earBounce;

  for (let i = 0; i < playerRig.scarfSegments.length; i++) {
    const seg = playerRig.scarfSegments[i];
    const waveFreq = 5 + speedNorm * 14;
    const waveAmp = 0.08 + speedNorm * (0.18 + i * 0.06);
    seg.rotation.y = Math.sin(t * waveFreq - i * 1.2) * waveAmp + clamp(state.steerVel * 0.12, -0.35, 0.35);
    seg.rotation.x = -0.06 + Math.cos(t * (waveFreq * 0.8) - i) * (0.06 + speedNorm * 0.09);
  }

  playerRig.koalaGroup.visible = state.invuln <= 0 || Math.floor(t * 18) % 2 === 0;

  const shadowScale = clamp(1 - airMeters * 0.11, 0.35, 1.0);
  playerRig.shadowBlob.scale.set(shadowScale, shadowScale, 1);
  playerRig.shadowBlob.material.opacity = clamp(0.36 * shadowScale, 0.1, 0.36);

  const showWake = state.mode === 'playing' && state.airY <= 4 && state.speed > 10;
  playerRig.wakeLeft.visible = showWake;
  playerRig.wakeRight.visible = showWake;
  if (showWake) {
    const wLen = clamp(state.speed / 75, 0.45, 1.6);
    playerRig.wakeLeft.scale.set(1, 1, wLen);
    playerRig.wakeRight.scale.set(1, 1, wLen);
    playerRig.wakeLeft.material.opacity = 0.35 + Math.sin(t * 16) * 0.12;
  }

  playerRig.shieldBubble.visible = state.hasShield;
  if (state.hasShield) {
    const p = 1 + Math.sin(t * 5) * 0.04;
    playerRig.shieldBubble.scale.set(p, p, p);
    playerRig.shieldBubble.rotation.y = t * 0.8;
  }
  playerRig.magnetRing.visible = state.magnetTimer > 0;
  if (state.magnetTimer > 0) {
    const p = 1 + Math.sin(t * 9) * 0.08;
    playerRig.magnetRing.scale.set(p, p, 1);
    playerRig.magnetRing.rotation.z = t * 4.5;
  }

  if (dockSlingshot) {
    dockSlingshot.updateLiana(playerRig.root.position, state.pullPower, state.mode === 'launch');
  }

  sunLight.position.set(worldX + 18, waterY + 32, worldZ + 14);
  sunLight.target.position.set(worldX + sp.forward.x * 14, waterY, worldZ + sp.forward.z * 14);
  sunLight.target.updateMatrixWorld();

  // Windowed visibility & live animations for river items (fixed track or streaming infinite chunks)
  const inf = isInfinite();
  const curSeg = inf ? Math.max(0, Math.floor(state.posZ / SEG_LEN)) : clampInt(Math.floor(state.posZ / SEG_LEN), 0, NUM_SEGS - 1);

  if (inf && infRiver) {
    infRiver.updateVisuals(t, fog.color, sunLight.color, curSeg);
    const desiredWeather = getInfiniteWeatherAt(state.distMeters);
    if (desiredWeather !== state.activeWeather) {
      state.activeWeather = desiredWeather;
      weather.setMode(desiredWeather);
    }
  } else if (riverItems) {
    const minVis = Math.max(0, curSeg - 6);
    const maxVis = Math.min(NUM_SEGS - 1, curSeg + 92);

    for (let i = 0; i < riverItems.entries.length; i++) {
      const entry = riverItems.entries[i];
      const it = entry.item;
      if (it.collected || it.hit || entry.segIdx < minVis || entry.segIdx > maxVis) {
        entry.mesh.visible = false;
        continue;
      }
      entry.mesh.visible = true;
      if (it.type === 'croc' && it.baseX !== undefined) {
        it.x = it.baseX + Math.sin(t * 1.8 + it.phase) * it.swayAmp;
      }
      const n = entry.node;
      const ix = n.pos.x + n.right.x * (it.x * n.halfW);
      const iz = n.pos.z + n.right.z * (it.x * n.halfW);
      let iy = n.pos.y + it.y * AIR_Y_SCALE;

      if (it.type === 'coin') {
        iy += 0.45 + Math.sin(t * 4.5 + entry.phase) * 0.16;
        entry.mesh.rotation.y = t * 3.6 + entry.phase;
      } else if (it.type === 'gem') {
        iy += 0.55 + Math.sin(t * 4.2 + entry.phase) * 0.22;
        entry.mesh.rotation.y = t * 2.8 + entry.phase;
      } else if (it.type === 'magnet' || it.type === 'shield') {
        iy += 0.65 + Math.sin(t * 3.8 + entry.phase) * 0.22;
        entry.mesh.rotation.y = t * 2.4 + entry.phase;
      } else if (it.type === 'log' || it.type === 'snowlog') {
        iy += Math.sin(t * 2.8 + entry.phase) * 0.08;
        entry.mesh.rotation.x = Math.sin(t * 2.4 + entry.phase) * 0.08;
      } else if (it.type === 'croc') {
        iy += Math.sin(t * 3.2 + entry.phase) * 0.07;
        entry.mesh.rotation.y = -n.yaw + Math.sin(t * 3.6 + it.phase) * 0.14;
      }

      entry.mesh.position.set(ix, iy, iz);
    }
  }

  // Update 3D Weather & Particles
  const weatherIntensity = pal.ambientNight > 0.2 ? 1.0 : 0.45;
  weather.update(dt, t, playerRig.root.position, weatherIntensity);
  particles.update(dt);

  // =========================================================================
  // CAMERA CHOREOGRAPHY
  // =========================================================================
  let targetFov = 58;
  let targetRoll = 0;
  const isPortrait = state.height > state.width;

  if (state.mode === 'hub') {
    const sway = Math.sin(t * 0.55) * (state.skinsOpen ? 0.35 : 0.65);
    const camZOff = state.skinsOpen ? (isPortrait ? -5.0 : -4.4) : (isPortrait ? -6.1 : -5.3);
    const camXOff = state.skinsOpen ? 0.35 : (isPortrait ? 0.65 : 1.35);
    const lookY = state.skinsOpen ? 0.15 : (isPortrait ? 1.05 : 1.15);
    tmpPos.set(worldX + camXOff + sway, waterY + (state.skinsOpen ? 2.25 : 2.55) + Math.sin(t * 0.9) * 0.08, worldZ + camZOff);
    tmpLook.set(worldX - (state.skinsOpen ? 0 : (isPortrait ? 0.35 : 0.25)), waterY + lookY, worldZ + 0.5);
    targetFov = isPortrait ? 55 : 46;
  } else if (state.mode === 'launch') {
    const pullBack = state.pullPower * 2.4;
    const jiggle = state.pullPower >= 0.92 ? (Math.random() - 0.5) * 0.08 : 0;
    const baseZ = isPortrait ? 9.6 : 7.8;
    const baseY = isPortrait ? 5.15 : 4.55;
    tmpPos.set(worldX + jiggle, waterY + baseY - state.pullPower * 0.35 + jiggle, worldZ + baseZ + pullBack);
    const ahead = sampleActiveSpine(14);
    tmpLook.set(ahead.pos.x, ahead.pos.y + (isPortrait ? 0.9 : 1.7), ahead.pos.z);
    targetFov = (isPortrait ? 64 : 58) + state.pullPower * 5;
  } else if (state.goalFinishing || state.mode === 'summary') {
    const orbitA = 0.55 + state.finishTimer * 0.65;
    const dist = 6.2;
    tmpPos.set(worldX + Math.sin(orbitA) * dist, waterY + 3.1, worldZ + Math.cos(orbitA) * dist);
    tmpLook.set(worldX, waterY + 1.25, worldZ);
    targetFov = 54;
  } else {
    const isClose = state.camMode === 'close';
    const backDist = isClose ? 6.4 : 8.2;
    const baseHeight = isClose ? 3.55 : 4.45;
    const boostExtra = state.doubleBoostTimer > 0 ? 1.0 : (state.boostTimer > 0 ? 0.55 : 0);

    const camTrackX = state.playerX * sp.halfW * 0.68;
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 0.09 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 0.06 : 0;

    tmpPos.copy(sp.pos)
      .addScaledVector(sp.right, camTrackX)
      .addScaledVector(sp.forward, -(backDist + boostExtra));
    tmpPos.y = waterY + baseHeight + airMeters * 0.55 + shakeY;
    tmpPos.x += shakeX;

    const lookSeg = sampleActiveSpine(segFloat + 9.5);
    tmpLook.copy(lookSeg.pos).addScaledVector(lookSeg.right, state.playerX * lookSeg.halfW * 0.35);
    tmpLook.y += 1.35 + airMeters * 0.42;

    targetFov = (isClose ? 62 : 58) + clamp(state.speed / 120, 0, 1) * 8 + (state.doubleBoostTimer > 0 ? 4 : 0);
    targetRoll = clamp(-state.steerVel * 0.028 - sp.curve * 0.008, -0.10, 0.10);
  }

  if (!camInitialized) {
    camPosSmooth.copy(tmpPos);
    camLookSmooth.copy(tmpLook);
    camInitialized = true;
  } else {
    const smoothRate = state.mode === 'playing' ? 10.5 : 6.0;
    const alpha = Math.min(1, dt * smoothRate);
    camPosSmooth.lerp(tmpPos, alpha);
    camLookSmooth.lerp(tmpLook, alpha);
  }

  camera.position.copy(camPosSmooth);
  camera.lookAt(camLookSmooth);
  camera.rotateZ(targetRoll);
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 6));
    camera.updateProjectionMatrix();
  }

  sky.mesh.position.copy(camera.position);
}

// =========================================================================
// MAIN LOOP
// =========================================================================
syncHubUI();
setMode('hub');

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  updateGame(dt);
  updateVisuals(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
