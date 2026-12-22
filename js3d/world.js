import * as THREE from '../vendor/three.module.min.js';
import {
  NUM_SEGS,
  GOAL_SEG,
  METERS_PER_SEG,
  clamp,
  lerp,
  easeInOutCos,
  getBiomePalette
} from './game-data.js';

export const SEG_LEN_3D = METERS_PER_SEG; // 2.5 world units per track segment (1 unit = 1 meter)
export const RIVER_HALF_W = 5.6;
export const AIR_Y_SCALE = 0.032; // maps 2D airY (~155 max) to ~5.0m 3D jump height
export const LEAD_SEGS = 48; // long upstream river behind start dock so Hub & Launch never see a cut edge

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
}

function hashNoise(i, side) {
  const n = Math.sin(i * 12.9898 + side * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

function smoothHill(i, side) {
  const a = Math.sin(i * 0.14 + side * 1.7) * 0.55;
  const b = Math.sin(i * 0.31 - side * 2.4) * 0.30;
  const c = (hashNoise(i, side) - 0.5) * 0.35;
  return a + b + c;
}

export function getBankRelativeY(absX, segIdx, side, cliffHeight) {
  const h = smoothHill(segIdx, side);
  const h2 = smoothHill(segIdx * 0.6 + 19, side * 3);
  const pts = [
    [0.95, -0.8],
    [1.03, 0.16],
    [1.24, 0.50 + Math.max(0, h * 0.12)],
    [1.62, 1.12 + h * 0.32],
    [2.70, 2.25 + h * 0.85 + Math.abs(h2) * 0.5],
    [4.45, cliffHeight * 0.55 + h2 * 2.4 + Math.max(0, h) * 1.6],
    [7.20, cliffHeight * 1.25 + h * 3.8 + Math.abs(h2) * 3.0]
  ];
  if (absX <= pts[0][0]) return pts[0][1];
  for (let k = 0; k < pts.length - 1; k++) {
    if (absX <= pts[k + 1][0]) {
      const t = (absX - pts[k][0]) / (pts[k + 1][0] - pts[k][0]);
      return lerp(pts[k][1], pts[k + 1][1], t);
    }
  }
  return pts[pts.length - 1][1];
}

// Builds a continuous 3D spine from the track's curve & elevation arrays.
export function buildRiverSpine(track, map) {
  const total = NUM_SEGS + LEAD_SEGS;
  const nodes = new Array(total);

  let cx = 0;
  let cz = 0;
  let yaw = 0;

  for (let i = 0; i < NUM_SEGS; i++) {
    const seg = track[i];
    const meters = i * METERS_PER_SEG;
    const cy = seg.y * 0.0082;

    const lagoonT = easeInOutCos((i - (GOAL_SEG - 12)) / 36);
    const halfW = lerp(RIVER_HALF_W, 15.2, lagoonT);

    const fwdX = Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = Math.sin(yaw);

    nodes[i + LEAD_SEGS] = {
      segIdx: i,
      meters,
      pos: new THREE.Vector3(cx, cy, cz),
      forward: new THREE.Vector3(fwdX, 0, fwdZ),
      right: new THREE.Vector3(rightX, 0, rightZ),
      yaw,
      pitch: 0,
      curve: seg.curve,
      halfW,
      pal: getBiomePalette(map, meters)
    };

    cx += fwdX * SEG_LEN_3D;
    cz += fwdZ * SEG_LEN_3D;
    yaw = clamp(yaw * 0.996 + seg.curve * 0.010, -0.78, 0.78);
  }

  const pal0 = getBiomePalette(map, 0);
  for (let k = 1; k <= LEAD_SEGS; k++) {
    const idx = LEAD_SEGS - k;
    nodes[idx] = {
      segIdx: -k,
      meters: -k * METERS_PER_SEG,
      pos: new THREE.Vector3(0, 0, k * SEG_LEN_3D),
      forward: new THREE.Vector3(0, 0, -1),
      right: new THREE.Vector3(1, 0, 0),
      yaw: 0,
      pitch: 0,
      curve: 0,
      halfW: RIVER_HALF_W,
      pal: pal0
    };
  }

  for (let j = 0; j < total; j++) {
    const prev = nodes[Math.max(0, j - 1)];
    const next = nodes[Math.min(total - 1, j + 1)];
    const dx = next.pos.x - prev.pos.x;
    const dy = next.pos.y - prev.pos.y;
    const dz = next.pos.z - prev.pos.z;
    const horiz = Math.hypot(dx, dz) || 1;
    nodes[j].pitch = Math.atan2(dy, horiz);
    nodes[j].tangent3D = new THREE.Vector3(dx, dy, dz).normalize();
  }

  return nodes;
}

export function sampleSpine(spine, segFloat, out = null) {
  const maxSeg = NUM_SEGS - 1;
  const clamped = clamp(segFloat, -LEAD_SEGS, maxSeg - 0.001);
  const fIdx = clamped + LEAD_SEGS;
  const i0 = Math.floor(fIdx);
  const i1 = Math.min(spine.length - 1, i0 + 1);
  const t = fIdx - i0;
  const n0 = spine[i0];
  const n1 = spine[i1];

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

// =========================================================================
// CONTINUOUS 3D WATER RIBBON WITH STYLIZED GLSL SHADER
// =========================================================================
export function createWaterMesh(spine) {
  const cols = 7;
  const rows = spine.length;
  const positions = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);
  const colors = new Float32Array(rows * cols * 3);
  const indices = [];

  for (let r = 0; r < rows; r++) {
    const n = spine[r];
    const pal = n.pal;
    const stripe = ((Math.floor(n.segIdx / 2) % 2) + 2) % 2 === 0;
    const wc = stripe ? pal.waterA : pal.waterB;

    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const lat = (u * 2 - 1) * (n.halfW * 1.04);
      const vi = r * cols + c;
      positions[vi * 3] = n.pos.x + n.right.x * lat;
      positions[vi * 3 + 1] = n.pos.y;
      positions[vi * 3 + 2] = n.pos.z + n.right.z * lat;

      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = n.meters * 0.14;

      const centerFactor = 1.0 - Math.abs(u - 0.5) * 0.18;
      colors[vi * 3] = (wc[0] / 255) * centerFactor;
      colors[vi * 3 + 1] = (wc[1] / 255) * centerFactor;
      colors[vi * 3 + 2] = (wc[2] / 255) * centerFactor;
    }

    if (r < rows - 1) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(0xbce8f4) },
      uFogNear: { value: 78 },
      uFogFar: { value: 215 },
      uSunColor: { value: new THREE.Color(0xfff6d2) }
    },
    vertexShader: `
      uniform float uTime;
      attribute vec3 color;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vFogDepth;
      varying float vWave;
      void main() {
        vUv = uv;
        vColor = color;
        vec3 p = position;
        float edgeMask = smoothstep(0.0, 0.15, uv.x) * smoothstep(1.0, 0.85, uv.x);
        float w = sin(uv.y * 5.2 - uTime * 4.4 + uv.x * 7.0) * 0.055
                + cos(uv.y * 2.9 - uTime * 2.8 - uv.x * 5.0) * 0.04;
        p.y += w * edgeMask;
        vWave = w;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uSunColor;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vFogDepth;
      varying float vWave;

      void main() {
        vec3 col = vColor;

        float flowY = vUv.y - uTime * 1.15;
        float streak1 = sin(flowY * 6.5 + sin(vUv.x * 16.0) * 1.4) * 0.5 + 0.5;
        float streak2 = sin((vUv.y - uTime * 1.65) * 11.0 + vUv.x * 22.0) * 0.5 + 0.5;
        float caustic = smoothstep(0.76, 0.98, streak1 * 0.65 + streak2 * 0.45);
        col += vec3(0.16, 0.28, 0.30) * caustic;

        float crest = smoothstep(0.02, 0.08, vWave);
        col += uSunColor * crest * 0.14;

        float sunBand = exp(-pow((vUv.x - 0.54) * 4.2, 2.0));
        float glint = smoothstep(0.86, 0.99, sin(vUv.y * 19.0 - uTime * 6.2 + sin(vUv.x * 30.0)) * 0.5 + 0.5);
        col += uSunColor * glint * sunBand * 0.32;

        float edgeDist = min(vUv.x, 1.0 - vUv.x);
        float wobble = sin(vUv.y * 5.0 - uTime * 3.1) * 0.015 + cos(vUv.y * 9.5 + uTime * 2.0) * 0.008;
        float foamOuter = 1.0 - smoothstep(0.02, 0.075 + wobble, edgeDist);
        float foamLine = smoothstep(0.085 + wobble, 0.095 + wobble, edgeDist) * (1.0 - smoothstep(0.095 + wobble, 0.125 + wobble, edgeDist));
        col = mix(col, vec3(0.92, 0.99, 1.0), clamp(foamOuter * 0.88 + foamLine * 0.42, 0.0, 1.0));

        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        col = mix(col, uFogColor, fogFactor);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, material: mat };
}

// =========================================================================
// CONTINUOUS SCULPTED LOW-POLY VALLEY & BANKS MESH
// =========================================================================
export function createTerrainMesh(spine) {
  const profileOffsets = [0.95, 1.03, 1.24, 1.62, 2.70, 4.45, 7.20];
  const pCount = profileOffsets.length;
  const rows = spine.length;
  const vertsPerSide = rows * pCount;
  const totalVerts = vertsPerSide * 2;

  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = [];

  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const side = sIdx === 0 ? -1 : 1;
    const baseOffset = sIdx * vertsPerSide;

    for (let r = 0; r < rows; r++) {
      const n = spine[r];
      const pal = n.pal;
      const stripe = ((Math.floor(n.segIdx / 2) % 2) + 2) % 2 === 0;
      const shore = stripe ? pal.shoreA : pal.shoreB;
      const grass = stripe ? pal.grassA : pal.grassB;
      const mtn = pal.mtnNear;
      const mtnFar = pal.mtnFar;

      for (let p = 0; p < pCount; p++) {
        const absX = profileOffsets[p];
        const lat = side * absX * n.halfW;
        const relY = getBankRelativeY(absX, n.segIdx, side, pal.cliffHeight);

        const vi = baseOffset + r * pCount + p;
        positions[vi * 3] = n.pos.x + n.right.x * lat;
        positions[vi * 3 + 1] = n.pos.y + relY;
        positions[vi * 3 + 2] = n.pos.z + n.right.z * lat;

        let c;
        if (p <= 2) {
          c = shore;
        } else if (p <= 4) {
          c = grass;
        } else if (p === 5) {
          c = [lerp(grass[0], mtn[0], 0.55), lerp(grass[1], mtn[1], 0.55), lerp(grass[2], mtn[2], 0.55)];
        } else {
          c = [lerp(mtn[0], mtnFar[0], 0.35), lerp(mtn[1], mtnFar[1], 0.35), lerp(mtn[2], mtnFar[2], 0.35)];
        }
        const facetShade = 0.94 + hashNoise(n.segIdx * 7 + p * 13, side) * 0.12;
        colors[vi * 3] = clamp((c[0] / 255) * facetShade, 0, 1);
        colors[vi * 3 + 1] = clamp((c[1] / 255) * facetShade, 0, 1);
        colors[vi * 3 + 2] = clamp((c[2] / 255) * facetShade, 0, 1);
      }

      if (r < rows - 1) {
        for (let p = 0; p < pCount - 1; p++) {
          const a = baseOffset + r * pCount + p;
          const b = a + 1;
          const d = baseOffset + (r + 1) * pCount + p;
          const e = d + 1;
          if (side === 1) {
            indices.push(a, b, d, b, e, d);
          } else {
            indices.push(a, d, b, b, d, e);
          }
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const flatGeo = geo.toNonIndexed();
  flatGeo.computeVertexNormals();
  geo.dispose();

  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true
  });

  const mesh = new THREE.Mesh(flatGeo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// =========================================================================
// ANIMATED BOOST RAPIDS STRIPS ON WATER
// =========================================================================
export function createBoostMeshes(track, spine, segOffset = LEAD_SEGS) {
  const positionsSingle = [];
  const uvsSingle = [];
  const positionsDouble = [];
  const uvsDouble = [];

  for (let i = 0; i < track.length; i++) {
    const seg = track[i];
    if (!seg || !seg.boosts || seg.boosts.length === 0) continue;
    const sIdx = i + segOffset;
    if (sIdx < 0 || sIdx + 1 >= spine.length) continue;
    const n0 = spine[sIdx];
    const n1 = spine[sIdx + 1];
    const uvIdx = seg.idx ?? i;
    for (const b of seg.boosts) {
      const halfBW = b.w * 0.56 * n0.halfW;
      const cx0 = b.x * n0.halfW;
      const cx1 = b.x * n1.halfW;
      const p0L = n0.pos.clone().addScaledVector(n0.right, cx0 - halfBW);
      const p0R = n0.pos.clone().addScaledVector(n0.right, cx0 + halfBW);
      const p1L = n1.pos.clone().addScaledVector(n1.right, cx1 - halfBW);
      const p1R = n1.pos.clone().addScaledVector(n1.right, cx1 + halfBW);
      p0L.y += 0.09;
      p0R.y += 0.09;
      p1L.y += 0.09;
      p1R.y += 0.09;

      const arr = b.double ? positionsDouble : positionsSingle;
      const uArr = b.double ? uvsDouble : uvsSingle;
      arr.push(
        p0L.x, p0L.y, p0L.z,
        p0R.x, p0R.y, p0R.z,
        p1L.x, p1L.y, p1L.z,
        p0R.x, p0R.y, p0R.z,
        p1R.x, p1R.y, p1R.z,
        p1L.x, p1L.y, p1L.z
      );
      uArr.push(
        0, uvIdx,
        1, uvIdx,
        0, uvIdx + 1,
        1, uvIdx,
        1, uvIdx + 1,
        0, uvIdx + 1
      );
    }
  }

  const makeMat = (isDouble) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(isDouble ? 0xffd84a : 0x56f7ff) },
      uColorB: { value: new THREE.Color(isDouble ? 0x62f8ff : 0xffffff) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float fadeEdge = 1.0 - smoothstep(0.68, 1.0, xDist);
        float speed = ${isDouble ? '5.4' : '3.8'};
        float chevron = fract(vUv.y * 1.15 - uTime * speed - xDist * 0.48);
        float arrow = smoothstep(0.55, 0.72, chevron) * (1.0 - smoothstep(0.84, 0.95, chevron));
        vec3 col = mix(uColorA, uColorB, arrow);
        float alpha = (0.28 + arrow * 0.62) * fadeEdge;
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const group = new THREE.Group();
  const mats = [];

  if (positionsSingle.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positionsSingle, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvsSingle, 2));
    const m = makeMat(false);
    mats.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  if (positionsDouble.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positionsDouble, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvsDouble, 2));
    const m = makeMat(true);
    mats.push(m);
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    group.add(mesh);
  }

  return { group, materials: mats };
}

// =========================================================================
// ANIMATED 3D WHIRLPOOL VORTEXES (MAP 3 & INFINITE MODE)
// =========================================================================
export function createWhirlpoolMeshes(track, spine, segOffset = LEAD_SEGS) {
  const group = new THREE.Group();
  const whirlMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float swirl = sin(ang * 4.0 + r * 14.0 - uTime * 7.5) * 0.5 + 0.5;
        float rings = sin(r * 18.0 - uTime * 5.0) * 0.5 + 0.5;
        float edge = 1.0 - smoothstep(0.75, 1.0, r);
        float centerHole = smoothstep(0.0, 0.34, r);
        vec3 deepCol = vec3(0.04, 0.16, 0.38);
        vec3 foamCol = vec3(0.78, 0.96, 1.0);
        vec3 col = mix(deepCol, foamCol, clamp(swirl * 0.65 + rings * 0.25, 0.0, 1.0) * centerHole);
        float alpha = clamp((0.88 - r * 0.35) * edge, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const geo = new THREE.CircleGeometry(2.55, 24);
  geo.rotateX(-Math.PI / 2);

  for (let i = 0; i < track.length; i++) {
    const seg = track[i];
    if (!seg || !seg.hazards || seg.hazards.length === 0) continue;
    const sIdx = i + segOffset;
    if (sIdx < 0 || sIdx >= spine.length) continue;
    const n = spine[sIdx];
    for (const hz of seg.hazards) {
      if (hz.type === 'whirlpool' && hz.center) {
        const m = new THREE.Mesh(geo, whirlMat);
        m.position.copy(n.pos).addScaledVector(n.right, hz.x * n.halfW);
        m.position.y += 0.13;
        group.add(m);
      }
    }
  }

  return { group, material: whirlMat };
}

// =========================================================================
// DYNAMIC SKY DOME + SUN + AURORA BOREALIS + TWILIGHT STARS
// =========================================================================
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(280, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(0x48aef5) },
      uBotColor: { value: new THREE.Color(0xffe8b0) },
      uSunColor: { value: new THREE.Color(0xfff6d2) },
      uSunDir: { value: new THREE.Vector3(0.32, 0.42, -0.85).normalize() },
      uAurora: { value: 0 },
      uNight: { value: 0 }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uBotColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uAurora;
      uniform float uNight;
      varying vec3 vDir;

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 1.45 + 0.08, 0.0, 1.0);
        vec3 sky = mix(uBotColor, uTopColor, pow(h, 0.65));

        // Sun disc & warm corona (dimmer during twilight/aurora)
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        float sunMask = 1.0 - uNight * 0.55;
        sky += uSunColor * pow(sunAmt, 14.0) * 0.35 * sunMask;
        sky += vec3(1.0, 0.99, 0.92) * smoothstep(0.994, 0.9985, sunAmt) * 0.92 * sunMask;

        // Animated Aurora Borealis ribbons in Glaciar Austral!
        if (uAurora > 0.01 && d.y > 0.04) {
          float wave1 = sin(d.x * 5.2 + uTime * 0.65 + sin(d.z * 3.0) * 1.5);
          float wave2 = sin(d.x * 9.0 - uTime * 0.45 + d.z * 2.4);
          float bandY = exp(-pow((d.y - 0.30 - wave1 * 0.08) * 6.5, 2.0));
          float curtain = smoothstep(-0.2, 0.9, wave2) * bandY;
          vec3 aurGreen = vec3(0.22, 0.98, 0.72);
          vec3 aurViolet = vec3(0.58, 0.36, 0.98);
          vec3 aurCol = mix(aurGreen, aurViolet, smoothstep(0.24, 0.46, d.y));
          sky += aurCol * curtain * uAurora * 0.78;
        }

        // Subtle stars in dusk/night biomes
        if (uNight > 0.15 && d.y > 0.12) {
          vec2 sg = floor(vec2(atan(d.z, d.x) * 42.0, d.y * 55.0));
          float starHash = fract(sin(dot(sg, vec2(127.1, 311.7))) * 43758.5453);
          float twinkle = 0.65 + 0.35 * sin(uTime * 3.2 + starHash * 25.0);
          float star = step(0.986, starHash) * smoothstep(0.14, 0.42, d.y) * twinkle;
          sky += vec3(0.92, 0.96, 1.0) * star * uNight * 0.9;
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, material: mat };
}

export function createClouds(spine) {
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0xffe8cc,
    emissiveIntensity: 0.16,
    flatShading: true
  });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);

  for (let i = 0; i < 42; i++) {
    const segIdx = Math.floor((i / 42) * (NUM_SEGS - 20)) + LEAD_SEGS;
    const n = spine[clamp(segIdx, 0, spine.length - 1)];
    const cloud = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const r = 3.2 + ((i * 7 + p * 3) % 5) * 0.9;
      m.scale.set(r * 1.45, r * 0.72, r * 1.05);
      m.position.set((p - (puffs - 1) * 0.5) * 4.4, (p % 2) * 1.1, ((p * 3) % 3 - 1) * 1.4);
      cloud.add(m);
    }
    const side = (i % 2 === 0 ? 1 : -1) * (16 + (i * 19) % 48);
    cloud.position.set(
      n.pos.x + n.right.x * side,
      n.pos.y + 34 + (i * 11) % 22,
      n.pos.z + n.right.z * side
    );
    cloud.userData = { baseX: cloud.position.x, drift: 0.3 + (i % 4) * 0.12, phase: i * 1.7 };
    group.add(cloud);
  }

  return group;
}

// =========================================================================
// 3D AMBIENT WEATHER SYSTEM (FIREFLIES IN MANGLAR, FALLING SNOW IN GLACIAR)
// =========================================================================
export class WeatherSystem3D {
  constructor(scene) {
    this.count = 130;
    this.mode = null;
    this.items = [];
    this.dummy = new THREE.Object3D();
    this.tmpColor = new THREE.Color();

    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;

    for (let i = 0; i < this.count; i++) {
      this.items.push({
        ox: (Math.random() - 0.5) * 34,
        oy: Math.random() * 14,
        oz: (Math.random() - 0.5) * 38,
        speed: 0.7 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        size: 0.65 + Math.random() * 0.75
      });
    }
    scene.add(this.mesh);
  }

  setMode(mode) {
    this.mode = mode;
    this.mesh.visible = Boolean(mode);
    if (!mode) return;
    for (let i = 0; i < this.count; i++) {
      if (mode === 'fireflies') {
        this.tmpColor.setHex(i % 3 === 0 ? 0xd9ff54 : 0xffe46b);
      } else {
        this.tmpColor.setHex(i % 4 === 0 ? 0xdbf4ff : 0xffffff);
      }
      this.mesh.setColorAt(i, this.tmpColor);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt, time, focusPos, intensity = 1) {
    if (!this.mode) return;
    const d = this.dummy;
    const isSnow = this.mode === 'snow';
    const activeCount = isSnow ? this.count : Math.min(this.count, Math.floor(65 + intensity * 65));

    for (let i = 0; i < this.count; i++) {
      if (i >= activeCount) {
        d.scale.set(0, 0, 0);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
        continue;
      }
      const it = this.items[i];
      if (isSnow) {
        it.oy -= dt * (3.6 * it.speed);
        if (it.oy < -1) it.oy = 15;
        const wx = focusPos.x + it.ox + Math.sin(time * 1.4 + it.phase) * 1.2;
        const wy = focusPos.y + it.oy;
        const wz = focusPos.z + it.oz + Math.cos(time * 1.1 + it.phase) * 0.9;
        d.position.set(wx, wy, wz);
        d.rotation.set(time * 2 + it.phase, time * 1.5, 0);
        const s = it.size * 0.85;
        d.scale.set(s, s, s);
      } else {
        // Floating pulsing fireflies hovering over the river & mangrove banks
        const pulse = 0.45 + 0.55 * Math.sin(time * (2.6 + it.speed) + it.phase);
        const wx = focusPos.x + it.ox * 0.85 + Math.sin(time * 0.9 + it.phase) * 2.0;
        const wy = focusPos.y + 0.8 + (it.oy % 6.2) + Math.cos(time * 1.4 + it.phase) * 0.65;
        const wz = focusPos.z + it.oz * 0.9 - 6;
        d.position.set(wx, wy, wz);
        d.rotation.set(0, time + it.phase, 0);
        const s = it.size * (0.4 + pulse * 0.95);
        d.scale.set(s, s, s);
      }
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// =========================================================================
// FAST INSTANCED 3D PARTICLE SYSTEM (WATER SPLASH, SPARKLES, CONFETTI)
// =========================================================================
export class ParticleSystem3D {
  constructor(scene) {
    this.maxCount = 260;
    this.particles = [];
    this.dummy = new THREE.Object3D();
    this.tmpColor = new THREE.Color();

    const geo = new THREE.OctahedronGeometry(0.18, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.maxCount);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < this.maxCount; i++) {
      this.dummy.scale.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.tmpColor.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    scene.add(this.mesh);
  }

  spawn(pos, vel, colorHex, size = 1.0, life = 0.55, gravity = 14, spin = 6, flat = false) {
    if (this.particles.length >= this.maxCount) {
      this.particles.shift();
    }
    this.particles.push({
      x: pos.x,
      y: pos.y,
      z: pos.z,
      vx: vel.x,
      vy: vel.y,
      vz: vel.z,
      color: colorHex,
      size,
      life,
      maxLife: life,
      gravity,
      rot: Math.random() * Math.PI * 2,
      spin,
      flat
    });
  }

  spawnSplash(origin, forward, right, count = 4, power = 1) {
    const colors = [0xe8fcff, 0x9ef4ff, 0xffffff];
    for (let i = 0; i < count; i++) {
      const side = (Math.random() - 0.5) * 2;
      const p = origin.clone()
        .addScaledVector(right, side * 0.65)
        .addScaledVector(forward, -0.55 + Math.random() * 0.4);
      p.y += 0.12;
      const v = new THREE.Vector3(
        right.x * side * (1.8 + Math.random() * 2.5) * power - forward.x * (1.2 + Math.random() * 2.2) * power,
        (2.4 + Math.random() * 3.4) * power,
        right.z * side * (1.8 + Math.random() * 2.5) * power - forward.z * (1.2 + Math.random() * 2.2) * power
      );
      this.spawn(p, v, colors[i % colors.length], (0.55 + Math.random() * 0.7) * power, 0.36 + Math.random() * 0.25, 13, 8, false);
    }
  }

  spawnSparkle(origin, colorHex = 0xffe047, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2.2 + Math.random() * 3.8;
      const v = new THREE.Vector3(Math.cos(a) * sp, 2.2 + Math.random() * 3.6, Math.sin(a) * sp);
      this.spawn(origin, v, i % 3 === 0 ? 0xffffff : colorHex, 0.75 + Math.random() * 0.65, 0.45 + Math.random() * 0.3, 8, 12, false);
    }
  }

  spawnConfetti(origin, count = 55) {
    const palette = [0xff4f6d, 0xffd23f, 0x38d968, 0x38c8ff, 0xb86bff, 0xff8c38];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2.5 + Math.random() * 7.5;
      const p = origin.clone();
      p.y += 1.2 + Math.random() * 2.0;
      const v = new THREE.Vector3(Math.cos(a) * sp, 5.5 + Math.random() * 6.5, Math.sin(a) * sp);
      this.spawn(p, v, palette[i % palette.length], 1.0 + Math.random() * 0.7, 1.3 + Math.random() * 0.9, 6.2, 14, true);
    }
  }

  clear() {
    this.particles.length = 0;
  }

  update(dt) {
    const d = this.dummy;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.spin * dt;
    }

    const active = this.particles.length;
    for (let i = 0; i < this.maxCount; i++) {
      if (i < active) {
        const p = this.particles[i];
        const t = clamp(p.life / p.maxLife, 0, 1);
        const s = p.size * (t < 0.25 ? t / 0.25 : 1) * (0.4 + 0.6 * t);
        d.position.set(p.x, p.y, p.z);
        d.rotation.set(p.rot, p.rot * 0.7, p.rot * 1.1);
        d.scale.set(s, p.flat ? s * 0.22 : s, s);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
        this.mesh.setColorAt(i, this.tmpColor.setHex(p.color));
      } else {
        d.scale.set(0, 0, 0);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
