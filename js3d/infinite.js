import * as THREE from '../vendor/three.module.min.js';
import {
  SEG_LEN,
  METERS_PER_SEG,
  INFINITE_BIOME_SPAN,
  clamp,
  lerp,
  easeInOutCos,
  getInfiniteBiomePalette,
  biomeAt
} from './game-data.js';
import {
  SEG_LEN_3D,
  RIVER_HALF_W,
  AIR_Y_SCALE,
  LEAD_SEGS,
  disposeObject3D,
  createWaterMesh,
  createTerrainMesh,
  createBoostMeshes,
  createWhirlpoolMeshes
} from './world.js';
import {
  buildArches,
  buildRiverItems,
  buildSceneryInstances
} from './models.js';

export const CHUNK_SEGS = 48; // 120 meters per streaming 3D chunk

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

export function getInfiniteDifficultyTier(meters) {
  return 1 + Math.floor(Math.max(0, meters) / 500);
}

export function getInfiniteWeatherAt(meters) {
  const sc = biomeAt({ infinite: true }, meters).scenery;
  if (sc === 'mangrove' || sc === 'jungle' || sc === 'swamp') return 'fireflies';
  if (sc === 'pines' || sc === 'ice' || sc === 'crystal') return 'snow';
  return null;
}

function populateInfiniteScenery(kind, rng, side, seg, i) {
  const push = (type, xMin, xRange, sMin, sRange) => {
    seg.scenery.push({ type, x: side * (xMin + rng() * xRange), s: sMin + rng() * sRange });
  };
  if (kind === 'arroyo_meadow') {
    if (i % 4 === 0 && rng() < 0.7) push('fence', 1.22, 0.06, 1, 0);
    if (rng() < 0.38) push('eucalyptus', 1.55, 1.45, 0.85, 0.55);
    else if (rng() < 0.14) push('lantern', 1.28, 0, 1, 0);
    else if (rng() < 0.22) push('reeds', 1.12, 0.18, 0.8, 0.45);
  } else if (kind === 'arroyo_canyon') {
    if (rng() < 0.35) push('redrock', 1.45, 1.3, 0.9, 0.8);
    else if (rng() < 0.20) push('eucalyptus', 1.65, 1.35, 0.78, 0.42);
    else if (rng() < 0.16) push('reeds', 1.10, 0.14, 0.85, 0.4);
  } else if (kind === 'arroyo_emerald') {
    if (rng() < 0.28) push(rng() < 0.55 ? 'blossomPink' : 'blossomAmber', 1.45, 1.5, 0.88, 0.55);
    else if (rng() < 0.16) push('eucalyptus', 1.6, 1.5, 0.9, 0.5);
    else if (rng() < 0.08) push('cabin', 2.15, 0.65, 1.0, 0.2);
    else if (rng() < 0.12) push('lantern', 1.28, 0, 1, 0);
  } else if (kind === 'mangrove') {
    if (rng() < 0.34) push('mangrove', 1.48, 1.4, 0.85, 0.5);
    else if (rng() < 0.22) push('fern', 1.14, 0.32, 0.8, 0.5);
    else if (rng() < 0.14) push('palm', 1.58, 1.3, 0.9, 0.4);
  } else if (kind === 'jungle') {
    if (rng() < 0.36) push('palm', 1.5, 1.5, 0.85, 0.5);
    else if (rng() < 0.24) push('fern', 1.12, 0.35, 0.85, 0.5);
    else if (rng() < 0.10) push('hut', 2.1, 0.6, 0.95, 0.2);
  } else if (kind === 'swamp') {
    if (rng() < 0.32) push('mangrove', 1.5, 1.5, 0.9, 0.5);
    else if (rng() < 0.20) push('reeds', 1.12, 0.18, 0.85, 0.4);
    else if (rng() < 0.14) push('lantern', 1.28, 0, 1, 0);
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

export class InfiniteRiverManager {
  constructor(parentGroup, map, seed) {
    this.parentGroup = parentGroup;
    this.map = map;
    this.rng = mulberry32(seed);
    this.segs = new Map();
    this.nodes = new Map();
    this.chunks = new Map();
    this.nextSegIdx = 0;

    // 3D Spline integration cursor
    this.cx = 0;
    this.cz = 0;
    this.yaw = 0;
    this.elev2D = 0;

    // Elevation wave state
    this.hillStart = 0;
    this.hillEnd = 34;
    this.hillFrom = 0;
    this.hillTo = -360;

    // Dynamic winding S-curve state machine ("con muchos giros")
    this.curvePhase = 'straight'; // 'straight' | 'enter' | 'hold' | 'exit'
    this.curveStep = 0;
    this.curveLen = 10;
    this.curveAmp = 0;
    this.curveDir = this.rng() < 0.5 ? 1 : -1;

    // Gameplay pattern cursor
    this.nextPatternSeg = 16;
    this.lastObsSeg = 10;
    this.nextPowerupSeg = 42;
    this.powerupToggle = 0;

    // Pre-populate upstream nodes (-LEAD_SEGS .. -1) for Hub & Launch views
    const pal0 = getInfiniteBiomePalette(0);
    for (let k = LEAD_SEGS; k >= 1; k--) {
      const idx = -k;
      this.nodes.set(idx, {
        segIdx: idx,
        meters: idx * METERS_PER_SEG,
        pos: new THREE.Vector3(0, 0, k * SEG_LEN_3D),
        forward: new THREE.Vector3(0, 0, -1),
        right: new THREE.Vector3(1, 0, 0),
        yaw: 0,
        pitch: 0,
        curve: 0,
        halfW: RIVER_HALF_W,
        pal: pal0
      });
    }

    // Generate initial runway & build upstream chunk (-1) + first 4 forward chunks (0..3)
    this.ensureGeneratedUpTo(CHUNK_SEGS * 4 + 20);
    this.buildUpstreamChunk();
    this.updateStreaming(0);
  }

  stepCurve(i, diff) {
    let curveVal = 0;
    if (this.curvePhase === 'straight') {
      curveVal = 0;
      this.curveStep++;
      if (this.curveStep >= this.curveLen) {
        this.curvePhase = 'enter';
        this.curveStep = 0;
        this.curveLen = Math.max(7, Math.floor(lerp(13, 8, clamp(diff, 0, 1)) + this.rng() * 6));
        // Strongly bias reversal into S-bends when yaw is already swung far to one side!
        if (this.yaw > 0.42) this.curveDir = -1;
        else if (this.yaw < -0.42) this.curveDir = 1;
        else this.curveDir = this.rng() < 0.72 ? -this.curveDir : this.curveDir;
        const baseAmp = lerp(2.6, 5.2, clamp(diff, 0, 1.3) / 1.3);
        this.curveAmp = this.curveDir * baseAmp * (0.65 + this.rng() * 0.45);
      }
    } else if (this.curvePhase === 'enter') {
      curveVal = this.curveAmp * easeInOutCos(this.curveStep / Math.max(1, this.curveLen));
      this.curveStep++;
      if (this.curveStep >= this.curveLen) {
        this.curvePhase = 'hold';
        this.curveStep = 0;
        this.curveLen = Math.floor(lerp(22, 16, clamp(diff, 0, 1)) + this.rng() * 18);
      }
    } else if (this.curvePhase === 'hold') {
      curveVal = this.curveAmp;
      this.curveStep++;
      // If we're getting near max heading swing, exit early into a counter-turn!
      const nearLimit = (this.curveDir > 0 && this.yaw > 0.88) || (this.curveDir < 0 && this.yaw < -0.88);
      if (this.curveStep >= this.curveLen || nearLimit) {
        this.curvePhase = 'exit';
        this.curveStep = 0;
        this.curveLen = Math.max(7, Math.floor(10 + this.rng() * 6));
      }
    } else {
      curveVal = this.curveAmp * (1 - easeInOutCos(this.curveStep / Math.max(1, this.curveLen)));
      this.curveStep++;
      if (this.curveStep >= this.curveLen) {
        // Frequent direct chicane S-turns at higher distances!
        if (this.rng() < clamp(0.28 + diff * 0.35, 0.25, 0.72)) {
          this.curvePhase = 'enter';
          this.curveStep = 0;
          this.curveLen = Math.max(7, Math.floor(9 + this.rng() * 5));
          this.curveDir = -this.curveDir;
          const baseAmp = lerp(2.8, 5.4, clamp(diff, 0, 1.3) / 1.3);
          this.curveAmp = this.curveDir * baseAmp * (0.7 + this.rng() * 0.4);
        } else {
          this.curvePhase = 'straight';
          this.curveStep = 0;
          this.curveLen = Math.max(3, Math.floor(lerp(11, 4, clamp(diff, 0, 1)) + this.rng() * 6));
        }
      }
    }
    return curveVal;
  }

  pickObstacleType(meters, sceneryKind, pFirst) {
    const r = this.rng();
    // Biome & distance-escalating hazard catalog
    if (sceneryKind === 'ice' || sceneryKind === 'crystal' || sceneryKind === 'pines') {
      return r < pFirst ? 'iceberg' : 'snowlog';
    }
    if (sceneryKind === 'mangrove' || sceneryKind === 'jungle' || sceneryKind === 'swamp') {
      return r < pFirst ? 'croc' : 'log';
    }
    // Beyond 1800m, even canyon/valley zones mix in crocodiles & icebergs!
    if (meters >= 1800 && r < 0.25) return 'croc';
    return r < pFirst ? 'rock' : 'log';
  }

  pickLowObstacle(sceneryKind) {
    if (sceneryKind === 'ice' || sceneryKind === 'crystal' || sceneryKind === 'pines') return 'snowlog';
    return 'log';
  }

  makeItem(type, x, y, diff) {
    const it = { type, x, y, collected: false, hit: false, used: false };
    if (type === 'croc') {
      it.baseX = x;
      it.phase = this.rng() * Math.PI * 2;
      it.swayAmp = Math.min(0.22, 0.12 + diff * 0.05 + this.rng() * 0.04);
    }
    return it;
  }

  ensureGeneratedUpTo(targetSeg) {
    while (this.nextSegIdx <= targetSeg) {
      const i = this.nextSegIdx;
      const meters = i * METERS_PER_SEG;
      const diff = clamp(meters / 2000, 0, 1.6);

      // Elevation rolling downhill wave
      if (i >= this.hillEnd) {
        this.hillStart = i;
        const len = 30 + Math.floor(this.rng() * 28);
        this.hillEnd = i + len;
        this.hillFrom = this.elev2D;
        const drop = -len * lerp(14, 18, clamp(diff, 0, 1));
        const wave = (this.rng() - 0.35) * lerp(620, 860, clamp(diff, 0, 1));
        this.hillTo = this.hillFrom + drop + wave;
      }
      const ht = easeInOutCos((i - this.hillStart) / Math.max(1, this.hillEnd - this.hillStart));
      this.elev2D = lerp(this.hillFrom, this.hillTo, ht);

      const curve = i < 10 ? 0 : this.stepCurve(i, diff);

      const seg = {
        idx: i,
        z: i * SEG_LEN,
        y: this.elev2D,
        curve,
        items: [],
        scenery: [],
        boosts: [],
        hazards: [],
        arch: null
      };

      // Arches: start arch + festive milestone arch every 500m (200 segs) forever!
      if (i === 3) {
        seg.arch = { type: 'start', label: 'MAPA ∞ · RÍO INFINITO' };
      } else if (i > 0 && i % 200 === 0) {
        const tier = getInfiniteDifficultyTier(meters);
        seg.arch = { type: 'milestone', label: `${Math.round(meters)}m · NV ${tier}` };
      }

      // Scenery per active cycling biome
      if (i >= 2) {
        const kind = biomeAt(this.map, meters).scenery;
        for (const side of [-1, 1]) {
          populateInfiniteScenery(kind, this.rng, side, seg, i);
        }
      }

      this.segs.set(i, seg);

      // Build corresponding 3D spine node
      const cy = seg.y * 0.0082;
      const fwdX = Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = Math.sin(this.yaw);
      const node = {
        segIdx: i,
        meters,
        pos: new THREE.Vector3(this.cx, cy, this.cz),
        forward: new THREE.Vector3(fwdX, 0, fwdZ),
        right: new THREE.Vector3(rightX, 0, rightZ),
        yaw: this.yaw,
        pitch: 0,
        curve,
        halfW: RIVER_HALF_W,
        pal: getInfiniteBiomePalette(meters)
      };
      this.nodes.set(i, node);

      // Update previous node's smooth pitch now that next node exists
      const prevNode = this.nodes.get(i - 1);
      if (prevNode) {
        const dx = node.pos.x - prevNode.pos.x;
        const dy = node.pos.y - prevNode.pos.y;
        const dz = node.pos.z - prevNode.pos.z;
        prevNode.pitch = Math.atan2(dy, Math.hypot(dx, dz) || 1);
      }

      // Integrate next spine position (bold ±61° sweeps, safe max turn rate for zero terrain fold)
      this.cx += fwdX * SEG_LEN_3D;
      this.cz += fwdZ * SEG_LEN_3D;
      const dYaw = clamp(curve * 0.0095, -0.036, 0.036);
      this.yaw = clamp(this.yaw * 0.9965 + dYaw, -1.06, 1.06);

      this.nextSegIdx++;
    }

    // Populate gameplay patterns up to (nextSegIdx - 12) so multi-segment patterns never overrun
    const lanes = [-0.58, 0, 0.58];
    while (this.nextPatternSeg < this.nextSegIdx - 12) {
      const idx = this.nextPatternSeg;
      const meters = idx * METERS_PER_SEG;
      const diff = clamp(meters / 2000, 0, 1.6);
      const minGap = Math.max(7, Math.round(lerp(12, 7, clamp(diff, 0, 1.2) / 1.2)));
      const kind = biomeAt(this.map, meters).scenery;
      const allowWhirlpool = meters >= 1200 || kind === 'ice' || kind === 'crystal' || kind === 'pines';

      // Periodic Magnet / Shield power-up
      if (idx >= this.nextPowerupSeg) {
        const pLane = lanes[Math.floor(this.rng() * 3)];
        const pType = this.powerupToggle % 2 === 0 ? 'magnet' : 'shield';
        this.powerupToggle++;
        const sTarget = this.segs.get(idx + 3);
        if (sTarget) sTarget.items.push(this.makeItem(pType, pLane, 22, diff));
        this.nextPowerupSeg = idx + 64 + Math.floor(this.rng() * 30);
      }

      const roll = this.rng();
      if (roll < 0.24) {
        // Single or Double Turbo Rapid + coins (+ flank hazard)
        const isDouble = idx > 28 && this.rng() < (0.45 + diff * 0.15);
        const activeLanes = isDouble
          ? (this.rng() < 0.5 ? [lanes[0], lanes[1]] : [lanes[1], lanes[2]])
          : [lanes[Math.floor(this.rng() * 3)]];
        const len = 4 + Math.floor(this.rng() * 2);
        for (let k = 0; k < len; k++) {
          const s = this.segs.get(idx + k);
          if (!s) continue;
          for (const bLane of activeLanes) {
            s.boosts.push({ x: bLane, w: isDouble ? 0.52 : 0.48, double: isDouble });
            s.items.push(this.makeItem('coin', bLane, 18, diff));
          }
        }
        const otherLanes = lanes.filter((l) => activeLanes.every((a) => Math.abs(l - a) > 0.3));
        const obsIdx = idx + 1;
        if (otherLanes.length > 0 && idx >= 24 && obsIdx - this.lastObsSeg >= minGap && this.rng() < 0.55) {
          const bLane = otherLanes[Math.floor(this.rng() * otherLanes.length)];
          if (allowWhirlpool && this.rng() < 0.45) {
            this.addWhirlpool(obsIdx, bLane);
          } else {
            const s = this.segs.get(obsIdx);
            if (s) s.items.push(this.makeItem(this.pickObstacleType(meters, kind, 0.55), bLane, 0, diff));
          }
          this.lastObsSeg = obsIdx;
        }
        this.nextPatternSeg += len + Math.max(7, Math.round(lerp(10, 7, clamp(diff, 0, 1))));
      } else if (roll < 0.42) {
        // Jump ramp + high coin/gem arc + log underneath
        const lane = lanes[Math.floor(this.rng() * 3)];
        const sRamp = this.segs.get(idx);
        if (sRamp) sRamp.items.push(this.makeItem('ramp', lane, 0, diff));
        for (let k = 1; k <= 6; k++) {
          const s = this.segs.get(idx + k);
          if (!s) continue;
          const arcY = Math.sin((k / 6) * Math.PI) * 145 + 24;
          s.items.push(this.makeItem(k === 3 && this.rng() < 0.58 ? 'gem' : 'coin', lane, arcY, diff));
        }
        const underIdx = idx + 3;
        if (idx >= 24 && underIdx - this.lastObsSeg >= minGap && this.rng() < 0.72) {
          const s = this.segs.get(underIdx);
          if (s) s.items.push(this.makeItem(this.pickLowObstacle(kind), lane, 0, diff));
          this.lastObsSeg = underIdx;
        }
        this.nextPatternSeg += Math.max(11, Math.round(lerp(15, 11, clamp(diff, 0, 1))));
      } else if (roll < 0.64) {
        // Sweeping coin ribbon across lanes + offset obstacle
        const startLane = lanes[Math.floor(this.rng() * 3)];
        const endLane = lanes[Math.floor(this.rng() * 3)];
        const count = 6;
        for (let k = 0; k < count; k++) {
          const s = this.segs.get(idx + k);
          if (!s) continue;
          const cx = lerp(startLane, endLane, k / (count - 1));
          s.items.push(this.makeItem(k === count - 1 && this.rng() < 0.5 ? 'gem' : 'coin', cx, 16, diff));
        }
        const obsIdx = idx + 3;
        if (idx >= 24 && obsIdx - this.lastObsSeg >= minGap && this.rng() < (0.62 + diff * 0.2)) {
          const safeClear = lerp(startLane, endLane, 0.5);
          const cands = lanes.filter((l) => Math.abs(l - safeClear) > 0.42);
          if (cands.length > 0) {
            const s = this.segs.get(obsIdx);
            if (s) s.items.push(this.makeItem(this.pickObstacleType(meters, kind, 0.58), cands[Math.floor(this.rng() * cands.length)], 0, diff));
            this.lastObsSeg = obsIdx;
          }
        }
        this.nextPatternSeg += Math.max(9, Math.round(lerp(12, 9, clamp(diff, 0, 1))));
      } else {
        // Escalating Obstacle Slalom (always keeps at least 1 safe lane!)
        const safeLane = lanes[Math.floor(this.rng() * 3)];
        if (idx >= 22 && idx - this.lastObsSeg >= minGap) {
          const blocked = lanes.filter((l) => l !== safeLane);
          const twoLaneProb = clamp(0.28 + diff * 0.34, 0.28, 0.76);
          const blockCount = this.rng() < twoLaneProb ? 2 : 1;
          const s = this.segs.get(idx);
          if (s) {
            for (let b = 0; b < blockCount; b++) {
              const obsX = blocked[b] + (this.rng() - 0.5) * 0.08;
              if (allowWhirlpool && b === 1 && this.rng() < 0.5) {
                this.addWhirlpool(idx, blocked[b]);
              } else {
                s.items.push(this.makeItem(this.pickObstacleType(meters, kind, 0.60), obsX, 0, diff));
              }
            }
          }
          this.lastObsSeg = idx;
        }
        for (let k = -1; k <= 2; k++) {
          const s = this.segs.get(idx + k);
          if (s) s.items.push(this.makeItem(k === 1 && this.rng() < 0.35 ? 'gem' : 'coin', safeLane, 18, diff));
        }
        this.nextPatternSeg += Math.max(8, Math.round(lerp(13, 8, clamp(diff, 0, 1.2) / 1.2)));
      }
    }
  }

  addWhirlpool(center, x) {
    for (let k = -1; k <= 1; k++) {
      const s = this.segs.get(center + k);
      if (s) s.hazards.push({ type: 'whirlpool', x, w: 0.46, center: k === 0 });
    }
  }

  buildUpstreamChunk() {
    const chunkNodes = [];
    for (let idx = -LEAD_SEGS; idx <= 0; idx++) {
      chunkNodes.push(this.nodes.get(idx));
    }
    const group = new THREE.Group();
    const water = createWaterMesh(chunkNodes);
    const terrain = createTerrainMesh(chunkNodes);
    const scenery = buildSceneryInstances([], chunkNodes, this.map, {
      segOffset: LEAD_SEGS,
      includeUpstream: true,
      startIdx: 0,
      endIdx: 0
    });
    group.add(water.mesh, terrain, scenery);
    this.parentGroup.add(group);
    this.chunks.set(-1, {
      group,
      water,
      boosts: { materials: [] },
      whirlpools: null,
      riverItems: { entries: [] },
      clouds: null
    });
  }

  buildChunk(chunkIdx) {
    const startSeg = chunkIdx * CHUNK_SEGS;
    const endSeg = startSeg + CHUNK_SEGS;
    this.ensureGeneratedUpTo(endSeg + 18);

    const chunkSegs = [];
    const chunkNodes = [];
    for (let i = startSeg; i <= endSeg; i++) {
      chunkNodes.push(this.nodes.get(i));
      if (i < endSeg) chunkSegs.push(this.segs.get(i));
    }

    const group = new THREE.Group();
    const water = createWaterMesh(chunkNodes);
    const terrain = createTerrainMesh(chunkNodes);
    const boosts = createBoostMeshes(chunkSegs, chunkNodes, 0);
    const whirlpools = createWhirlpoolMeshes(chunkSegs, chunkNodes, 0);
    const arches = buildArches(chunkSegs, chunkNodes, this.map, 0);
    const scenery = buildSceneryInstances(chunkSegs, chunkNodes, this.map, {
      segOffset: 0,
      includeUpstream: false,
      startIdx: 0,
      endIdx: chunkSegs.length
    });
    const riverItems = buildRiverItems(chunkSegs, chunkNodes, 0);

    // 3 fluffy low-poly clouds floating overhead per chunk (chunk-owned so disposal is self-contained)
    const cloudGroup = new THREE.Group();
    const cMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      emissive: 0xffe8cc,
      emissiveIntensity: 0.16,
      flatShading: true
    });
    const cGeo = new THREE.IcosahedronGeometry(1, 1);
    for (let c = 0; c < 3; c++) {
      const node = chunkNodes[Math.floor((c + 0.5) * (CHUNK_SEGS / 3))];
      const cloud = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const m = new THREE.Mesh(cGeo, cMat);
        const r = 3.2 + ((chunkIdx * 5 + c * 3 + p * 2) % 4) * 0.9;
        m.scale.set(r * 1.45, r * 0.72, r * 1.05);
        m.position.set((p - 1) * 4.2, (p % 2) * 1.1, (p - 1) * 1.1);
        cloud.add(m);
      }
      const side = ((chunkIdx + c) % 2 === 0 ? 1 : -1) * (18 + ((chunkIdx * 13 + c * 17) % 34));
      cloud.position.set(
        node.pos.x + node.right.x * side,
        node.pos.y + 34 + ((chunkIdx * 7 + c * 11) % 18),
        node.pos.z + node.right.z * side
      );
      cloud.userData = { baseX: cloud.position.x, drift: 0.35, phase: chunkIdx * 2.1 + c };
      cloudGroup.add(cloud);
    }

    group.add(water.mesh, terrain, boosts.group, whirlpools.group, arches, scenery, riverItems.group, cloudGroup);
    this.parentGroup.add(group);

    this.chunks.set(chunkIdx, {
      group,
      water,
      boosts,
      whirlpools,
      riverItems,
      clouds: cloudGroup
    });
  }

  updateStreaming(playerSegIdx) {
    const curChunk = Math.max(0, Math.floor(playerSegIdx / CHUNK_SEGS));
    const minKeep = Math.max(-1, curChunk - 1);
    const maxNeeded = curChunk + 3;

    // Build any missing chunks ahead
    for (let c = Math.max(0, curChunk - 1); c <= maxNeeded; c++) {
      if (!this.chunks.has(c)) {
        this.buildChunk(c);
      }
    }

    // Dispose old chunks well behind the camera so memory stays flat forever
    for (const [cIdx, ch] of this.chunks.entries()) {
      if (cIdx < minKeep) {
        this.parentGroup.remove(ch.group);
        disposeObject3D(ch.group);
        this.chunks.delete(cIdx);
      }
    }

    // Prune ancient segment/node data far behind player
    const pruneBefore = (curChunk - 2) * CHUNK_SEGS;
    if (pruneBefore > 0) {
      for (const k of this.segs.keys()) {
        if (k < pruneBefore) this.segs.delete(k);
        else break;
      }
      for (const k of this.nodes.keys()) {
        if (k >= 0 && k < pruneBefore) this.nodes.delete(k);
      }
    }
  }

  getSeg(segIdx) {
    if (segIdx < 0) return null;
    if (segIdx >= this.nextSegIdx) this.ensureGeneratedUpTo(segIdx + 12);
    return this.segs.get(segIdx) || null;
  }

  sampleSpine(segFloat, out = null) {
    const clamped = Math.max(-LEAD_SEGS, segFloat);
    const i0 = Math.floor(clamped);
    const i1 = i0 + 1;
    if (i1 >= this.nextSegIdx) this.ensureGeneratedUpTo(i1 + 12);
    const n0 = this.nodes.get(i0) || this.nodes.values().next().value;
    const n1 = this.nodes.get(i1) || n0;
    const t = clamped - i0;

    const res = out || {
      pos: new THREE.Vector3(),
      forward: new THREE.Vector3(),
      right: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      halfW: RIVER_HALF_W,
      curve: 0
    };
    res.pos.lerpVectors(n0.pos, n1.pos, t);
    res.forward.lerpVectors(n0.forward, n1.forward, t).normalize();
    res.right.lerpVectors(n0.right, n1.right, t).normalize();
    res.yaw = lerp(n0.yaw, n1.yaw, t);
    res.pitch = lerp(n0.pitch, n1.pitch, t);
    res.halfW = lerp(n0.halfW, n1.halfW, t);
    res.curve = lerp(n0.curve, n1.curve, t);
    return res;
  }

  updateVisuals(t, fogColor, sunColor, curSeg) {
    const minVis = Math.max(0, curSeg - 6);
    const maxVis = curSeg + 96;

    for (const ch of this.chunks.values()) {
      ch.water.material.uniforms.uTime.value = t;
      ch.water.material.uniforms.uFogColor.value.copy(fogColor);
      ch.water.material.uniforms.uSunColor.value.copy(sunColor);
      for (const m of ch.boosts.materials) m.uniforms.uTime.value = t;
      if (ch.whirlpools) ch.whirlpools.material.uniforms.uTime.value = t;

      if (ch.clouds) {
        for (const cl of ch.clouds.children) {
          cl.position.x = cl.userData.baseX + Math.sin(t * 0.18 * cl.userData.drift + cl.userData.phase) * 3.5;
        }
      }

      const entries = ch.riverItems.entries;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const it = entry.item;
        if (it.collected || it.hit || entry.segIdx < minVis || entry.segIdx > maxVis) {
          entry.mesh.visible = false;
          continue;
        }
        entry.mesh.visible = true;
        if (it.type === 'croc' && it.baseX !== undefined) {
          it.x = it.baseX + Math.sin(t * 2.0 + it.phase) * it.swayAmp;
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
  }

  dispose() {
    for (const ch of this.chunks.values()) {
      this.parentGroup.remove(ch.group);
      disposeObject3D(ch.group);
    }
    this.chunks.clear();
    this.segs.clear();
    this.nodes.clear();
  }
}
