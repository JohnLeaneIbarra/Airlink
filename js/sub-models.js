/**
 * Standalone Interactive 3D Sub-Assembly Models for Cessna 172 Skyhawk
 *  - Engine (H-O-4 Horizontally Opposed 4-Cylinder Engine)
 *  - Landing Gear (Tricycle Gear + Hydraulic Disc Brakes)
 *  - Cockpit (Flight Deck, Six-Pack Instruments, Avionics, Yokes, Seats, Pedals)
 */

import * as THREE from 'three';

function tagPart(obj, partId, clickables) {
  obj.userData.partId = partId;
  obj.traverse((c) => {
    if (c.isMesh) {
      c.userData.partId = partId;
      c.castShadow = true;
      c.receiveShadow = true;
      clickables.push(c);
    }
  });
  return obj;
}

function recordBase(list, obj, dx, dy, dz) {
  list.push({ obj, base: obj.position.clone(), offset: new THREE.Vector3(dx, dy, dz) });
}

/* ==================== 1. ENGINE (H-O-4) STANDALONE 3D MODEL ==================== */
export function createEngineModel() {
  const root = new THREE.Group();
  root.name = 'StandaloneEngineHO4';
  const clickables = [];
  const explodeItems = [];
  const hotspots = [];
  const pistons = [];

  const castMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.48 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const cylMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.3, transparent: true, opacity: 0.68 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 });
  const pistonMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.25, metalness: 0.5, roughness: 0.32 });
  const rockerMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.32 });
  const magMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.55, roughness: 0.38 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55 });
  const fuelMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.55, roughness: 0.32 });
  const mufflerMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.8, roughness: 0.48 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const spinnerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.15 });

  // Engine mount base stand
  const baseY = 2.05;
  const eng = new THREE.Group();
  eng.position.y = baseY;
  root.add(eng);

  // Subtle tubular display stand sitting on y = 0
  const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.5 });
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 3.2), standMat);
  standBase.position.set(0, 0.06, 0);
  standBase.receiveShadow = true;
  root.add(standBase);
  [[-1.0, -1.1], [1.0, -1.1], [-1.0, 1.1], [1.0, 1.1]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 10), standMat);
    leg.position.set(x * 0.75, 0.8, z * 0.7);
    root.add(leg);
  });

  // Crankcase lower sump
  const sump = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 2.2), castMat);
  sump.position.set(0, -0.7, -0.05);
  eng.add(tagPart(sump, 'pp-oil-cooler', clickables));
  recordBase(explodeItems, sump, 0, -0.8, 0);
  hotspots.push({ partId: 'pp-oil-cooler', pos: new THREE.Vector3(0.7, baseY - 0.7, 0.3) });

  // Crankshaft (spins along Z)
  const crankshaft = new THREE.Group();
  const mainBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.85, 20), steelMat);
  mainBar.rotation.x = Math.PI / 2;
  crankshaft.add(mainBar);
  [-0.75, -0.25, 0.25, 0.75].forEach((z, i) => {
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.12), steelMat);
    web.position.set(i % 2 === 0 ? 0.14 : -0.14, 0, z);
    crankshaft.add(web);
  });
  eng.add(tagPart(crankshaft, 'ei-crankshaft', clickables));
  hotspots.push({ partId: 'ei-crankshaft', pos: new THREE.Vector3(0, baseY + 0.05, 1.15) });

  // Propeller & Spinner mounted on front (+Z)
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0, 1.72);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 24), spinnerMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.26;
  propGroup.add(tagPart(spinner, 'pr-spinner', clickables));
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.04), propMat);
  blade1.position.z = 0.02;
  propGroup.add(tagPart(blade1, 'pr-blades', clickables));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), steelMat);
  hub.rotation.x = Math.PI / 2;
  propGroup.add(tagPart(hub, 'pr-hub', clickables));
  eng.add(propGroup);
  recordBase(explodeItems, propGroup, 0, 0, 1.35);
  hotspots.push({ partId: 'pr-spinner', pos: new THREE.Vector3(0, baseY, 2.25) });
  hotspots.push({ partId: 'pr-blades', pos: new THREE.Vector3(0.08, baseY + 1.35, 1.72) });

  // Camshaft (above crankshaft, rotates at 0.5x)
  const camshaft = new THREE.Group();
  camshaft.position.set(0, 0.45, -0.05);
  const camBar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.45, 16), steelMat);
  camBar.rotation.x = Math.PI / 2;
  camshaft.add(camBar);
  [-0.75, -0.25, 0.25, 0.75].forEach((z, i) => {
    const lobe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.11), steelMat);
    lobe.rotation.z = (i * Math.PI) / 2;
    lobe.position.z = z;
    camshaft.add(lobe);
  });
  eng.add(tagPart(camshaft, 'ei-camshaft', clickables));
  recordBase(explodeItems, camshaft, 0, 0.75, 0);
  hotspots.push({ partId: 'ei-camshaft', pos: new THREE.Vector3(0, baseY + 0.62, 0.4) });

  // 4 Opposed Cylinders, Pistons, Rods, Valves, Push Rods, Rocker Arms
  const cylSpecs = [
    { side: -1, z: 0.65, phase: 0 },
    { side: 1, z: 0.42, phase: Math.PI },
    { side: -1, z: -0.42, phase: Math.PI },
    { side: 1, z: -0.65, phase: 0 }
  ];

  cylSpecs.forEach(({ side, z, phase }, idx) => {
    const cylGroup = new THREE.Group();
    cylGroup.position.set(side * 0.92, 0, z);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.08, 22), cylMat);
    barrel.rotation.z = Math.PI / 2;
    cylGroup.add(barrel);
    for (let f = -4; f <= 4; f++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 22), finMat);
      fin.rotation.z = Math.PI / 2;
      fin.position.x = f * 0.11;
      cylGroup.add(fin);
    }
    eng.add(tagPart(cylGroup, 'ei-cylinder', clickables));
    recordBase(explodeItems, cylGroup, side * 0.95, 0, 0);

    // Piston head & connecting rod
    const pistonGroup = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 18), pistonMat);
    head.rotation.z = Math.PI / 2;
    pistonGroup.add(head);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 12), steelMat);
    pin.rotation.x = Math.PI / 2;
    pistonGroup.add(pin);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.08), steelMat);
    rod.position.x = -side * 0.36;
    pistonGroup.add(rod);
    pistonGroup.position.set(side * 0.85, 0, z);
    eng.add(tagPart(pistonGroup, 'ei-piston-head', clickables));
    pistons.push({ group: pistonGroup, side, phase });

    // Valves
    const valves = new THREE.Group();
    valves.position.set(side * 1.48, 0.1, z);
    [-0.12, 0.12].forEach((vz) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 10), steelMat);
      stem.rotation.z = Math.PI / 2;
      stem.position.z = vz;
      valves.add(stem);
    });
    eng.add(tagPart(valves, 'ei-valves', clickables));
    recordBase(explodeItems, valves, side * 1.25, 0.15, 0);

    // Push rods
    const pr = new THREE.Group();
    pr.position.set(side * 0.8, 0.42, z);
    [-0.11, 0.11].forEach((pz) => {
      const rod2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 10), steelMat);
      rod2.rotation.z = Math.PI / 2;
      rod2.position.z = pz;
      pr.add(rod2);
    });
    eng.add(tagPart(pr, 'ei-pushrods', clickables));
    recordBase(explodeItems, pr, side * 0.65, 0.65, 0);

    // Rocker cover & spring housing
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.44), rockerMat);
    rocker.position.set(side * 1.56, 0.32, z);
    eng.add(tagPart(rocker, 'ei-rocker-arm', clickables));
    recordBase(explodeItems, rocker, side * 1.45, 0.45, 0);

    if (idx === 0) {
      hotspots.push({ partId: 'ei-cylinder', pos: new THREE.Vector3(-0.98, baseY + 0.48, 0.65) });
      hotspots.push({ partId: 'ei-piston-head', pos: new THREE.Vector3(-0.78, baseY, 0.65) });
      hotspots.push({ partId: 'ei-pushrods', pos: new THREE.Vector3(-0.75, baseY + 0.62, 0.65) });
      hotspots.push({ partId: 'ei-rocker-arm', pos: new THREE.Vector3(-1.62, baseY + 0.46, 0.65) });
    }
    if (idx === 1) {
      hotspots.push({ partId: 'ei-valves', pos: new THREE.Vector3(1.55, baseY + 0.25, 0.42) });
    }
  });

  // Accessory Gearcase Cover (-Z)
  const gearCover = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.18, 0.26), castMat);
  gearCover.position.set(0, 0.02, -1.28);
  eng.add(tagPart(gearCover, 'ei-gear-cover', clickables));
  recordBase(explodeItems, gearCover, 0, 0, -0.75);
  hotspots.push({ partId: 'ei-gear-cover', pos: new THREE.Vector3(0, baseY + 0.1, -1.45) });

  // Dual Magnetos + Ignition Cables
  [-0.45, 0.45].forEach((mx, i) => {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.44), magMat);
    mag.position.set(mx, 0.36, -1.52);
    eng.add(tagPart(mag, 'ei-magneto', clickables));
    recordBase(explodeItems, mag, mx * 0.6, 0.3, -1.15);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(mx, 0.48, -1.4),
      new THREE.Vector3(mx * 1.8, 0.68, -0.55),
      new THREE.Vector3(mx * 2.8, 0.44, 0.55)
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.036, 8, false), cableMat);
    eng.add(tagPart(cable, 'ei-ignition-cables', clickables));
    recordBase(explodeItems, cable, mx * 0.6, 0.55, 0);

    if (i === 0) hotspots.push({ partId: 'ei-magneto', pos: new THREE.Vector3(-0.48, baseY + 0.58, -1.62) });
    if (i === 1) hotspots.push({ partId: 'ei-ignition-cables', pos: new THREE.Vector3(0.88, baseY + 0.72, -0.35) });
  });

  // Fuel Pump & Fuel Control Valve
  const fPump = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 16), fuelMat);
  fPump.position.set(-0.45, -0.55, -1.15);
  eng.add(tagPart(fPump, 'ei-fuel-pump', clickables));
  recordBase(explodeItems, fPump, -0.45, -0.45, -0.8);
  hotspots.push({ partId: 'ei-fuel-pump', pos: new THREE.Vector3(-0.55, baseY - 0.5, -1.3) });

  const fcv = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), fuelMat);
  fcv.position.set(0.42, -0.58, -0.85);
  eng.add(tagPart(fcv, 'ei-fuel-control', clickables));
  recordBase(explodeItems, fcv, 0.45, -0.45, -0.6);
  hotspots.push({ partId: 'ei-fuel-control', pos: new THREE.Vector3(0.55, baseY - 0.55, -0.9) });

  // Exhaust Manifold & Muffler
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.55, 18), mufflerMat);
  muffler.rotation.z = Math.PI / 2;
  muffler.position.set(0, -1.08, -0.1);
  eng.add(tagPart(muffler, 'ei-exhaust-muffler', clickables));
  recordBase(explodeItems, muffler, 0, -0.95, 0);
  hotspots.push({ partId: 'ei-exhaust-muffler', pos: new THREE.Vector3(0, baseY - 1.15, 0.2) });

  return {
    root,
    clickables,
    hotspots,
    defaultCamera: { pos: new THREE.Vector3(-4.8, 3.8, 5.2), target: new THREE.Vector3(0, 2.0, 0.1) },
    update(dt, t, propSpinning) {
      if (propSpinning) {
        crankshaft.rotation.z += dt * 5.0;
        propGroup.rotation.z += dt * 5.0;
        camshaft.rotation.z += dt * 2.5;
        pistons.forEach((p) => {
          p.group.position.x = p.side * (0.78 + 0.18 * Math.sin(t * 5.0 + p.phase));
        });
      }
    },
    setExplode(e) {
      explodeItems.forEach(({ obj, base, offset }) => {
        obj.position.copy(base).addScaledVector(offset, e * 2.2);
      });
    }
  };
}

/* ==================== 2. LANDING GEAR STANDALONE 3D MODEL ==================== */
export function createLandingGearModel() {
  const root = new THREE.Group();
  root.name = 'StandaloneLandingGear';
  const clickables = [];
  const explodeItems = [];
  const hotspots = [];

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.3 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.32 });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.4 });
  const bodyGhostMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, transparent: true, opacity: 0.14, wireframe: true });

  // Ghost fuselage datum box for context
  const datum = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, 4.6), bodyGhostMat);
  datum.position.set(0, 2.05, 0.3);
  root.add(datum);

  // Nose Oleo-Pneumatic Strut (+Z)
  const noseStrutGroup = new THREE.Group();
  noseStrutGroup.position.set(0, 1.32, 2.1);
  const outerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 16), legMat);
  outerCyl.position.y = 0.35;
  const innerChrome = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.72, 16), steelMat);
  innerChrome.position.y = -0.35;
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.22), legMat);
  fork.position.y = -0.7;
  noseStrutGroup.add(outerCyl, innerChrome, fork);
  root.add(tagPart(noseStrutGroup, 'lg-nose-strut', clickables));
  recordBase(explodeItems, noseStrutGroup, 0, 0.45, 0.45);
  hotspots.push({ partId: 'lg-nose-strut', pos: new THREE.Vector3(0, 1.65, 2.25) });

  // Shimmy Dampener on nose strut
  const damper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 12), caliperMat);
  damper.rotation.z = Math.PI / 2;
  damper.position.set(0.18, 1.05, 2.22);
  root.add(tagPart(damper, 'lg-shimmy-damper', clickables));
  recordBase(explodeItems, damper, 0.45, 0.1, 0.65);
  hotspots.push({ partId: 'lg-shimmy-damper', pos: new THREE.Vector3(0.42, 1.08, 2.25) });

  // Nose Wheel & Tire
  const noseWheel = new THREE.Group();
  noseWheel.position.set(0, 0.48, 2.1);
  const nwTire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 16, 28), tireMat);
  nwTire.rotation.y = Math.PI / 2;
  const nwRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 18), rimMat);
  nwRim.rotation.z = Math.PI / 2;
  noseWheel.add(nwTire, nwRim);
  root.add(tagPart(noseWheel, 'lg-nose-strut', clickables));
  recordBase(explodeItems, noseWheel, 0, -0.35, 0.85);

  // Brake Master Cylinders (up inside forward cabin datum)
  const masterCyl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.28), caliperMat);
  masterCyl.position.set(0, 2.18, 1.15);
  root.add(tagPart(masterCyl, 'hy-master-cyl', clickables));
  recordBase(explodeItems, masterCyl, 0, 0.75, 0.2);
  hotspots.push({ partId: 'hy-master-cyl', pos: new THREE.Vector3(0, 2.32, 1.15) });

  // Spring-Steel Main Gear Legs + Wheels + Discs + Calipers + Hydraulic Lines
  [-1, 1].forEach((side) => {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.65, 1.98, -0.7),
      new THREE.Vector3(side * 1.45, 1.25, -0.7),
      new THREE.Vector3(side * 2.15, 0.56, -0.7)
    ]);
    const legMesh = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 20, 0.085, 12, false), legMat);
    root.add(tagPart(legMesh, 'lg-main-spring', clickables));
    recordBase(explodeItems, legMesh, side * 0.35, 0.2, 0);

    // Hydraulic Brake Line curving right along the gear leg
    const lineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, 2.02, -0.62),
      new THREE.Vector3(side * 1.38, 1.28, -0.58),
      new THREE.Vector3(side * 2.05, 0.62, -0.58)
    ]);
    const lineMesh = new THREE.Mesh(new THREE.TubeGeometry(lineCurve, 20, 0.024, 8, false), lineMat);
    root.add(tagPart(lineMesh, 'hy-lines', clickables));
    recordBase(explodeItems, lineMesh, side * 0.45, 0.35, 0.25);

    // Main Wheel & Tire
    const mwGroup = new THREE.Group();
    mwGroup.position.set(side * 2.32, 0.56, -0.7);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.16, 18, 32), tireMat);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 20), rimMat);
    rim.rotation.z = Math.PI / 2;
    mwGroup.add(tire, rim);
    root.add(tagPart(mwGroup, 'lg-wheels-tires', clickables));
    recordBase(explodeItems, mwGroup, side * 1.15, 0, 0);

    // Steel Brake Rotor Disc
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24), rotorMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.set(side * 2.12, 0.56, -0.7);
    root.add(tagPart(disc, 'hy-disc', clickables));
    recordBase(explodeItems, disc, side * 0.72, 0, 0);

    // Brake Caliper
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.24), caliperMat);
    cal.position.set(side * 2.1, 0.68, -0.52);
    root.add(tagPart(cal, 'hy-caliper', clickables));
    recordBase(explodeItems, cal, side * 0.68, 0.3, 0.45);

    if (side === -1) {
      hotspots.push({ partId: 'lg-main-spring', pos: new THREE.Vector3(-1.45, 1.32, -0.7) });
      hotspots.push({ partId: 'hy-caliper', pos: new THREE.Vector3(-2.1, 0.85, -0.45) });
    } else {
      hotspots.push({ partId: 'lg-wheels-tires', pos: new THREE.Vector3(2.45, 0.85, -0.7) });
      hotspots.push({ partId: 'hy-disc', pos: new THREE.Vector3(2.05, 0.35, -0.7) });
      hotspots.push({ partId: 'hy-lines', pos: new THREE.Vector3(1.42, 1.42, -0.55) });
    }
  });

  return {
    root,
    clickables,
    hotspots,
    defaultCamera: { pos: new THREE.Vector3(-6.0, 3.2, 5.8), target: new THREE.Vector3(0, 1.15, 0.45) },
    update(dt, t, propSpinning) {
      if (propSpinning) {
        noseWheel.rotation.y = Math.sin(t * 1.1) * 0.16;
      }
    },
    setExplode(e) {
      explodeItems.forEach(({ obj, base, offset }) => {
        obj.position.copy(base).addScaledVector(offset, e * 2.2);
      });
    }
  };
}

/* ==================== 4. WING (MULTI-PART, EXPLODABLE) STANDALONE 3D MODEL ==================== */
export function createWingModel() {
  const root = new THREE.Group();
  root.name = 'StandaloneDetailedWing';
  const clickables = [];
  const explodeItems = [];
  const hotspots = [];

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.35,
    roughness: 0.32,
    transparent: true,
    opacity: 0.62
  });
  const sparMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.32 });
  const controlMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.35 });
  const accentRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.35 });
  const strutMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.55, roughness: 0.3 });
  const fuelMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.82
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 2.2 });
  const navRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0 });
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const wingY = 2.0;

  // True NACA-inspired airfoil 2D shape (extruded along span)
  const airfoil = new THREE.Shape();
  airfoil.moveTo(1.15, 0);          // leading edge (+Z forward after rotation)
  airfoil.quadraticCurveTo(0.45, 0.36, -1.15, 0.04); // upper camber
  airfoil.lineTo(-1.15, -0.02);     // trailing edge
  airfoil.quadraticCurveTo(0.35, -0.14, 1.15, 0);    // lower surface

  const skinGeo = new THREE.ExtrudeGeometry(airfoil, {
    depth: 7.4,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2
  });
  // Orient span along X (-3.7..+3.7), chord along Z (+Z leading edge)
  skinGeo.center();
  const skinMesh = new THREE.Mesh(skinGeo, skinMat);
  skinMesh.rotation.y = -Math.PI / 2;
  skinMesh.position.set(0, wingY, 0);
  root.add(tagPart(skinMesh, 'wg-leading-edge', clickables));
  recordBase(explodeItems, skinMesh, 0, 1.15, 0.35);
  hotspots.push({ partId: 'wg-leading-edge', pos: new THREE.Vector3(-0.3, wingY + 0.32, 1.12) });

  // Internal Front & Rear Aluminum Spars (I-beams)
  const frontSpar = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.28, 0.09), sparMat);
  frontSpar.position.set(0, wingY + 0.04, 0.42);
  root.add(tagPart(frontSpar, 'wg-leading-edge', clickables));
  recordBase(explodeItems, frontSpar, 0, 0.2, 0.55);

  const rearSpar = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.20, 0.08), sparMat);
  rearSpar.position.set(0, wingY + 0.02, -0.45);
  root.add(tagPart(rearSpar, 'wg-leading-edge', clickables));
  recordBase(explodeItems, rearSpar, 0, 0.2, -0.35);

  // 10 Internal Airfoil Wing Ribs
  const ribGeo = new THREE.ShapeGeometry(airfoil);
  for (let i = 0; i < 10; i++) {
    const x = -3.4 + i * 0.755;
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.rotation.y = -Math.PI / 2;
    rib.scale.set(0.86, 0.82, 1);
    rib.position.set(x, wingY + 0.03, 0.05);
    root.add(tagPart(rib, 'af-cabin-frame', clickables));
    recordBase(explodeItems, rib, 0, 0.48, 0);
  }

  // Integral Wing Fuel Tank (inboard glowing blue bay) + Top Filler Cap
  const fuelTankGroup = new THREE.Group();
  fuelTankGroup.position.set(-1.65, wingY + 0.05, 0.04);
  const tankBox = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 0.82), fuelMat);
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), accentRedMat);
  fuelCap.position.set(0, 0.14, 0.05);
  fuelTankGroup.add(tankBox, fuelCap);
  root.add(tagPart(fuelTankGroup, 'fl-wing-tank', clickables));
  recordBase(explodeItems, fuelTankGroup, 0, 0.9, 0);
  hotspots.push({ partId: 'fl-wing-tank', pos: new THREE.Vector3(-1.65, wingY + 0.35, 0.05) });

  // Fuel Tank Vent Tube & Sump Quick Drain (underside inboard)
  const ventTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.38, 10), metalMat);
  ventTube.rotation.x = 0.28;
  ventTube.position.set(-2.3, wingY - 0.32, 0.12);
  root.add(tagPart(ventTube, 'fl-vent', clickables));
  recordBase(explodeItems, ventTube, 0, -0.75, 0.15);
  hotspots.push({ partId: 'fl-vent', pos: new THREE.Vector3(-2.3, wingY - 0.46, 0.15) });

  const sumpDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.18, 10), metalMat);
  sumpDrain.position.set(-1.25, wingY - 0.24, -0.15);
  root.add(tagPart(sumpDrain, 'fl-sump-drain', clickables));
  recordBase(explodeItems, sumpDrain, 0, -0.7, -0.2);
  hotspots.push({ partId: 'fl-sump-drain', pos: new THREE.Vector3(-1.25, wingY - 0.35, -0.15) });

  // Fowler / Slotted Wing Flap (inboard trailing edge, animated)
  const flapGroup = new THREE.Group();
  flapGroup.position.set(-1.6, wingY + 0.01, -0.95);
  const flapMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 0.56), controlMat);
  flapMesh.position.set(0, 0, -0.26);
  const flapStripe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.095, 0.1), accentRedMat);
  flapStripe.position.set(0, 0, -0.49);
  flapGroup.add(flapMesh, flapStripe);
  root.add(tagPart(flapGroup, 'wg-flap', clickables));
  recordBase(explodeItems, flapGroup, -0.2, -0.25, -1.05);
  hotspots.push({ partId: 'wg-flap', pos: new THREE.Vector3(-1.6, wingY + 0.18, -1.25) });

  // Aileron (outboard trailing edge, animated)
  const aileronGroup = new THREE.Group();
  aileronGroup.position.set(1.85, wingY + 0.01, -0.95);
  const aileronMesh = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.08, 0.48), controlMat);
  aileronMesh.position.set(0, 0, -0.22);
  const aileronStripe = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.085, 0.09), accentRedMat);
  aileronStripe.position.set(0, 0, -0.42);
  aileronGroup.add(aileronMesh, aileronStripe);
  root.add(tagPart(aileronGroup, 'wg-aileron', clickables));
  recordBase(explodeItems, aileronGroup, 0.35, 0.0, -1.05);
  hotspots.push({ partId: 'wg-aileron', pos: new THREE.Vector3(1.85, wingY + 0.18, -1.2) });

  // Wing Lift Strut (angled from underside mid-span down to lower fuselage attach point)
  const strutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.55, 0.32, 0.18),
    new THREE.Vector3(-1.75, 1.08, 0.22),
    new THREE.Vector3(0.05, wingY - 0.12, 0.26)
  ]);
  const strutMesh = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 16, 0.085, 12, false), strutMat);
  root.add(tagPart(strutMesh, 'wg-strut', clickables));
  recordBase(explodeItems, strutMesh, 0, -0.95, 0.2);
  hotspots.push({ partId: 'wg-strut', pos: new THREE.Vector3(-1.75, 1.15, 0.3) });

  // Heated Pitot Tube (underside leading edge)
  const pitotGroup = new THREE.Group();
  pitotGroup.position.set(0.55, wingY - 0.28, 0.65);
  const pitotMast = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.12), metalMat);
  const pitotBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.58, 12), metalMat);
  pitotBoom.rotation.x = Math.PI / 2;
  pitotBoom.position.set(0, -0.14, 0.2);
  pitotGroup.add(pitotMast, pitotBoom);
  root.add(tagPart(pitotGroup, 'lt-pitot', clickables));
  recordBase(explodeItems, pitotGroup, 0, -0.8, 0.5);
  hotspots.push({ partId: 'lt-pitot', pos: new THREE.Vector3(0.55, wingY - 0.45, 0.92) });

  // Landing & Taxi Lights (leading edge recessed lamp bay)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.95, wingY + 0.04, 1.16);
  [-0.14, 0.14].forEach((lx) => {
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), lampMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.x = lx;
    lampGroup.add(bulb);
  });
  root.add(tagPart(lampGroup, 'lt-landing', clickables));
  recordBase(explodeItems, lampGroup, 0, 0.05, 0.95);
  hotspots.push({ partId: 'lt-landing', pos: new THREE.Vector3(-0.95, wingY + 0.18, 1.25) });

  // Flap hinge tracks (3 dark brackets beneath inboard flap)
  [-2.6, -1.6, -0.6].forEach((hx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.42), sparMat);
    bracket.position.set(hx, wingY - 0.11, -0.82);
    root.add(tagPart(bracket, 'wg-flap', clickables));
    recordBase(explodeItems, bracket, -0.1, -0.35, -0.75);
  });

  // Aileron control horn & pushrod linkage
  const aileronHorn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.22), accentRedMat);
  aileronHorn.position.set(1.25, wingY - 0.14, -1.02);
  root.add(tagPart(aileronHorn, 'wg-aileron', clickables));
  recordBase(explodeItems, aileronHorn, 0.35, -0.18, -1.05);

  // Subtle dark edge lines on spars & control surfaces so every structure pops
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45 });
  [frontSpar, rearSpar, flapMesh, aileronMesh, tankBox].forEach((m) => {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat);
    m.add(edges);
  });

  // Wingtip Cap + Nav (Red) & Strobe Lights (outboard tip)
  const tipGroup = new THREE.Group();
  tipGroup.position.set(3.82, wingY + 0.02, 0);
  const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 2.2), accentRedMat);
  const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), navRedMat);
  navBulb.position.set(0.16, 0.02, 0.6);
  const strobeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), strobeMat);
  strobeBulb.position.set(0.16, 0.02, 0.2);
  tipGroup.add(tipCap, navBulb, strobeBulb);
  root.add(tagPart(tipGroup, 'lt-nav-strobe', clickables));
  recordBase(explodeItems, tipGroup, 1.05, 0, 0);
  hotspots.push({ partId: 'lt-nav-strobe', pos: new THREE.Vector3(4.02, wingY + 0.22, 0.6) });

  return {
    root,
    clickables,
    hotspots,
    defaultCamera: { pos: new THREE.Vector3(-4.2, 4.3, 7.6), target: new THREE.Vector3(0, wingY - 0.1, 0) },
    update(dt, t, propSpinning) {
      if (propSpinning) {
        flapGroup.rotation.x = 0.22 + 0.14 * Math.sin(t * 0.9);
        aileronGroup.rotation.x = 0.24 * Math.sin(t * 1.4);
      }
      const sPhase = t % 1.4;
      strobeBulb.visible = sPhase < 0.06 || (sPhase > 0.14 && sPhase < 0.2);
    },
    setExplode(e) {
      explodeItems.forEach(({ obj, base, offset }) => {
        obj.position.copy(base).addScaledVector(offset, e);
      });
    }
  };
}

/* ==================== 3. COCKPIT STANDALONE 3D MODEL ==================== */
function makeGaugeTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);

  // Outer metallic bezel ring
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#64748b';
  ctx.stroke();

  if (kind === 'asi') {
    // Airspeed Indicator: white/green/yellow arcs + red Vne line + ticks + needle
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(cx, cy, 88, Math.PI * 0.72, Math.PI * 1.45); ctx.strokeStyle = '#f8fafc'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 88, Math.PI * 0.85, Math.PI * 1.72); ctx.strokeStyle = '#22c55e'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 88, Math.PI * 1.72, Math.PI * 2.12); ctx.strokeStyle = '#facc15'; ctx.stroke();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(cx + 70, cy + 40); ctx.lineTo(cx + 96, cy + 56); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const a = Math.PI * 0.7 + (i / 15) * Math.PI * 1.5;
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = i % 3 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72);
      ctx.lineTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
      ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('AIRSPEED', cx, cy + 42);
    ctx.fillText('KTS', cx, cy - 30);
    // Needle pointing to ~105 kt
    const na = Math.PI * 1.38;
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * 82, cy + Math.sin(na) * 82); ctx.stroke();
  } else if (kind === 'attitude') {
    // Artificial Horizon: sky blue top, earth brown bottom, bank ticks, orange wings
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#78350f'; ctx.fillRect(0, 128, 256, 128);
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(256, 128); ctx.stroke();
    [-40, -20, 20, 40].forEach((dy) => {
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 28, cy + dy); ctx.lineTo(cx + 28, cy + dy); ctx.stroke();
    });
    ctx.restore();
    // Orange fixed aircraft symbol
    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(cx - 56, cy); ctx.lineTo(cx - 18, cy); ctx.lineTo(cx - 18, cy + 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 56, cy); ctx.lineTo(cx + 18, cy); ctx.lineTo(cx + 18, cy + 12); ctx.stroke();
    ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'alt') {
    // Sensitive Altimeter
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i), cx + Math.cos(a) * 78, cy + Math.sin(a) * 78);
    }
    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ALT', cx, cy - 30);
    // Kollsman window
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
    ctx.fillRect(cx + 30, cy - 12, 46, 24); ctx.strokeRect(cx + 30, cy - 12, 46, 24);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace'; ctx.fillText('29.92', cx + 53, cy + 4);
    // Hands
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 42, cy - 28); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 18, cy - 78); ctx.stroke();
  } else if (kind === 'avionics') {
    // Garmin-style COM/NAV & Transponder stack
    ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, 240, 240);
    const rows = [
      { y: 18, label: 'COM 1', val: '118.400', col: '#38bdf8' },
      { y: 78, label: 'NAV 1', val: '113.80', col: '#4ade80' },
      { y: 138, label: 'GPS / MAP', val: 'RPLL → RPMB', col: '#fbbf24' },
      { y: 196, label: 'XPDR ALT', val: '1200  STBY', col: '#f87171' }
    ];
    rows.forEach((r) => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(18, r.y, 220, 48);
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.strokeRect(18, r.y, 220, 48);
      ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'left';
      ctx.fillText(r.label, 28, r.y + 18);
      ctx.fillStyle = r.col; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'right';
      ctx.fillText(r.val, 226, r.y + 39);
    });
  } else if (kind === 'cb') {
    // Circuit breaker matrix
    ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 6; col++) {
        const bx = 26 + col * 37;
        const by = 60 + r * 86;
        ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#e2e8f0'; ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = '#475569'; ctx.stroke();
        ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a'; ctx.fill();
      }
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('CIRCUIT BREAKERS', 128, 30);
  } else if (kind === 'fuel') {
    // Fuel selector dial
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 256, 256);
    ctx.beginPath(); ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#cbd5e1'; ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BOTH', cx, 52);
    ctx.fillText('LEFT', 56, cy + 8);
    ctx.fillText('RIGHT', 200, cy + 8);
    ctx.fillStyle = '#ef4444'; ctx.fillText('OFF', cx, 212);
    // Red arrow pointer toward BOTH
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(cx, 74); ctx.lineTo(cx - 18, 128); ctx.lineTo(cx + 18, 128); ctx.closePath(); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCockpitModel() {
  const root = new THREE.Group();
  root.name = 'StandaloneCockpit';
  const clickables = [];
  const explodeItems = [];
  const hotspots = [];
  const yokes = [];

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
  const glareMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.8 });
  const bolsterMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const yokeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.35 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.22 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 });
  const redKnobMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const blackKnobMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
  const blueKnobMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.3 });

  // Cockpit floor pan + center console tunnel
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 3.6), floorMat);
  floor.position.set(0, 0.07, 0);
  floor.receiveShadow = true;
  root.add(floor);

  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 1.35), glareMat);
  consoleBox.position.set(0, 0.22, 0.55);
  root.add(consoleBox);

  // Instrument Panel & Glareshield (+Z forward)
  const panelGroup = new THREE.Group();
  panelGroup.position.set(0, 1.55, 1.35);
  const mainPanel = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.18, 0.22), panelMat);
  panelGroup.add(mainPanel);
  const glare = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.14, 0.58), glareMat);
  glare.position.set(0, 0.64, 0.08);
  panelGroup.add(glare);
  root.add(panelGroup);
  recordBase(explodeItems, panelGroup, 0, 0.25, 0.65);

  // Glareshield Magnetic Compass
  const compass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.2), bezelMat);
  compass.position.set(0, 2.34, 1.32);
  root.add(tagPart(compass, 'in-attitude', clickables));
  recordBase(explodeItems, compass, 0, 0.55, 0.65);

  // Classic Flight Instruments with crisp canvas faces facing pilot (-Z)
  const addGauge = (x, y, partId, kind) => {
    const gGroup = new THREE.Group();
    gGroup.position.set(x, y, 1.22);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 24), bezelMat);
    body.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.155, 24),
      new THREE.MeshBasicMaterial({ map: makeGaugeTexture(kind) })
    );
    face.rotation.y = Math.PI; // face backward toward pilot seat (-Z)
    face.position.z = -0.044;
    gGroup.add(body, face);
    root.add(tagPart(gGroup, partId, clickables));
    recordBase(explodeItems, gGroup, 0, 0.25, 0.85);
  };
  addGauge(-1.08, 1.84, 'in-asi', 'asi');
  addGauge(-0.7, 1.84, 'in-attitude', 'attitude');
  addGauge(-0.32, 1.84, 'in-altimeter', 'alt');
  hotspots.push({ partId: 'in-asi', pos: new THREE.Vector3(-1.08, 2.02, 1.18) });
  hotspots.push({ partId: 'in-attitude', pos: new THREE.Vector3(-0.7, 2.02, 1.18) });
  hotspots.push({ partId: 'in-altimeter', pos: new THREE.Vector3(-0.32, 2.02, 1.18) });

  // COM/NAV & Transponder Avionics Stack (center) with glowing canvas screen
  const avGroup = new THREE.Group();
  avGroup.position.set(0.28, 1.58, 1.22);
  const avBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 0.1), bezelMat);
  const avFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.82),
    new THREE.MeshBasicMaterial({ map: makeGaugeTexture('avionics') })
  );
  avFace.rotation.y = Math.PI;
  avFace.position.z = -0.054;
  avGroup.add(avBox, avFace);
  root.add(tagPart(avGroup, 'in-transponder', clickables));
  recordBase(explodeItems, avGroup, 0, 0.25, 0.98);
  hotspots.push({ partId: 'in-transponder', pos: new THREE.Vector3(0.28, 1.98, 1.14) });

  // Color-coded Engine Controls: Throttle (black), Carb Heat (blue), Mixture (red)
  [
    { x: -0.08, mat: blackKnobMat, partId: 'pp-cylinders' },
    { x: 0.12, mat: blueKnobMat, partId: 'pp-cowling' },
    { x: 0.32, mat: redKnobMat, partId: 'ei-fuel-control' }
  ].forEach(({ x, mat, partId }) => {
    const lever = new THREE.Group();
    lever.position.set(x, 1.08, 1.12);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 10), railMat);
    shaft.rotation.x = Math.PI / 2;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14), mat);
    knob.rotation.x = Math.PI / 2;
    knob.position.z = -0.14;
    lever.add(shaft, knob);
    root.add(tagPart(lever, partId, clickables));
    recordBase(explodeItems, lever, 0, -0.1, 0.92);
  });

  // Circuit Breaker Panel (bottom left) with real breaker matrix canvas
  const cbGroup = new THREE.Group();
  cbGroup.position.set(-0.92, 1.12, 1.22);
  const cbBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.08), bezelMat);
  const cbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.28),
    new THREE.MeshBasicMaterial({ map: makeGaugeTexture('cb') })
  );
  cbFace.rotation.y = Math.PI;
  cbFace.position.z = -0.044;
  cbGroup.add(cbBox, cbFace);
  root.add(tagPart(cbGroup, 'el-circuit-breakers', clickables));
  recordBase(explodeItems, cbGroup, -0.35, -0.1, 0.85);
  hotspots.push({ partId: 'el-circuit-breakers', pos: new THREE.Vector3(-0.92, 1.28, 1.12) });

  // Master & Avionics Switches (bright red dual rockers)
  const masterSw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), redKnobMat);
  masterSw.position.set(-1.38, 1.14, 1.21);
  root.add(tagPart(masterSw, 'el-master-switch', clickables));
  recordBase(explodeItems, masterSw, -0.6, 0, 0.85);
  hotspots.push({ partId: 'el-master-switch', pos: new THREE.Vector3(-1.38, 1.3, 1.14) });

  // Fuel Selector Valve (center console floor with BOTH/LEFT/RIGHT/OFF dial)
  const fuelGroup = new THREE.Group();
  fuelGroup.position.set(0, 0.38, 0.55);
  const fuelCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.08, 24), bezelMat);
  const fuelFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.19, 24),
    new THREE.MeshBasicMaterial({ map: makeGaugeTexture('fuel') })
  );
  fuelFace.rotation.x = -Math.PI / 2;
  fuelFace.position.y = 0.044;
  fuelGroup.add(fuelCyl, fuelFace);
  root.add(tagPart(fuelGroup, 'fl-selector', clickables));
  recordBase(explodeItems, fuelGroup, 0, 0.55, 0.2);
  hotspots.push({ partId: 'fl-selector', pos: new THREE.Vector3(0, 0.52, 0.55) });

  // Dual Control Yokes (animated subtle roll)
  [-0.78, 0.78].forEach((x) => {
    const yokeGroup = new THREE.Group();
    yokeGroup.position.set(x, 1.28, 0.82);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.62, 12), railMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.25;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.085, 0.085), yokeMat);
    const gL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.085), yokeMat);
    gL.position.set(-0.26, 0.1, 0);
    const gR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.085), yokeMat);
    gR.position.set(0.26, 0.1, 0);
    yokeGroup.add(shaft, bar, gL, gR);
    root.add(tagPart(yokeGroup, 'cb-windshield', clickables));
    recordBase(explodeItems, yokeGroup, 0, 0, -0.35);
    yokes.push(yokeGroup);
  });

  // Rudder Toe Pedals / Brake Master Cylinders
  [-0.95, -0.55, 0.55, 0.95].forEach((x) => {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.06), railMat);
    pedal.rotation.x = -0.3;
    pedal.position.set(x, 0.45, 1.22);
    root.add(tagPart(pedal, 'hy-master-cyl', clickables));
    recordBase(explodeItems, pedal, 0, -0.1, 0.45);
  });
  hotspots.push({ partId: 'hy-master-cyl', pos: new THREE.Vector3(-0.75, 0.62, 1.2) });

  // Contoured Crew Seats with Headrests, Locking Rails & Shoulder Harnesses
  [-0.82, 0.82].forEach((x, idx) => {
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.85), railMat);
    r1.position.set(x - 0.26, 0.18, -0.35);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.85), railMat);
    r2.position.set(x + 0.26, 0.18, -0.35);
    root.add(tagPart(r1, 'cb-seat-rails', clickables));
    root.add(tagPart(r2, 'cb-seat-rails', clickables));

    const seat = new THREE.Group();
    seat.position.set(x, 0.45, -0.45);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.88), seatMat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.04, 0.2), seatMat);
    back.position.set(0, 0.55, -0.38);
    back.rotation.x = -0.15;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.18), bolsterMat);
    headrest.position.set(0, 1.18, -0.47);
    headrest.rotation.x = -0.1;
    seat.add(cushion, back, headrest);
    root.add(tagPart(seat, 'cb-seat-rails', clickables));
    recordBase(explodeItems, seat, x * 0.4, 0.45, -0.65);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.94, 0.06), beltMat);
    belt.position.set(x - 0.16, 0.98, -0.64);
    belt.rotation.x = -0.15;
    root.add(tagPart(belt, 'cb-seatbelts', clickables));
    recordBase(explodeItems, belt, x * 0.4, 0.72, -0.85);

    if (idx === 0) hotspots.push({ partId: 'cb-seat-rails', pos: new THREE.Vector3(-0.82, 0.42, 0.1) });
    if (idx === 1) hotspots.push({ partId: 'cb-seatbelts', pos: new THREE.Vector3(0.68, 1.18, -0.56) });
  });

  return {
    root,
    clickables,
    hotspots,
    defaultCamera: { pos: new THREE.Vector3(-3.6, 2.85, -3.9), target: new THREE.Vector3(0, 1.15, 0.55) },
    update(dt, t, propSpinning) {
      if (propSpinning) {
        const roll = Math.sin(t * 1.4) * 0.12;
        yokes.forEach((y) => (y.rotation.z = roll));
      }
    },
    setExplode(e) {
      explodeItems.forEach(({ obj, base, offset }) => {
        obj.position.copy(base).addScaledVector(offset, e * 2.2);
      });
    }
  };
}
