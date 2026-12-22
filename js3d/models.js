import * as THREE from '../vendor/three.module.min.js';
import { NUM_SEGS } from './game-data.js';
import { LEAD_SEGS, getBankRelativeY, sampleSpine } from './world.js';

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.68,
    metalness: opts.metalness ?? 0.05,
    flatShading: opts.flatShading ?? false,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide
  });
}

// =========================================================================
// 3D LEAF SLED (EVOLVES VISUALLY ACROSS HOJA LV 1..8 + ALL 6 SKINS)
// =========================================================================
function createCurvedLeafGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.38);
  shape.bezierCurveTo(0.88, 0.92, 1.02, -0.25, 0.66, -1.05);
  shape.quadraticCurveTo(0, -1.36, -0.66, -1.05);
  shape.bezierCurveTo(-1.02, -0.25, -0.88, 0.92, 0, 1.38);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14
  });

  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const bowLift = Math.max(0, -z - 0.15) * Math.max(0, -z - 0.15) * 0.24;
    const sternLift = Math.max(0, z - 0.5) * 0.12;
    const edgeCup = (x * x) * 0.20;
    y += bowLift + sternLift + edgeCup;
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createLeafSledMesh(leafSkin, leafLevel) {
  const group = new THREE.Group();
  const isLv2 = leafLevel >= 2;
  const isLv4 = leafLevel >= 4;
  const isLv6 = leafLevel >= 6;
  const isLv8 = leafLevel >= 8;

  let mainHex = '#38c754';
  let veinHex = '#c8fab8';
  let stemHex = '#1b6e2c';
  let accentHex = '#ffe066';

  if (!leafSkin.classic) {
    mainHex = leafSkin.mid;
    veinHex = leafSkin.vein;
    stemHex = leafSkin.stem;
    accentHex = leafSkin.accent || '#ffe066';
  } else if (isLv8) {
    mainHex = '#1ad48e';
    veinHex = '#fff4b8';
    stemHex = '#d99816';
  } else if (isLv6) {
    mainHex = '#22c472';
    veinHex = '#e6ffc2';
    stemHex = '#0e6638';
  } else if (isLv4) {
    mainHex = '#3bd660';
    veinHex = '#e2ffc0';
  } else if (isLv2) {
    mainHex = '#32cf58';
    veinHex = '#d4ffc0';
  }

  const hullGeo = createCurvedLeafGeometry();
  const hullMat = mat(mainHex, {
    roughness: isLv6 ? 0.30 : 0.42,
    metalness: leafSkin.id === 'gold' || isLv8 ? 0.36 : 0.08,
    emissive: isLv8 ? 0x0b5234 : 0x000000,
    emissiveIntensity: isLv8 ? 0.22 : 0
  });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Central spine / midrib vein
  const ribMat = mat(veinHex, { roughness: 0.45 });
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 2.25), ribMat);
  rib.position.set(0, 0.16, -0.04);
  group.add(rib);

  // Side leaf veins
  for (let k = -1; k <= 1; k++) {
    for (const side of [-1, 1]) {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.055), ribMat);
      v.position.set(side * 0.32, 0.18, k * 0.48 - 0.08);
      v.rotation.y = side * 0.48;
      v.rotation.z = side * 0.12;
      group.add(v);
    }
  }

  // Leaf rear stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.46, 8), mat(stemHex, { roughness: 0.6 }));
  stem.rotation.x = Math.PI * 0.38;
  stem.position.set(0, 0.22, 1.32);
  group.add(stem);

  // Lv 2+: sporty prow tip crest
  if (isLv2) {
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.42, 4),
      mat(isLv4 ? accentHex : veinHex, { roughness: 0.3, metalness: isLv4 ? 0.4 : 0.1 })
    );
    crest.rotation.x = -Math.PI * 0.42;
    crest.position.set(0, 0.46, -1.28);
    group.add(crest);
  }

  // Lv 4+: golden curled trim rails along sides
  if (isLv4) {
    const railMat = mat(accentHex, { roughness: 0.28, metalness: 0.42, emissive: 0x523600, emissiveIntensity: 0.14 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.062, 8, 18, Math.PI * 0.68), railMat);
      rail.rotation.x = Math.PI / 2;
      rail.rotation.z = side === 1 ? -Math.PI * 0.34 : Math.PI * 0.66;
      rail.scale.set(0.88, 1.15, 1);
      rail.position.set(side * 0.12, 0.29, -0.05);
      group.add(rail);
    }
  }

  // Lv 6+: twin golden stabilizer side wings
  if (isLv6) {
    const finMat = mat(accentHex, { roughness: 0.24, metalness: 0.48, emissive: 0x6b4600, emissiveIntensity: 0.22 });
    const finGeo = new THREE.ConeGeometry(0.32, 0.96, 5);
    finGeo.scale(1, 1, 0.26);
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(side * 1.04, 0.25, 0.20);
      fin.rotation.z = -side * 1.16;
      fin.rotation.y = side * 0.32;
      fin.castShadow = true;
      group.add(fin);
    }
  }

  // Lv 8 (MAX): twin glowing aqua-gold rear hydro-thrusters & prow jewel!
  if (isLv8) {
    const glowMat = mat('#4ef8ff', { roughness: 0.15, emissive: 0x16d2ff, emissiveIntensity: 0.85 });
    for (const side of [-1, 1]) {
      const miniWing = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 4), glowMat);
      miniWing.position.set(side * 0.82, 0.34, 0.72);
      miniWing.rotation.z = -side * 1.1;
      miniWing.rotation.y = side * 0.45;
      group.add(miniWing);
    }
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
    jewel.position.set(0, 0.44, -1.04);
    group.add(jewel);
  }

  return group;
}

// =========================================================================
// 3D STYLIZED KOALA (ALL 6 SKINS, HATS & ANIMATED SCARF)
// =========================================================================
function buildKoalaHat(hatType) {
  const g = new THREE.Group();
  if (hatType === 'leaf') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 6), mat('#2d7a2d'));
    stem.position.set(0, 0.1, 0);
    g.add(stem);
    const lGeo = new THREE.SphereGeometry(0.14, 10, 8);
    lGeo.scale(1.4, 0.35, 0.8);
    const l1 = new THREE.Mesh(lGeo, mat('#48db58', { roughness: 0.45 }));
    l1.position.set(0.14, 0.21, 0);
    l1.rotation.z = 0.25;
    const l2 = new THREE.Mesh(lGeo, mat('#34bf48', { roughness: 0.45 }));
    l2.position.set(-0.12, 0.19, 0.03);
    l2.rotation.z = -0.35;
    g.add(l1, l2);
  } else if (hatType === 'explorer') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.07, 16), mat('#d9b478'));
    brim.position.y = 0.02;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat('#e3c28a'));
    dome.position.y = 0.03;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.09, 16), mat('#8a4722'));
    band.position.y = 0.09;
    g.add(brim, dome, band);
  } else if (hatType === 'flower') {
    const pGeo = new THREE.SphereGeometry(0.12, 10, 8);
    pGeo.scale(1, 0.45, 1.3);
    const pMat = mat('#ff8ec2', { roughness: 0.45 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(pGeo, pMat);
      petal.position.set(Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15);
      petal.rotation.y = -a;
      g.add(petal);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mat('#ffe052'));
    center.position.y = 0.11;
    g.add(center);
    g.position.set(0.24, -0.04, -0.08);
    g.rotation.z = -0.35;
  } else if (hatType === 'shades') {
    const frameMat = mat('#1d2030', { roughness: 0.25, metalness: 0.4 });
    const lensMat = mat('#6e3bff', { roughness: 0.15, metalness: 0.5, emissive: 0x301480, emissiveIntensity: 0.35 });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), lensMat);
      lens.position.set(side * 0.18, -0.36, -0.44);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.19, 0.06), frameMat);
      rim.position.set(side * 0.18, -0.36, -0.43);
      g.add(rim, lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.06), frameMat);
    bridge.position.set(0, -0.33, -0.44);
    g.add(bridge);
  } else if (hatType === 'beanie') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.47, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), mat('#3585ff', { roughness: 0.85 }));
    cap.position.y = -0.06;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 18), mat('#ffffff', { roughness: 0.9 }));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.03;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat('#ffffff', { roughness: 0.95 }));
    pom.position.y = 0.44;
    g.add(cap, cuff, pom);
  } else if (hatType === 'crown') {
    const gold = mat('#ffd23f', { roughness: 0.25, metalness: 0.55, emissive: 0x664400, emissiveIntensity: 0.18 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.14, 12), gold);
    base.position.y = 0.07;
    g.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.20, 4), gold);
      spike.position.set(Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22);
      g.add(spike);
    }
    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mat('#ff3650', { emissive: 0x800818, emissiveIntensity: 0.4 }));
    ruby.position.set(0, 0.10, -0.25);
    g.add(ruby);
  }
  return g;
}

export function createPlayerRig(koalaSkin, leafSkin, leafLevel) {
  const root = new THREE.Group();

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x093442,
    transparent: true,
    opacity: 0.36,
    depthWrite: false
  });
  const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(1.12, 20), shadowMat);
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.y = 0.05;
  root.add(shadowBlob);

  const actorGroup = new THREE.Group();
  root.add(actorGroup);

  const sledGroup = createLeafSledMesh(leafSkin, leafLevel);
  actorGroup.add(sledGroup);

  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xf0fdff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const wakeGeo = new THREE.PlaneGeometry(0.45, 2.6);
  wakeGeo.rotateX(-Math.PI / 2);
  const wakeLeft = new THREE.Mesh(wakeGeo, wakeMat);
  wakeLeft.position.set(-0.78, 0.08, 1.95);
  wakeLeft.rotation.y = 0.22;
  const wakeRight = new THREE.Mesh(wakeGeo, wakeMat);
  wakeRight.position.set(0.78, 0.08, 1.95);
  wakeRight.rotation.y = -0.22;
  root.add(wakeLeft, wakeRight);

  const koalaGroup = new THREE.Group();
  koalaGroup.position.set(0, 0.24, 0.04);
  actorGroup.add(koalaGroup);

  const furMat = mat(koalaSkin.fur, { roughness: 0.78 });
  const headMat = mat(koalaSkin.head, { roughness: 0.76 });
  const earMat = mat(koalaSkin.ear, { roughness: 0.8 });
  const earInMat = mat(koalaSkin.earInner, { roughness: 0.85 });
  const bellyMat = mat(koalaSkin.belly, { roughness: 0.82 });
  const feetMat = mat(koalaSkin.feet, { roughness: 0.78 });
  const scarfMat = mat(koalaSkin.scarf, { roughness: 0.55 });
  const scarfDarkMat = mat(koalaSkin.scarfDark, { roughness: 0.6 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), furMat);
  torso.scale.set(1.04, 1.12, 0.94);
  torso.position.set(0, 0.44, 0.04);
  torso.castShadow = true;
  koalaGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), bellyMat);
  belly.scale.set(0.95, 1.05, 0.65);
  belly.position.set(0, 0.42, -0.22);
  koalaGroup.add(belly);

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat(koalaSkin.tuft, { roughness: 0.85 }));
  tail.position.set(0, 0.28, 0.46);
  koalaGroup.add(tail);

  const footGeo = new THREE.SphereGeometry(0.17, 10, 8);
  footGeo.scale(0.92, 0.65, 1.3);
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(footGeo, feetMat);
    foot.position.set(side * 0.28, 0.12, -0.20);
    foot.rotation.y = side * 0.22;
    koalaGroup.add(foot);
  }

  const armGeo = new THREE.CapsuleGeometry(0.11, 0.24, 6, 10);
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, mat(koalaSkin.arm, { roughness: 0.78 }));
    arm.position.set(side * 0.40, 0.44, -0.18);
    arm.rotation.x = 0.78;
    arm.rotation.z = side * 0.35;
    arm.castShadow = true;
    koalaGroup.add(arm);
    arms.push(arm);
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.095, 10, 20), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.80, 0.0);
  koalaGroup.add(collar);

  const scarfSegments = [];
  let prevAnchor = koalaGroup;
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    if (i === 0) pivot.position.set(0.16, 0.78, 0.28);
    else pivot.position.set(0, 0, 0.26);
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.22 - i * 0.025, 0.065, 0.28),
      i === 1 ? scarfDarkMat : scarfMat
    );
    seg.position.set(0, 0, 0.13);
    seg.castShadow = true;
    pivot.add(seg);
    prevAnchor.add(pivot);
    scarfSegments.push(pivot);
    prevAnchor = pivot;
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.18, -0.02);
  koalaGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 18, 14), headMat);
  head.scale.set(1.08, 0.98, 1.0);
  head.castShadow = true;
  headGroup.add(head);

  const earOuterGeo = new THREE.SphereGeometry(0.27, 14, 12);
  earOuterGeo.scale(1.0, 1.04, 0.45);
  const earInnerGeo = new THREE.SphereGeometry(0.18, 12, 10);
  earInnerGeo.scale(1.0, 1.02, 0.35);
  const ears = [];
  for (const side of [-1, 1]) {
    const earHolder = new THREE.Group();
    earHolder.position.set(side * 0.50, 0.16, 0.02);
    const outer = new THREE.Mesh(earOuterGeo, earMat);
    outer.castShadow = true;
    const inner = new THREE.Mesh(earInnerGeo, earInMat);
    inner.position.set(side * 0.02, -0.02, -0.07);
    earHolder.add(outer, inner);
    headGroup.add(earHolder);
    ears.push(earHolder);
  }

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 12, 10),
    mat('#262b30', { roughness: 0.32, metalness: 0.08 })
  );
  nose.scale.set(0.84, 1.18, 0.72);
  nose.position.set(0, -0.04, -0.47);
  headGroup.add(nose);

  const eyeMat = mat('#1a1f24', { roughness: 0.15 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), eyeMat);
    eye.position.set(side * 0.21, 0.05, -0.43);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), shineMat);
    shine.position.set(side * 0.23, 0.08, -0.49);
    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 6),
      mat('#ff9aa8', { roughness: 0.85, transparent: true, opacity: 0.55 })
    );
    cheek.scale.set(1.2, 0.75, 0.4);
    cheek.position.set(side * 0.30, -0.09, -0.39);
    headGroup.add(eye, shine, cheek);
  }

  const hat = buildKoalaHat(koalaSkin.hat);
  hat.position.y += 0.45;
  headGroup.add(hat);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.48, 22, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x62f4ff,
      emissive: 0x1096b8,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    })
  );
  shieldBubble.position.set(0, 0.92, 0);
  shieldBubble.visible = false;
  actorGroup.add(shieldBubble);

  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.07, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xff6294,
      transparent: true,
      opacity: 0.72
    })
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.set(0, 0.42, 0);
  magnetRing.visible = false;
  actorGroup.add(magnetRing);

  return {
    root,
    actorGroup,
    sledGroup,
    koalaGroup,
    headGroup,
    arms,
    ears,
    scarfSegments,
    shieldBubble,
    magnetRing,
    wakeLeft,
    wakeRight,
    shadowBlob
  };
}

// =========================================================================
// HUB WOODEN DOCK + TREASURE CHEST (INGRESOS LV) + SLINGSHOT (LIANA LV)
// =========================================================================
function createTreasureProp(ingresosLevel) {
  const g = new THREE.Group();
  const goldMat = mat('#ffd23f', { roughness: 0.22, metalness: 0.65, emissive: 0x664000, emissiveIntensity: 0.22 });
  const gemMat = mat('#32f4ff', { roughness: 0.15, emissive: 0x0c96b8, emissiveIntensity: 0.6, flatShading: true });

  if (ingresosLevel <= 2) {
    // Cozy burlap coin pouch on the dock
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), mat('#c88b42', { roughness: 0.85 }));
    bag.scale.set(1, 1.15, 1);
    bag.position.y = 0.34;
    bag.castShadow = true;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12), mat('#e04836'));
    tie.rotation.x = Math.PI / 2;
    tie.position.y = 0.62;
    const coin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10), goldMat);
    coin1.position.set(0.34, 0.04, 0.12);
    g.add(bag, tie, coin1);
  } else {
    // Wooden treasure chest (upgrades to gleaming royal gold-trimmed chest at Lv 6+!)
    const isRoyal = ingresosLevel >= 6;
    const wood = mat(isRoyal ? '#7d3418' : '#8a5226', { roughness: 0.72 });
    const trim = mat(isRoyal ? '#ffd23f' : '#d1a345', { roughness: 0.28, metalness: 0.55 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.78), wood);
    base.position.y = 0.31;
    base.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.84), trim);
    band.position.y = 0.32;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 1.14, 10, 1, false, 0, Math.PI), wood);
    lid.rotation.z = Math.PI / 2;
    lid.rotation.x = -0.72;
    lid.position.set(0, 0.72, 0.28);
    g.add(base, band, lid);

    // Overflowing mound of gold coins
    const coinCount = isRoyal ? 9 : 5;
    for (let i = 0; i < coinCount; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), goldMat);
      c.position.set(-0.34 + (i % 4) * 0.22, 0.66 + Math.floor(i / 4) * 0.08, -0.14 + (i % 3) * 0.12);
      c.rotation.z = (i % 2 === 0 ? 0.2 : -0.2);
      g.add(c);
    }

    // Extra gleaming cyan gems at Lv 5+
    if (ingresosLevel >= 5) {
      for (const gx of (isRoyal ? [-0.24, 0.04, 0.28] : [0.05])) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMat);
        gem.position.set(gx, 0.82, -0.05);
        g.add(gem);
      }
    }
  }

  return g;
}

export function createDockAndSlingshot(spine, map, lianaLevel = 1, ingresosLevel = 1) {
  const group = new THREE.Group();
  const isBamboo = map.dockTheme === 'bamboo';
  const isFrost = map.dockTheme === 'frost';

  const woodDark = mat(isBamboo ? '#4f7a32' : (isFrost ? '#5c6e82' : '#6e4220'), { roughness: 0.85, flatShading: true });
  const woodPlank = mat(isBamboo ? '#a4b856' : (isFrost ? '#b6cce0' : '#a66838'), { roughness: 0.82, flatShading: true });
  const vineLeafMat = mat(isFrost ? '#72e6ff' : '#32b548', { roughness: 0.55, flatShading: true });

  // Dock on left side near seg = 0
  const dock = new THREE.Group();
  const n0 = sampleSpine(spine, 0);
  dock.position.copy(n0.pos);
  dock.position.addScaledVector(n0.right, -n0.halfW * 0.72);

  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.66), woodPlank);
    plank.position.set(-0.4, 0.48, -1.6 + i * 0.74);
    plank.castShadow = true;
    plank.receiveShadow = true;
    dock.add(plank);
  }
  if (isFrost) {
    // Frost snow dusting on dock corner
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 2.2), mat('#f2f8ff', { roughness: 0.9 }));
    snowCap.position.set(-1.1, 0.58, 0.5);
    dock.add(snowCap);
  }
  for (const px of [-1.7, 0.8]) {
    for (const pz of [-1.4, 1.8]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.2, 8), woodDark);
      pile.position.set(px, 0.05, pz);
      pile.castShadow = true;
      dock.add(pile);
    }
  }

  // Visual INGRESOS upgrade prop sitting right on the dock!
  const treasure = createTreasureProp(ingresosLevel);
  treasure.position.set(-0.35, 0.56, 0.15);
  treasure.rotation.y = 0.65;
  dock.add(treasure);
  group.add(dock);

  // Two carved slingshot launch posts (evolve visually with LIANA level!)
  const nPost = sampleSpine(spine, 1.3);
  const postAnchors = [];
  const isLianaLv4 = lianaLevel >= 4;
  const isLianaLv6 = lianaLevel >= 6;
  const goldMat = mat('#ffd23f', { roughness: 0.25, metalness: 0.55, emissive: 0x6b4500, emissiveIntensity: 0.2 });

  for (const side of [-1, 1]) {
    const anchorPos = nPost.pos.clone().addScaledVector(nPost.right, side * (nPost.halfW * 0.94));
    const post = new THREE.Group();
    post.position.copy(anchorPos);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 3.6, 8), woodDark);
    pole.position.y = 1.4;
    pole.rotation.z = -side * 0.08;
    pole.castShadow = true;
    post.add(pole);

    if (isLianaLv6) {
      // Glowing crystal & gold crown cap on launch posts!
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        mat('#5cf7ff', { roughness: 0.12, emissive: 0x16b8e0, emissiveIntensity: 0.75, flatShading: true })
      );
      crystal.position.set(side * 0.15, 3.35, 0);
      post.add(crystal);
    } else {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), isLianaLv4 ? goldMat : woodPlank);
      cap.position.set(side * 0.14, 3.15, 0);
      post.add(cap);
    }

    if (isLianaLv4) {
      for (const ry of [1.2, 2.3]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.055, 6, 14), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(side * (ry * 0.04), ry, 0);
        post.add(ring);
      }
    }

    for (let k = 0; k < 3; k++) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), vineLeafMat);
      leaf.scale.set(1.2, 0.65, 1);
      leaf.position.set(-side * 0.18, 1.6 + k * 0.55, (k % 2 ? 0.2 : -0.2));
      post.add(leaf);
    }

    group.add(post);
    postAnchors.push(anchorPos.clone().add(new THREE.Vector3(0, 1.65, 0)));
  }

  // Elastic liana rope segments (thicker & braided-gold glow at higher LIANA levels!)
  const baseLianaHex = isLianaLv6 ? 0x26e090 : (isLianaLv4 ? 0x56c938 : 0x3ea83e);
  const lianaMat = mat(baseLianaHex, { roughness: 0.52, emissive: isLianaLv6 ? 0x105936 : 0x000000, emissiveIntensity: isLianaLv6 ? 0.35 : 0 });
  const ropeRadius = 0.095 + Math.min(0.055, (lianaLevel - 1) * 0.008);
  const ropeGeo = new THREE.CylinderGeometry(ropeRadius, ropeRadius, 1, 8);
  ropeGeo.rotateX(Math.PI / 2);
  const leftRope = new THREE.Mesh(ropeGeo, lianaMat);
  const rightRope = new THREE.Mesh(ropeGeo, lianaMat);
  group.add(leftRope, rightRope);

  // Secondary golden energy strand at Lv 6+
  let leftGold = null;
  let rightGold = null;
  if (isLianaLv6) {
    const gGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 6);
    gGeo.rotateX(Math.PI / 2);
    leftGold = new THREE.Mesh(gGeo, goldMat);
    rightGold = new THREE.Mesh(gGeo, goldMat);
    group.add(leftGold, rightGold);
  }

  function updateLiana(sledWorldPos, pullPower, visible) {
    leftRope.visible = visible;
    rightRope.visible = visible;
    if (leftGold) leftGold.visible = visible;
    if (rightGold) rightGold.visible = visible;
    if (!visible) return;

    const target = sledWorldPos.clone().add(new THREE.Vector3(0, 0.45, 0.85));
    const isPerfect = pullPower >= 0.92;
    if (isPerfect) {
      lianaMat.color.setHex(0xffc93c);
      lianaMat.emissive.setHex(0xff6b1a);
      lianaMat.emissiveIntensity = 0.7;
    } else if (pullPower > 0.5) {
      lianaMat.color.setHex(isLianaLv6 ? 0x6effa8 : 0x88c934);
      lianaMat.emissive.setHex(0x3a6e00);
      lianaMat.emissiveIntensity = (pullPower - 0.5) * 0.48;
    } else {
      lianaMat.color.setHex(baseLianaHex);
      lianaMat.emissive.setHex(isLianaLv6 ? 0x105936 : 0x000000);
      lianaMat.emissiveIntensity = isLianaLv6 ? 0.35 : 0;
    }

    const pairs = [
      [leftRope, leftGold, postAnchors[0]],
      [rightRope, rightGold, postAnchors[1]]
    ];
    for (const [rope, goldStrand, anchor] of pairs) {
      const dist = anchor.distanceTo(target);
      rope.position.lerpVectors(anchor, target, 0.5);
      rope.lookAt(target);
      const thin = Math.max(0.62, 1.0 - pullPower * 0.35);
      rope.scale.set(thin, thin, dist);
      if (goldStrand) {
        goldStrand.position.copy(rope.position);
        goldStrand.position.y += 0.11;
        goldStrand.lookAt(target);
        goldStrand.scale.set(thin, thin, dist);
      }
    }
  }

  return { group, updateLiana };
}

// =========================================================================
// WOODEN / THEMED ARCHES (START, 500m, 1000m, GOAL 1500m)
// =========================================================================
function createBannerTexture(label, isGoal, isStart, mapId) {
  const cv = document.createElement('canvas');
  cv.width = 640;
  cv.height = 128;
  const ctx = cv.getContext('2d');

  if (isGoal) {
    const sq = 24;
    for (let y = 0; y < 128; y += sq) {
      for (let x = 0; x < 640; x += sq) {
        ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#232830';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.fillStyle = '#ff6d24';
    ctx.fillRect(34, 22, 572, 84);
    ctx.strokeStyle = '#ffe566';
    ctx.lineWidth = 8;
    ctx.strokeRect(34, 22, 572, 84);
    ctx.fillStyle = '#fffdf0';
    ctx.font = '900 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label || 'META 1500m', 320, 66);
  } else {
    const bg = isStart
      ? (mapId === 'manglar' ? '#1e9e68' : (mapId === 'glaciar' ? '#2c78d4' : (mapId === 'infinito' ? '#7b3de6' : '#2ca8f0')))
      : (mapId === 'glaciar' ? '#466a94' : (mapId === 'infinito' ? '#6d35cc' : '#a86634'));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 128);
    ctx.strokeStyle = isStart ? '#fff5cc' : '#3a2210';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 624, 112);
    ctx.fillStyle = '#fffaf0';
    ctx.font = isStart ? '900 38px sans-serif' : '900 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label || 'SALIDA', 320, 66);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildArches(track, spine, map, segOffset = LEAD_SEGS) {
  const group = new THREE.Group();
  const postHex = map.id === 'glaciar' ? '#5e768f' : (map.id === 'manglar' ? '#587836' : '#784822');
  const postMat = mat(postHex, { roughness: 0.85, flatShading: true });
  const flagColors = map.id === 'glaciar'
    ? [0x62f4ff, 0xffffff, 0x9b7eff, 0x42d6ff, 0xd8f8ff]
    : [0xff5252, 0xffd23f, 0x38d968, 0x38c8ff, 0xff7eb6];

  for (let i = 0; i < track.length; i++) {
    const seg = track[i];
    const arch = seg && seg.arch;
    if (!arch) continue;
    const isGoal = arch.type === 'goal';
    const isStart = arch.type === 'start';
    const spineIdx = Math.min(spine.length - 1, Math.max(0, i + (isStart ? 3 : 0) + segOffset));
    const n = spine[spineIdx];
    const spanHalf = isGoal ? n.halfW * 0.72 : n.halfW * 1.14;
    const height = isGoal ? 10.2 : 9.0;

    const holder = new THREE.Group();
    holder.position.copy(n.pos);
    holder.rotation.y = -n.yaw;

    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.46, height + 1.6, 8),
        postMat
      );
      col.position.set(side * spanHalf, height * 0.5 - 0.5, 0);
      col.castShadow = true;
      holder.add(col);
    }

    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(spanHalf * 2 + 1.5, 0.52, 0.52),
      postMat
    );
    beam.position.set(0, height - 0.1, 0);
    beam.castShadow = true;
    holder.add(beam);

    const tex = createBannerTexture(arch.label, isGoal, isStart, map.id);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(11.4, spanHalf * 1.56), 1.65, 0.22),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
    board.position.set(0, height - 1.05, 0);
    holder.add(board);

    const flagGeo = new THREE.ConeGeometry(0.34, 0.78, 3);
    flagGeo.rotateX(Math.PI);
    const count = 9;
    for (let f = 0; f < count; f++) {
      const fx = -spanHalf * 0.85 + (f / (count - 1)) * (spanHalf * 1.7);
      const flag = new THREE.Mesh(flagGeo, mat(flagColors[f % flagColors.length], { roughness: 0.5 }));
      flag.position.set(fx, height - 0.58, 0.28);
      holder.add(flag);
    }

    group.add(holder);
  }

  return group;
}

// =========================================================================
// RIVER ITEMS (ALL 5 OBSTACLE TYPES + RAMPS, COINS, GEMS, POWER-UPS)
// =========================================================================
export function buildRiverItems(track, spine, segOffset = LEAD_SEGS) {
  const group = new THREE.Group();
  const entries = [];

  const rockGeo = new THREE.DodecahedronGeometry(1.05, 0);
  const rockMat = mat('#7c8285', { roughness: 0.88, flatShading: true });
  const mossMat = mat('#52a846', { roughness: 0.82, flatShading: true });
  const foamRingGeo = new THREE.RingGeometry(1.0, 1.42, 16);
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamRingMat = new THREE.MeshBasicMaterial({
    color: 0xeafcff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });

  const logGeo = new THREE.CylinderGeometry(0.46, 0.50, 3.0, 9);
  logGeo.rotateZ(Math.PI / 2);
  const barkMat = mat('#7a4824', { roughness: 0.9, flatShading: true });
  const frostBarkMat = mat('#5b4d4a', { roughness: 0.9, flatShading: true });
  const cutWoodMat = mat('#e3c190', { roughness: 0.8 });
  const snowCapMat = mat('#f5faff', { roughness: 0.75, flatShading: true });
  const leafMat = mat('#42cc52', { roughness: 0.6, flatShading: true });

  // Crocodile materials (Map 2)
  const crocBodyMat = mat('#368a3e', { roughness: 0.62, flatShading: true });
  const crocRidgeMat = mat('#225c28', { roughness: 0.7, flatShading: true });
  const crocEyeMat = mat('#ffe347', { roughness: 0.2, emissive: 0x886800, emissiveIntensity: 0.35 });
  const pupilMat = mat('#111418', { roughness: 0.1 });
  const toothMat = mat('#fffdf2', { roughness: 0.4 });

  // Iceberg materials (Map 3)
  const iceMainMat = mat('#9ce8ff', { roughness: 0.22, metalness: 0.12, emissive: 0x186694, emissiveIntensity: 0.28, flatShading: true });
  const iceDeepMat = mat('#5cc8f5', { roughness: 0.28, emissive: 0x0d4f7a, emissiveIntensity: 0.25, flatShading: true });

  // Ramp wedge geometry
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(3.4, 0);
  rampShape.lineTo(3.4, 1.35);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 2.3, bevelEnabled: false });
  rampGeo.translate(-1.7, 0, -1.15);
  rampGeo.rotateY(Math.PI / 2);
  const rampWoodMat = mat('#f59a23', { roughness: 0.55, flatShading: true });
  const rampStripeMat = mat('#ffe854', { roughness: 0.4, emissive: 0x664200, emissiveIntensity: 0.25 });

  // Coin, Gem & Power-ups
  const coinGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.14, 14);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = mat('#ffd23f', { roughness: 0.22, metalness: 0.62, emissive: 0x704800, emissiveIntensity: 0.22 });
  const coinRimMat = mat('#fff4a8', { roughness: 0.2, metalness: 0.5 });

  const gemGeo = new THREE.OctahedronGeometry(0.62, 0);
  gemGeo.scale(0.85, 1.25, 0.85);
  const gemMat = mat('#2ef0ff', { roughness: 0.12, metalness: 0.2, emissive: 0x0b96b8, emissiveIntensity: 0.55, flatShading: true });

  const magRedMat = mat('#ff385c', { roughness: 0.3, metalness: 0.25, emissive: 0x700c20, emissiveIntensity: 0.35 });
  const magSilverMat = mat('#eef5fa', { roughness: 0.2, metalness: 0.7 });
  const magRingMat = new THREE.MeshBasicMaterial({ color: 0xff7eb6, transparent: true, opacity: 0.75 });

  const shieldOrbMat = mat('#42f0ff', { roughness: 0.1, transparent: true, opacity: 0.42, emissive: 0x16a8cc, emissiveIntensity: 0.45 });
  const shieldCoreMat = mat('#ffffff', { roughness: 0.2, emissive: 0x72f8ff, emissiveIntensity: 0.6 });

  for (let i = 0; i < track.length; i++) {
    const seg = track[i];
    if (!seg || !seg.items || seg.items.length === 0) continue;
    const sIdx = i + segOffset;
    if (sIdx < 0 || sIdx >= spine.length) continue;
    const n = spine[sIdx];
    const realSegIdx = seg.idx ?? i;

    for (const it of seg.items) {
      let mesh;
      if (it.type === 'rock') {
        mesh = new THREE.Group();
        const b1 = new THREE.Mesh(rockGeo, rockMat);
        b1.scale.set(1.25, 1.05, 1.05);
        b1.position.y = 0.55;
        b1.castShadow = true;
        const b2 = new THREE.Mesh(rockGeo, rockMat);
        b2.scale.set(0.75, 0.72, 0.8);
        b2.position.set(0.75, 0.32, 0.25);
        const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), mossMat);
        moss.scale.set(1.15, 0.42, 0.95);
        moss.position.set(-0.08, 1.32, -0.05);
        const foam = new THREE.Mesh(foamRingGeo, foamRingMat);
        foam.position.y = 0.08;
        mesh.add(b1, b2, moss, foam);
      } else if (it.type === 'log' || it.type === 'snowlog') {
        const snowy = it.type === 'snowlog';
        mesh = new THREE.Group();
        const trunk = new THREE.Mesh(logGeo, snowy ? frostBarkMat : barkMat);
        trunk.position.y = 0.36;
        trunk.castShadow = true;
        for (const side of [-1, 1]) {
          const cap = new THREE.Mesh(new THREE.CircleGeometry(0.43, 9), cutWoodMat);
          cap.position.set(side * 1.51, 0.36, 0);
          cap.rotation.y = side * (Math.PI / 2);
          mesh.add(cap);
        }
        if (snowy) {
          const snowBlanket = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.26, 0.74), snowCapMat);
          snowBlanket.position.set(0, 0.78, 0);
          mesh.add(snowBlanket);
        } else {
          const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.55, 6), barkMat);
          twig.position.set(0.45, 0.78, 0);
          twig.rotation.z = -0.5;
          const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), leafMat);
          lf.position.set(0.62, 1.02, 0);
          mesh.add(twig, lf);
        }
        const foam = new THREE.Mesh(foamRingGeo, foamRingMat);
        foam.scale.set(1.35, 1, 0.72);
        foam.position.y = 0.07;
        mesh.add(trunk, foam);
      } else if (it.type === 'croc') {
        // Stylized swaying Jungle Crocodile oriented horizontally across the lane
        mesh = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.58, 0.96), crocBodyMat);
        body.position.set(0, 0.34, 0);
        body.castShadow = true;
        const snout = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.72), crocBodyMat);
        snout.position.set(1.42, 0.28, 0);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 5), crocBodyMat);
        tail.rotation.z = Math.PI / 2;
        tail.position.set(-1.68, 0.26, 0);
        mesh.add(body, snout, tail);

        // Dorsal ridges along back
        for (let r = -2; r <= 1; r++) {
          const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), crocRidgeMat);
          ridge.position.set(r * 0.48, 0.72, 0);
          mesh.add(ridge);
        }
        // Bright yellow eyes peering above water
        for (const ez of [-0.26, 0.26]) {
          const eyeBump = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), crocBodyMat);
          eyeBump.position.set(0.86, 0.66, ez);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), crocEyeMat);
          eye.position.set(0.95, 0.68, ez);
          const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), pupilMat);
          pupil.position.set(1.03, 0.68, ez);
          mesh.add(eyeBump, eye, pupil);
        }
        // Little white teeth peeking along snout
        for (let tx = 1.1; tx <= 1.85; tx += 0.32) {
          for (const tz of [-0.34, 0.34]) {
            const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), toothMat);
            tooth.rotation.x = Math.PI;
            tooth.position.set(tx, 0.16, tz);
            mesh.add(tooth);
          }
        }
        const foam = new THREE.Mesh(foamRingGeo, foamRingMat);
        foam.scale.set(1.55, 1, 0.85);
        foam.position.y = 0.07;
        mesh.add(foam);
      } else if (it.type === 'iceberg') {
        // Faceted crystalline glacial iceberg
        mesh = new THREE.Group();
        const peak1 = new THREE.Mesh(new THREE.ConeGeometry(1.38, 2.35, 6), iceMainMat);
        peak1.position.set(0, 1.05, 0);
        peak1.castShadow = true;
        const peak2 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.55, 5), iceDeepMat);
        peak2.position.set(0.75, 0.68, 0.25);
        peak2.rotation.z = -0.22;
        const peak3 = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.25, 5), snowCapMat);
        peak3.position.set(-0.62, 0.56, -0.18);
        peak3.rotation.z = 0.18;
        const foam = new THREE.Mesh(foamRingGeo, foamRingMat);
        foam.scale.set(1.25, 1, 1.25);
        foam.position.y = 0.08;
        mesh.add(peak1, peak2, peak3, foam);
      } else if (it.type === 'ramp') {
        mesh = new THREE.Group();
        const body = new THREE.Mesh(rampGeo, rampWoodMat);
        body.position.y = -0.04;
        body.castShadow = true;
        body.receiveShadow = true;
        mesh.add(body);
        for (let k = 0; k < 2; k++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.38), rampStripeMat);
          bar.position.set(0, 0.48 + k * 0.42, 0.55 - k * 1.05);
          bar.rotation.x = 0.38;
          mesh.add(bar);
        }
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.35, 3.35), mat('#d94626', { roughness: 0.6 }));
          rail.position.set(side * 1.24, 0.25, 0);
          mesh.add(rail);
        }
      } else if (it.type === 'coin') {
        mesh = new THREE.Group();
        const disc = new THREE.Mesh(coinGeo, coinMat);
        const center = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), coinRimMat);
        center.scale.set(1, 1, 0.5);
        mesh.add(disc, center);
      } else if (it.type === 'gem') {
        mesh = new THREE.Mesh(gemGeo, gemMat);
      } else if (it.type === 'magnet') {
        mesh = new THREE.Group();
        const u = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.16, 10, 18, Math.PI), magRedMat);
        u.rotation.z = Math.PI;
        u.position.y = 0.18;
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 10), magSilverMat);
        legL.position.set(-0.46, 0.34, 0);
        const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 10), magSilverMat);
        legR.position.set(0.46, 0.34, 0);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.055, 8, 24), magRingMat);
        halo.rotation.x = Math.PI / 2;
        mesh.add(u, legL, legR, halo);
      } else if (it.type === 'shield') {
        mesh = new THREE.Group();
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12), shieldOrbMat);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), shieldCoreMat);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0x9ef9ff, transparent: true, opacity: 0.78 }));
        ring.rotation.x = Math.PI / 3;
        mesh.add(orb, core, ring);
      } else {
        continue;
      }

      mesh.rotation.y = -n.yaw;
      mesh.visible = false;
      group.add(mesh);
      entries.push({ segIdx: realSegIdx, item: it, mesh, node: n, phase: (realSegIdx * 0.73 + it.x * 2.1) });
    }
  }

  return { group, entries };
}

// =========================================================================
// BATCHED INSTANCED SCENERY FOR ALL MAPS + INFINITE CHUNKS
// =========================================================================
export function buildSceneryInstances(track, spine, map, opts = {}) {
  const segOffset = opts.segOffset ?? LEAD_SEGS;
  const includeUpstream = opts.includeUpstream ?? true;
  const startIdx = opts.startIdx ?? 2;
  const endIdx = opts.endIdx ?? Math.max(0, track.length - 10);
  const group = new THREE.Group();

  const buckets = {
    eucTrunk: [], eucLeaf: [],
    blosTrunk: [], blosPink: [], blosAmber: [],
    redrock: [],
    fencePost: [], fenceRail: [],
    lanternPost: [], lanternGlow: [],
    reeds: [],
    cabinWall: [], cabinRoof: [], cabinWin: [],
    // Map 2 (Selva Manglar)
    mangroveRoot: [], mangroveLeaf: [],
    palmTrunk: [], palmFrond: [],
    fernLeaf: [],
    hutWall: [], hutRoof: [], hutWin: [],
    // Map 3 (Glaciar Austral)
    pineTrunk: [], pineLeaf: [], snowPineLeaf: [], snowCone: [],
    iceCrystal: [],
    iglooDome: [], iglooDoor: []
  };

  const dummy = new THREE.Object3D();
  const pushM = (arr, pos, rotY, sx, sy, sz, rotX = 0, rotZ = 0) => {
    dummy.position.copy(pos);
    dummy.rotation.set(rotX, rotY, rotZ);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    arr.push(dummy.matrix.clone());
  };

  function emitProp(type, basePos, n, side, scVal, randRot) {
    if (type === 'eucalyptus') {
      const h = 4.6 * scVal;
      pushM(buckets.eucTrunk, basePos.clone().add(new THREE.Vector3(0, h * 0.5, 0)), randRot, 0.34 * scVal, h, 0.34 * scVal, 0, side * -0.06);
      pushM(buckets.eucLeaf, basePos.clone().add(new THREE.Vector3(0, h + 0.55 * scVal, 0)), randRot, 1.95 * scVal, 1.55 * scVal, 1.95 * scVal);
      pushM(buckets.eucLeaf, basePos.clone().add(new THREE.Vector3(0.95 * scVal * side, h - 0.25 * scVal, 0.4 * scVal)), randRot + 1.1, 1.35 * scVal, 1.15 * scVal, 1.35 * scVal);
      pushM(buckets.eucLeaf, basePos.clone().add(new THREE.Vector3(-0.75 * scVal * side, h - 0.1 * scVal, -0.5 * scVal)), randRot + 2.2, 1.25 * scVal, 1.1 * scVal, 1.25 * scVal);
    } else if (type === 'blossomPink' || type === 'blossomAmber') {
      const h = 3.8 * scVal;
      const target = type === 'blossomPink' ? buckets.blosPink : buckets.blosAmber;
      pushM(buckets.blosTrunk, basePos.clone().add(new THREE.Vector3(0, h * 0.5, 0)), randRot, 0.32 * scVal, h, 0.32 * scVal);
      pushM(target, basePos.clone().add(new THREE.Vector3(0, h + 0.5 * scVal, 0)), randRot, 2.05 * scVal, 1.45 * scVal, 2.05 * scVal);
      pushM(target, basePos.clone().add(new THREE.Vector3(0.9 * scVal, h - 0.1 * scVal, 0.5 * scVal)), randRot + 0.9, 1.35 * scVal, 1.1 * scVal, 1.35 * scVal);
    } else if (type === 'redrock') {
      pushM(buckets.redrock, basePos.clone().add(new THREE.Vector3(0, 2.4 * scVal, 0)), randRot, 2.2 * scVal, 3.6 * scVal, 1.85 * scVal);
      pushM(buckets.redrock, basePos.clone().add(new THREE.Vector3(1.4 * scVal * side, 1.3 * scVal, 0.6 * scVal)), randRot + 1.4, 1.5 * scVal, 2.1 * scVal, 1.4 * scVal);
    } else if (type === 'fence') {
      pushM(buckets.fencePost, basePos.clone().add(new THREE.Vector3(0, 0.72, 0)), -n.yaw, 0.16, 1.45, 0.16);
      pushM(buckets.fenceRail, basePos.clone().add(new THREE.Vector3(0, 0.95, 0)), -n.yaw, 0.10, 0.14, 2.45);
      pushM(buckets.fenceRail, basePos.clone().add(new THREE.Vector3(0, 0.52, 0)), -n.yaw, 0.10, 0.14, 2.45);
    } else if (type === 'lantern') {
      pushM(buckets.lanternPost, basePos.clone().add(new THREE.Vector3(0, 1.35, 0)), -n.yaw, 0.14, 2.7, 0.14);
      pushM(buckets.lanternGlow, basePos.clone().add(new THREE.Vector3(0, 2.85, 0)), -n.yaw, 0.42, 0.52, 0.42);
    } else if (type === 'reeds') {
      for (let r = 0; r < 3; r++) {
        const rx = (r - 1) * 0.28;
        const rz = (r % 2 === 0 ? 0.16 : -0.18);
        pushM(buckets.reeds, basePos.clone().add(new THREE.Vector3(rx, 0.75 * scVal, rz)), randRot + r, 0.08, 1.55 * scVal, 0.08, 0.08, (r - 1) * 0.12);
      }
    } else if (type === 'cabin') {
      const yaw = -n.yaw + (side === 1 ? -Math.PI * 0.5 : Math.PI * 0.5);
      pushM(buckets.cabinWall, basePos.clone().add(new THREE.Vector3(0, 1.45 * scVal, 0)), yaw, 3.2 * scVal, 2.7 * scVal, 3.6 * scVal);
      pushM(buckets.cabinRoof, basePos.clone().add(new THREE.Vector3(0, 3.65 * scVal, 0)), yaw + Math.PI * 0.25, 2.9 * scVal, 2.0 * scVal, 2.9 * scVal);
      const winOff = n.right.clone().multiplyScalar(-side * 1.65 * scVal);
      pushM(buckets.cabinWin, basePos.clone().add(winOff).add(new THREE.Vector3(0, 1.55 * scVal, 0)), -n.yaw, 0.18, 0.85 * scVal, 0.85 * scVal);
    } else if (type === 'mangrove') {
      // Tangled stilt roots + wide lush tropical jungle canopy
      const h = 3.8 * scVal;
      for (let r = 0; r < 4; r++) {
        const a = randRot + (r / 4) * Math.PI * 2;
        pushM(
          buckets.mangroveRoot,
          basePos.clone().add(new THREE.Vector3(Math.cos(a) * 0.55 * scVal, 1.2 * scVal, Math.sin(a) * 0.55 * scVal)),
          a,
          0.20 * scVal, 2.6 * scVal, 0.20 * scVal,
          0, 0.34
        );
      }
      pushM(buckets.mangroveRoot, basePos.clone().add(new THREE.Vector3(0, h * 0.58, 0)), randRot, 0.42 * scVal, h * 0.65, 0.42 * scVal);
      pushM(buckets.mangroveLeaf, basePos.clone().add(new THREE.Vector3(0, h + 0.55 * scVal, 0)), randRot, 2.35 * scVal, 1.45 * scVal, 2.35 * scVal);
      pushM(buckets.mangroveLeaf, basePos.clone().add(new THREE.Vector3(1.15 * scVal * side, h + 0.05 * scVal, 0.45 * scVal)), randRot + 1.2, 1.55 * scVal, 1.15 * scVal, 1.55 * scVal);
    } else if (type === 'palm') {
      // Tall gently curved palm trunk + starburst tropical fronds
      const h = 5.4 * scVal;
      pushM(buckets.palmTrunk, basePos.clone().add(new THREE.Vector3(side * -0.25 * scVal, h * 0.28, 0)), randRot, 0.32 * scVal, h * 0.56, 0.32 * scVal, 0, side * 0.10);
      pushM(buckets.palmTrunk, basePos.clone().add(new THREE.Vector3(side * -0.62 * scVal, h * 0.76, 0)), randRot, 0.24 * scVal, h * 0.52, 0.24 * scVal, 0, side * 0.22);
      const top = basePos.clone().add(new THREE.Vector3(side * -0.88 * scVal, h * 0.98, 0));
      for (let f = 0; f < 5; f++) {
        const a = randRot + (f / 5) * Math.PI * 2;
        pushM(
          buckets.palmFrond,
          top.clone().add(new THREE.Vector3(Math.cos(a) * 1.1 * scVal, -0.05, Math.sin(a) * 1.1 * scVal)),
          -a + Math.PI / 2,
          0.62 * scVal, 0.14 * scVal, 2.4 * scVal,
          0.32, 0
        );
      }
    } else if (type === 'fern') {
      for (let f = 0; f < 5; f++) {
        const a = randRot + (f / 5) * Math.PI * 2;
        pushM(
          buckets.fernLeaf,
          basePos.clone().add(new THREE.Vector3(Math.cos(a) * 0.55 * scVal, 0.58 * scVal, Math.sin(a) * 0.55 * scVal)),
          -a + Math.PI / 2,
          0.42 * scVal, 0.12 * scVal, 1.45 * scVal,
          -0.48, 0
        );
      }
    } else if (type === 'hut') {
      const yaw = -n.yaw;
      pushM(buckets.hutWall, basePos.clone().add(new THREE.Vector3(0, 1.25 * scVal, 0)), yaw, 1.45 * scVal, 2.3 * scVal, 1.45 * scVal);
      pushM(buckets.hutRoof, basePos.clone().add(new THREE.Vector3(0, 3.15 * scVal, 0)), yaw, 2.35 * scVal, 1.9 * scVal, 2.35 * scVal);
      const doorOff = n.right.clone().multiplyScalar(-side * 1.38 * scVal);
      pushM(buckets.hutWin, basePos.clone().add(doorOff).add(new THREE.Vector3(0, 1.1 * scVal, 0)), -n.yaw, 0.2, 1.15 * scVal, 0.72 * scVal);
    } else if (type === 'pine' || type === 'snowpine') {
      const snowy = type === 'snowpine';
      const target = snowy ? buckets.snowPineLeaf : buckets.pineLeaf;
      pushM(buckets.pineTrunk, basePos.clone().add(new THREE.Vector3(0, 1.1 * scVal, 0)), randRot, 0.34 * scVal, 2.2 * scVal, 0.34 * scVal);
      pushM(target, basePos.clone().add(new THREE.Vector3(0, 2.55 * scVal, 0)), randRot, 2.05 * scVal, 2.35 * scVal, 2.05 * scVal);
      pushM(target, basePos.clone().add(new THREE.Vector3(0, 4.15 * scVal, 0)), randRot + 0.5, 1.55 * scVal, 2.15 * scVal, 1.55 * scVal);
      pushM(target, basePos.clone().add(new THREE.Vector3(0, 5.55 * scVal, 0)), randRot + 1.0, 1.02 * scVal, 1.85 * scVal, 1.02 * scVal);
      if (snowy) {
        pushM(buckets.snowCone, basePos.clone().add(new THREE.Vector3(0, 6.0 * scVal, 0)), randRot + 1.0, 0.78 * scVal, 1.25 * scVal, 0.78 * scVal);
      }
    } else if (type === 'iceCrystal') {
      pushM(buckets.iceCrystal, basePos.clone().add(new THREE.Vector3(0, 2.3 * scVal, 0)), randRot, 0.95 * scVal, 4.6 * scVal, 0.95 * scVal, 0.08, side * -0.14);
      pushM(buckets.iceCrystal, basePos.clone().add(new THREE.Vector3(0.95 * scVal * side, 1.4 * scVal, 0.45 * scVal)), randRot + 1.1, 0.68 * scVal, 2.9 * scVal, 0.68 * scVal, -0.12, side * 0.24);
      pushM(buckets.iceCrystal, basePos.clone().add(new THREE.Vector3(-0.75 * scVal * side, 1.1 * scVal, -0.35 * scVal)), randRot + 2.3, 0.55 * scVal, 2.2 * scVal, 0.55 * scVal, 0.14, side * -0.28);
    } else if (type === 'igloo') {
      const yaw = -n.yaw;
      pushM(buckets.iglooDome, basePos.clone().add(new THREE.Vector3(0, 0.15, 0)), yaw, 2.35 * scVal, 1.95 * scVal, 2.35 * scVal);
      const doorOff = n.right.clone().multiplyScalar(-side * 1.95 * scVal);
      pushM(buckets.iglooDoor, basePos.clone().add(doorOff).add(new THREE.Vector3(0, 0.75 * scVal, 0)), yaw, 0.95 * scVal, 1.15 * scVal, 1.25 * scVal);
    }
  }

  // Upstream Hub backdrop tailored per map so switching maps in Hub transforms the entire 3D world!
  if (includeUpstream) {
    for (let u = 1; u <= LEAD_SEGS - 4; u++) {
      const n = spine[LEAD_SEGS - u];
      if (!n) continue;
      const pal = n.pal;
      for (const side of [-1, 1]) {
        const hash = Math.abs(Math.sin(u * 19.3 + side * 7.1));
        const latRatio = 1.48 + hash * 1.15;
        const groundY = n.pos.y + getBankRelativeY(latRatio, n.segIdx, side, pal.cliffHeight);
        const basePos = new THREE.Vector3(
          n.pos.x + n.right.x * (side * latRatio * n.halfW),
          groundY - 0.12,
          n.pos.z + n.right.z * (side * latRatio * n.halfW)
        );
        const scVal = 0.88 + ((u * 3 + (side > 0 ? 1 : 0)) % 5) * 0.11;
        const randRot = (u * 1.6 + side * 2.1) % (Math.PI * 2);

        if (map.id === 'arroyo' || map.id === 'infinito') {
          if (u % 3 === 1) emitProp('eucalyptus', basePos, n, side, scVal, randRot);
          else if (u % 5 === 0) emitProp(side === -1 ? 'blossomPink' : 'blossomAmber', basePos, n, side, scVal, randRot);
          else if (map.id === 'infinito' && u % 7 === 0) emitProp('iceCrystal', basePos, n, side, scVal * 0.85, randRot);
        } else if (map.id === 'manglar') {
          if (u % 3 === 1) emitProp('mangrove', basePos, n, side, scVal, randRot);
          else if (u % 4 === 2) emitProp('palm', basePos, n, side, scVal, randRot);
          if (u % 2 === 0) {
            const fy = n.pos.y + getBankRelativeY(1.18, n.segIdx, side, pal.cliffHeight);
            const fPos = new THREE.Vector3(n.pos.x + n.right.x * (side * 1.18 * n.halfW), fy - 0.1, n.pos.z + n.right.z * (side * 1.18 * n.halfW));
            emitProp('fern', fPos, n, side, 0.9, randRot);
          }
        } else if (map.id === 'glaciar') {
          if (u % 3 === 1) emitProp('snowpine', basePos, n, side, scVal, randRot);
          else if (u % 4 === 2) emitProp('iceCrystal', basePos, n, side, scVal * 0.9, randRot);
          else if (u === 5 && side === 1) emitProp('igloo', basePos, n, side, 0.95, randRot);
        }

        if (u >= 3 && u % 4 === 0) {
          const shoreY = n.pos.y + getBankRelativeY(1.25, n.segIdx, side, pal.cliffHeight);
          const lPos = new THREE.Vector3(n.pos.x + n.right.x * (side * 1.25 * n.halfW), shoreY - 0.1, n.pos.z + n.right.z * (side * 1.25 * n.halfW));
          emitProp('lantern', lPos, n, side, 1, 0);
        }
        if (map.id !== 'glaciar' && u >= 2 && u % 2 === 0) {
          const rY = n.pos.y + getBankRelativeY(1.12, n.segIdx, side, pal.cliffHeight);
          const rPos = new THREE.Vector3(n.pos.x + n.right.x * (side * 1.12 * n.halfW), rY - 0.1, n.pos.z + n.right.z * (side * 1.12 * n.halfW));
          emitProp('reeds', rPos, n, side, 0.95, randRot);
        }
      }
    }
  }

  for (let i = startIdx; i < endIdx; i++) {
    const seg = track[i];
    if (!seg || !seg.scenery || seg.scenery.length === 0) continue;
    const sIdx = i + segOffset;
    if (sIdx < 0 || sIdx >= spine.length) continue;
    const n = spine[sIdx];
    const pal = n.pal;
    const realIdx = seg.idx ?? i;
    for (let scIdx = 0; scIdx < seg.scenery.length; scIdx++) {
      const sc = seg.scenery[scIdx];
      const side = sc.x >= 0 ? 1 : -1;
      const absX = Math.abs(sc.x);
      const groundY = n.pos.y + getBankRelativeY(absX, n.segIdx, side, pal.cliffHeight);
      const basePos = new THREE.Vector3(
        n.pos.x + n.right.x * (sc.x * n.halfW),
        groundY - 0.12,
        n.pos.z + n.right.z * (sc.x * n.halfW)
      );
      const randRot = ((realIdx * 1.37 + scIdx * 2.91) % (Math.PI * 2));
      emitProp(sc.type, basePos, n, side, sc.s || 1, randRot);
    }
  }

  const addInstanced = (matrices, geo, material, castShadow = false) => {
    if (matrices.length === 0) return;
    const im = new THREE.InstancedMesh(geo, material, matrices.length);
    for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = true;
    im.frustumCulled = false;
    group.add(im);
  };

  // Arroyo props
  addInstanced(buckets.eucTrunk, new THREE.CylinderGeometry(0.65, 1.0, 1, 6), mat('#d2be9e', { roughness: 0.88, flatShading: true }), true);
  addInstanced(buckets.eucLeaf, new THREE.IcosahedronGeometry(1, 0), mat('#3da658', { roughness: 0.75, flatShading: true }), true);
  addInstanced(buckets.blosTrunk, new THREE.CylinderGeometry(0.6, 1.0, 1, 6), mat('#784c32', { roughness: 0.88, flatShading: true }), true);
  addInstanced(buckets.blosPink, new THREE.IcosahedronGeometry(1, 0), mat('#ff88b8', { roughness: 0.68, flatShading: true }), true);
  addInstanced(buckets.blosAmber, new THREE.IcosahedronGeometry(1, 0), mat('#ffae38', { roughness: 0.68, flatShading: true }), true);
  addInstanced(buckets.redrock, new THREE.DodecahedronGeometry(1, 0), mat('#c85f3c', { roughness: 0.9, flatShading: true }), true);
  addInstanced(buckets.fencePost, new THREE.BoxGeometry(1, 1, 1), mat('#8a5429', { roughness: 0.88 }), false);
  addInstanced(buckets.fenceRail, new THREE.BoxGeometry(1, 1, 1), mat('#a86c3b', { roughness: 0.85 }), false);
  addInstanced(buckets.lanternPost, new THREE.CylinderGeometry(0.7, 1, 1, 6), mat('#5e371b', { roughness: 0.88 }), false);
  addInstanced(buckets.lanternGlow, new THREE.BoxGeometry(1, 1, 1), mat('#ffe478', { roughness: 0.3, emissive: 0xffa824, emissiveIntensity: 0.85 }), false);
  addInstanced(buckets.reeds, new THREE.ConeGeometry(1, 1, 5), mat('#55a846', { roughness: 0.82, flatShading: true }), false);
  addInstanced(buckets.cabinWall, new THREE.BoxGeometry(1, 1, 1), mat('#b0723e', { roughness: 0.85, flatShading: true }), true);
  addInstanced(buckets.cabinRoof, new THREE.ConeGeometry(1, 1, 4), mat('#b8442a', { roughness: 0.8, flatShading: true }), true);
  addInstanced(buckets.cabinWin, new THREE.BoxGeometry(1, 1, 1), mat('#fff099', { emissive: 0xffc438, emissiveIntensity: 0.9 }), false);

  // Selva Manglar props
  addInstanced(buckets.mangroveRoot, new THREE.CylinderGeometry(0.65, 1.0, 1, 6), mat('#6b4d2e', { roughness: 0.9, flatShading: true }), true);
  addInstanced(buckets.mangroveLeaf, new THREE.IcosahedronGeometry(1, 0), mat('#248c4c', { roughness: 0.72, flatShading: true }), true);
  addInstanced(buckets.palmTrunk, new THREE.CylinderGeometry(0.7, 1.0, 1, 7), mat('#9c6e42', { roughness: 0.88, flatShading: true }), true);
  addInstanced(buckets.palmFrond, new THREE.BoxGeometry(1, 1, 1), mat('#3db849', { roughness: 0.65, flatShading: true }), true);
  addInstanced(buckets.fernLeaf, new THREE.BoxGeometry(1, 1, 1), mat('#4fd45a', { roughness: 0.68, flatShading: true }), false);
  addInstanced(buckets.hutWall, new THREE.CylinderGeometry(1, 1, 1, 8), mat('#9c6a3c', { roughness: 0.85, flatShading: true }), true);
  addInstanced(buckets.hutRoof, new THREE.ConeGeometry(1, 1, 8), mat('#d9a94c', { roughness: 0.85, flatShading: true }), true);
  addInstanced(buckets.hutWin, new THREE.BoxGeometry(1, 1, 1), mat('#ffe678', { emissive: 0xffae28, emissiveIntensity: 0.9 }), false);

  // Glaciar Austral props
  addInstanced(buckets.pineTrunk, new THREE.CylinderGeometry(0.7, 1.0, 1, 6), mat('#5c3d24', { roughness: 0.9 }), true);
  addInstanced(buckets.pineLeaf, new THREE.ConeGeometry(1, 1, 6), mat('#246e3c', { roughness: 0.78, flatShading: true }), true);
  addInstanced(buckets.snowPineLeaf, new THREE.ConeGeometry(1, 1, 6), mat('#246458', { roughness: 0.75, flatShading: true }), true);
  addInstanced(buckets.snowCone, new THREE.ConeGeometry(1, 1, 6), mat('#f2f8ff', { roughness: 0.7, flatShading: true }), false);
  addInstanced(buckets.iceCrystal, new THREE.OctahedronGeometry(1, 0), mat('#6ee6ff', { roughness: 0.16, metalness: 0.18, emissive: 0x1680b8, emissiveIntensity: 0.55, flatShading: true }), true);
  const iglooGeo = new THREE.SphereGeometry(1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  addInstanced(buckets.iglooDome, iglooGeo, mat('#eaf4ff', { roughness: 0.75, flatShading: true }), true);
  addInstanced(buckets.iglooDoor, new THREE.BoxGeometry(1, 1, 1), mat('#ffe088', { emissive: 0xffa624, emissiveIntensity: 0.85 }), false);

  return group;
}
