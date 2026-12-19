/**
 * Cessna3DViewer — Interactive Three.js 3D Viewer for Cessna 172 Skyhawk
 * Loads `assets/models/cessna172.glb` and enriches it with:
 *  - Procedural missing external parts (pitot tube, fuel vent, static port,
 *    nav/strobe/landing/beacon lights, COM/NAV & ELT antennas, exhaust pipes, tie-down ring)
 *  - Procedural internal cutaway assemblies (Lycoming engine & cylinders, firewall,
 *    24V battery, integral wing fuel tanks, instrument panel, hydraulic brake lines)
 *  - Interactive X-Ray / Cutaway mode, Exploded View slider, Lighting animations,
 *    Auto-Rotate, Propeller Spin, Camera Presets, Raycast Picking & 3D Challenge mode.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createEngineModel, createLandingGearModel, createCockpitModel, createWingModel } from './sub-models.js';

const DEFAULT_MODEL_URL = './assets/models/cessna172.glb';
const WING_MODEL_URL = './assets/models/wing_ni_dave.glb';
const ENGINE_MODEL_URL = './assets/models/engine_ni_dave.glb';
const LANDING_GEAR_MODEL_URL = './assets/models/landing_gear_ni_dave.glb';
const COCKPIT_MODEL_URL = './assets/models/cock_ni_dave.glb';

window.Cessna3DViewer = (function () {
  let state = {
    activeModel: 'whole', // 'whole' | 'engine' | 'gear' | 'cockpit'
    preset: 'iso',
    hotspotsVisible: false,
    showAllPins: false,
    gridVisible: false,
    propSpinning: true,
    autoRotate: false,
    xrayMode: false,
    lightsOn: true,
    explodeAmount: 0, // 0..1
    activePartId: null,
    selectedCategoryFilter: 'all',
    challengeActive: false,
    challengeTargetId: null,
    onSelectPart: null,
    onChallengeAnswer: null,
    onModelChange: null,
    modelLoaded: false,
    isLoading: false
  };

  let scene, camera, renderer, controls, pmrem;
  let modelRoot = null;
  let modelBounds = null;
  let modelSize = new THREE.Vector3();
  let modelNodes = {};
  let propellerNode = null;
  let propSpinPivot = null;
  let propBlurDisc = null;
  let propRpm = 0; // 0..1 smooth spool-up / coast-down inertia
  let gridHelper = null;
  let hangarGroup = null;
  let beaconMesh = null;
  let beaconRing = null;
  let pointerArrowGroup = null;
  let activeTrackedMesh = null;
  let activeFallbackWorldPos = null;

  // Groups for procedural missing parts & internal cutaway assemblies
  let externalDetailsGroup = null;
  let internalPartsGroup = null;
  let clickableProcedural = []; // Mesh[] with userData.partId
  let subModels = {}; // { engine, gear, cockpit }
  let engineGlbLoaded = false;
  let engineGlbLoading = false;
  let gearGlbLoaded = false;
  let gearGlbLoading = false;
  let cockpitGlbLoaded = false;
  let cockpitGlbLoading = false;
  let wingGlbLoaded = false;
  let wingGlbLoading = false;

  // Animated lights & H-O-4 engine references
  let navRedMesh, navGreenMesh, strobeLeftMesh, strobeRightMesh, tailBeaconMesh, landingLightMeshes = [];
  let tailBeaconLight, landingSpotLight;
  let engineCrankshaft = null;
  let engineCamshaft = null;
  let enginePistons = []; // Array<{ mesh, side, phase }>

  // Original positions for Exploded View
  const basePositions = new Map();
  let wholeExplodeItems = []; // Array<{ node, base, offset }>
  const bodyOriginalMaterials = new Map();

  // Camera smooth lerp state
  let camAnim = null;

  // Raycaster & hover tooltip
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  let hotspotItems = [];
  const originalMaterials = []; // Array<{ mesh, material, clones }>
  let highlightedObj = null;
  let selectionBoxHelper = null;

  // Performance: reusable scratch math objects (zero GC pressure in render loop)
  const _tmpBox = new THREE.Box3();
  const _tmpCenter = new THREE.Vector3();
  const _tmpProj = new THREE.Vector3();

  // Performance: demand-driven rendering, tab/view pausing & throttled hover raycasting
  let isPaused = true; // starts paused until user opens 3D Explorer tab
  let isPageHidden = document.hidden;
  let needsRender = true;
  let rafId = null;
  let isDragging = false;
  let pendingHoverEvent = null;
  let hoverRafPending = false;
  let activeBoundsDirty = true;

  function markDirty(updateShadow = false) {
    needsRender = true;
    if (updateShadow && renderer) {
      renderer.shadowMap.needsUpdate = true;
    }
    if (updateShadow) {
      activeBoundsDirty = true;
    }
    scheduleFrame();
  }

  function setPaused(paused) {
    isPaused = !!paused;
    if (!isPaused && !isPageHidden) {
      clock.getDelta(); // prevent huge dt jump after pausing
      markDirty(true);
    } else if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function hasContinuousAnimation() {
    if (state.autoRotate) return true;
    if (camAnim) return true;
    if (beaconRing && beaconRing.visible) return true;
    if (state.lightsOn && (state.activeModel === 'whole' || state.activeModel === 'wing')) return true;
    if (state.propSpinning || propRpm > 0.002) {
      if (state.activeModel === 'whole' && (propSpinPivot || state.xrayMode || state.explodeAmount > 0.05)) return true;
      if (state.activeModel !== 'whole' && subModels[state.activeModel]) return true;
    }
    return false;
  }

  function scheduleFrame() {
    if (isPaused || isPageHidden || rafId !== null) return;
    rafId = requestAnimationFrame(animate);
  }

  function disposeObjectTree(rootObj) {
    if (!rootObj) return;
    const geometries = new Set();
    const materials = new Set();
    rootObj.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
        else materials.add(obj.material);
      }
    });
    materials.forEach((mat) => {
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap', 'alphaMap'].forEach((k) => {
        if (mat[k] && typeof mat[k].dispose === 'function') mat[k].dispose();
      });
      if (typeof mat.dispose === 'function') mat.dispose();
    });
    geometries.forEach((geo) => {
      if (typeof geo.dispose === 'function') geo.dispose();
    });
  }

  function freezeStaticTree(group) {
    if (!group) return;
    group.updateMatrixWorld(true);
    group.traverse((obj) => {
      if (!obj.isLight) obj.matrixAutoUpdate = false;
    });
  }

  const els = {};

  function init(options = {}) {
    state.onSelectPart = typeof options.onSelectPart === 'function' ? options.onSelectPart : null;
    state.onChallengeAnswer = typeof options.onChallengeAnswer === 'function' ? options.onChallengeAnswer : null;
    state.onModelChange = typeof options.onModelChange === 'function' ? options.onModelChange : null;

    els.stage = document.getElementById('cessna-3d-stage');
    els.hotspotLayer = document.getElementById('hotspot-layer');
    els.tooltip = document.getElementById('viewer-hover-tooltip');
    els.loadingOverlay = document.getElementById('model-loading-overlay');
    els.loadingText = document.getElementById('model-loading-text');
    els.loadingBar = document.getElementById('model-loading-bar');
    els.hudModel = document.getElementById('hud-model-name');
    els.hudPreset = document.getElementById('hud-camera-preset');
    els.hudPart = document.getElementById('hud-active-part');
    els.fileStatus = document.getElementById('glb-file-status');
    els.toggleHotspots = document.getElementById('toggle-hotspots');
    els.toggleAllPins = document.getElementById('toggle-all-pins');
    els.toggleGrid = document.getElementById('toggle-wireframe');
    els.toggleProp = document.getElementById('toggle-prop');
    els.toggleXray = document.getElementById('toggle-xray');
    els.toggleLights = document.getElementById('toggle-lights');
    els.toggleAutoRotate = document.getElementById('toggle-autorotate');
    els.explodeSlider = document.getElementById('explode-slider');
    els.explodeLabel = document.getElementById('explode-value');
    els.resetCam = document.getElementById('btn-reset-cam');
    els.fileInput = document.getElementById('glb-file-input');

    if (!els.stage) return;

    setupThree();
    // Build separate standalone 3D models for Wing, Engine, Landing Gear, and Cockpit
    subModels.wing = createWingModel();
    subModels.engine = createEngineModel();
    subModels.gear = createLandingGearModel();
    subModels.cockpit = createCockpitModel();
    Object.values(subModels).forEach((sm) => {
      sm.root.visible = false;
      scene.add(sm.root);
    });
    bindControls();
    document.addEventListener('visibilitychange', () => {
      isPageHidden = document.hidden;
      if (!isPageHidden && !isPaused) {
        clock.getDelta();
        markDirty(false);
      } else if (isPageHidden && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    });
    loadModel(DEFAULT_MODEL_URL, 'Cessna 172');
    // Render one initial frame when ready; continuous loop resumes on entering 3D Explorer tab
    const explorerEl = document.getElementById('view-explorer');
    isPaused = explorerEl ? explorerEl.classList.contains('hidden') : false;
    markDirty(true);
  }

  function setupThree() {
    scene = new THREE.Scene();

    const width = els.stage.clientWidth || 800;
    const height = els.stage.clientHeight || 520;

    camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 220);
    camera.position.set(-8.5, 4.2, 8.8);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // re-render shadows only when geometry/lights actually change
    renderer.shadowMap.needsUpdate = true;

    renderer.domElement.className = 'w-full h-full block outline-none cursor-grab active:cursor-grabbing';
    renderer.domElement.style.touchAction = 'none';
    els.stage.insertBefore(renderer.domElement, els.stage.firstChild);

    pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    envScene.dispose();
    pmrem.dispose();
    pmrem = null;

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x334155, 1.2);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(10, 16, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 45;
    const d = 9;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 1.4);
    rimLight.position.set(-10, 6, -12);
    scene.add(rimLight);

    // Soft front-low fill light so undersides (landing gear, pitot, exhaust, pedals) are crisp
    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.95);
    fillLight.position.set(-4, 2.5, 12);
    scene.add(fillLight);

    // Moody dark GTA V–style hangar atmospheric depth
    scene.fog = new THREE.FogExp2(0x0b0f13, 0.022);
    scene.background = new THREE.Color(0x0c1116);

    // Blueprint grid (hidden while inside the dark 3D Hangar; toggle with Grid button)
    gridHelper = new THREE.GridHelper(24, 24, 0x4ade80, 0x1f5c39);
    gridHelper.position.y = 0.01;
    gridHelper.material.opacity = 0.35;
    gridHelper.material.transparent = true;
    gridHelper.visible = false;
    gridHelper.matrixAutoUpdate = false;
    gridHelper.updateMatrix();
    scene.add(gridHelper);
    state.gridVisible = false;
    if (els.toggleGrid) {
      setToggleStyle(els.toggleGrid, false, 'Grid: OFF');
    }

    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(15, 48),
      new THREE.ShadowMaterial({ opacity: 0.52 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    shadowPlane.receiveShadow = true;
    shadowPlane.matrixAutoUpdate = false;
    shadowPlane.updateMatrix();
    scene.add(shadowPlane);

    // Build moody GTA V–style Dark Concrete & Fluorescent Hangar
    buildAviationHangar();

    // Active part 3D beacon marker + glowing floating pointer arrow
    beaconMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    beaconMesh.visible = false;
    scene.add(beaconMesh);

    beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.34, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    );
    beaconRing.visible = false;
    scene.add(beaconRing);

    // 3D Pointer Arrow pointing straight at the selected part
    pointerArrowGroup = new THREE.Group();
    pointerArrowGroup.visible = false;
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.3
    });
    const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.38, 16), arrowMat);
    arrowCone.rotation.x = Math.PI; // tip points straight down
    arrowCone.position.y = 0.22;
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 12), arrowMat);
    arrowShaft.position.y = 0.68;
    pointerArrowGroup.add(arrowCone, arrowShaft);
    scene.add(pointerArrowGroup);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.6;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.autoRotate = state.autoRotate;
    controls.autoRotateSpeed = 1.2;
    controls.target.set(0, 1.0, 0);
    controls.update();

    controls.addEventListener('start', () => {
      camAnim = null;
      markDirty(false);
    });
    controls.addEventListener('change', () => {
      markDirty(false);
    });

    // Double-click resets camera smoothly
    renderer.domElement.addEventListener('dblclick', () => applyPreset('iso'));

    // Hover tooltip & raycast picking (rAF-throttled and skipped during orbit drag)
    renderer.domElement.addEventListener('pointerdown', (e) => {
      isDragging = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (els.tooltip) els.tooltip.classList.add('hidden');
    });

    function runHoverRaycast() {
      hoverRafPending = false;
      const e = pendingHoverEvent;
      pendingHoverEvent = null;
      if (!e || isDragging || isPaused || isPageHidden || !els.tooltip) return;
      const activeSub = state.activeModel !== 'whole' ? subModels[state.activeModel] : null;
      if (!activeSub && !modelRoot) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const targets = activeSub
        ? activeSub.clickables
        : state.xrayMode
        ? clickableProcedural
        : [...clickableProcedural, modelRoot];
      const hits = raycaster.intersectObjects(targets, true);

      if (hits.length > 0) {
        const picked = resolvePickedPart(hits[0].object);
        if (picked && !state.challengeActive) {
          renderer.domElement.style.cursor = 'pointer';
          els.tooltip.textContent = `${picked.part.name} • ${picked.category.ata}`;
          els.tooltip.style.left = `${e.clientX - rect.left + 12}px`;
          els.tooltip.style.top = `${e.clientY - rect.top - 10}px`;
          els.tooltip.classList.remove('hidden');
          return;
        }
      }
      renderer.domElement.style.cursor = 'grab';
      els.tooltip.classList.add('hidden');
    }

    renderer.domElement.addEventListener('pointermove', (e) => {
      if (!els.tooltip || isDragging || isPaused) return;
      pendingHoverEvent = e;
      if (!hoverRafPending) {
        hoverRafPending = true;
        requestAnimationFrame(runHoverRaycast);
      }
    });

    renderer.domElement.addEventListener('pointerleave', () => {
      isDragging = false;
      pendingHoverEvent = null;
      if (els.tooltip) els.tooltip.classList.add('hidden');
    });

    renderer.domElement.addEventListener('pointercancel', () => {
      isDragging = false;
      pendingHoverEvent = null;
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
      isDragging = false;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      const activeSub = state.activeModel !== 'whole' ? subModels[state.activeModel] : null;
      if (dist > 6 || (!modelRoot && !activeSub)) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const targets = activeSub
        ? activeSub.clickables
        : [...clickableProcedural, modelRoot];
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        const picked = resolvePickedPart(hits[0].object);
        if (picked) {
          handlePartClick(picked.part.id, hits[0].object);
        }
      }
    });

    const ro = new ResizeObserver(() => handleResize());
    ro.observe(els.stage);
    window.addEventListener('resize', handleResize);
  }

  /**
   * GTA V–Style Dark Industrial Concrete & Fluorescent Aviation Hangar
   * Features a glossy dark-concrete epoxy floor with crisp zebra & centerline
   * stripes, dark ribbed steel ceiling beams, rows of glowing cool-white
   * fluorescent light tubes with real overhead PointLights, concrete block walls,
   * far-wall vertical grille slats, red "NO ENTRY" disc, and glowing green EXIT sign.
   */
  function buildAviationHangar() {
    hangarGroup = new THREE.Group();
    hangarGroup.name = 'DarkGTAVHangar';

    const W = 28; // hangar width (X)
    const D = 30; // hangar depth (Z)
    const H = 7.4; // ceiling height (Y)

    // 1. Glossy reflective dark-concrete epoxy hangar floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x3b424c,
      roughness: 0.24,
      metalness: 0.32
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W + 6, D + 6), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    hangarGroup.add(floor);

    // Crisp painted white lane markings + zebra parking bars (just like the reference)
    const whitePaint = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.72 });
    const darkStripe = new THREE.MeshBasicMaterial({ color: 0x161b22, transparent: true, opacity: 0.8 });
    const yellowPaint = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 });

    // Center white/dark guide strip
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, D - 2), whitePaint);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(0, 0.002, 0);
    hangarGroup.add(centerLine);

    // Zebra bay hash stripes along right & left lanes (shared geometries)
    const zebraRGeo = new THREE.PlaneGeometry(4.2, 0.78);
    const zebraLGeo = new THREE.PlaneGeometry(4.2, 0.14);
    for (let z = -D / 2 + 2.5; z <= D / 2 - 2.5; z += 1.9) {
      const zBarR = new THREE.Mesh(zebraRGeo, darkStripe);
      zBarR.rotation.x = -Math.PI / 2;
      zBarR.position.set(3.2, 0.002, z);
      hangarGroup.add(zBarR);

      const zBarL = new THREE.Mesh(zebraLGeo, whitePaint);
      zBarL.rotation.x = -Math.PI / 2;
      zBarL.position.set(-3.2, 0.002, z);
      hangarGroup.add(zBarL);
    }

    // Subtle yellow aircraft stop T-line under nose wheel
    const stopBar = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.18), yellowPaint);
    stopBar.rotation.x = -Math.PI / 2;
    stopBar.position.set(0, 0.0025, 3.15);
    hangarGroup.add(stopBar);

    // 2. Dark concrete block & ribbed steel walls (FrontSide inward-facing so orbiting outside never blocks!)
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1f252b,
      roughness: 0.82,
      metalness: 0.25,
      side: THREE.FrontSide
    });
    const blockBandMat = new THREE.MeshStandardMaterial({ color: 0x2d333b, roughness: 0.9, metalness: 0.1 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x181c21, roughness: 0.55, metalness: 0.65 });

    // Back wall (-Z)
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
    backWall.position.set(0, H / 2, -D / 2);
    hangarGroup.add(backWall);

    // Far back vertical security grille slats with faint cool light leaking behind
    const backGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 4, 2.5),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.18 })
    );
    backGlow.position.set(0, 2.0, -D / 2 + 0.05);
    hangarGroup.add(backGlow);

    const slatGeo = new THREE.BoxGeometry(0.12, 2.7, 0.18);
    for (let sx = -W / 2 + 2.2; sx <= W / 2 - 2.2; sx += 0.95) {
      const slat = new THREE.Mesh(slatGeo, steelMat);
      slat.position.set(sx, 2.0, -D / 2 + 0.12);
      hangarGroup.add(slat);
    }

    // Left wall (-X, faces +X inward)
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-W / 2, H / 2, 0);
    hangarGroup.add(leftWall);

    const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, D), blockBandMat);
    leftCurb.position.set(-W / 2 + 0.16, 0.92, 0);
    hangarGroup.add(leftCurb);

    // Right wall (+X, faces -X inward)
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(W / 2, H / 2, 0);
    hangarGroup.add(rightWall);

    const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.85, D), blockBandMat);
    rightCurb.position.set(W / 2 - 0.16, 0.92, 0);
    hangarGroup.add(rightCurb);

    // Vertical structural steel mesh posts along right wall (shared geometry)
    const postGeo = new THREE.BoxGeometry(0.24, H, 0.24);
    for (let pz = -D / 2 + 2; pz <= D / 2 - 2; pz += 3.2) {
      const postR = new THREE.Mesh(postGeo, steelMat);
      postR.position.set(W / 2 - 0.14, H / 2, pz);
      hangarGroup.add(postR);

      const postL = new THREE.Mesh(postGeo, steelMat);
      postL.position.set(-W / 2 + 0.14, H / 2, pz);
      hangarGroup.add(postL);
    }

    // 3. Dark ribbed steel ceiling beams + rows of glowing cool-white fluorescent tubes!
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x15191e,
      roughness: 0.78,
      metalness: 0.45,
      side: THREE.BackSide // downward-facing only: invisible when camera is above on Top preset!
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilingMat);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;
    hangarGroup.add(ceiling);

    const tubeMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
    const tubeHaloMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.28 });

    // Crossbeams every 3.6 units (shared geometries across all fluorescent bays)
    const beamGeo = new THREE.BoxGeometry(W, 0.36, 0.34);
    const housingGeo = new THREE.BoxGeometry(3.4, 0.09, 0.18);
    const tubeGeo = new THREE.BoxGeometry(3.2, 0.07, 0.11);
    const haloGeo = new THREE.BoxGeometry(3.5, 0.02, 0.42);
    for (let z = -D / 2 + 2.4; z <= D / 2 - 2.4; z += 3.6) {
      const beam = new THREE.Mesh(beamGeo, steelMat);
      beam.position.set(0, H - 0.18, z);
      hangarGroup.add(beam);

      // 3 glowing fluorescent tube fixtures across each bay row
      [-8.0, 0.0, 8.0].forEach((lx) => {
        const housing = new THREE.Mesh(housingGeo, steelMat);
        housing.position.set(lx, H - 0.4, z);
        hangarGroup.add(housing);

        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        tube.position.set(lx, H - 0.44, z);
        hangarGroup.add(tube);

        const halo = new THREE.Mesh(haloGeo, tubeHaloMat);
        halo.position.set(lx, H - 0.47, z);
        hangarGroup.add(halo);
      });
    }

    // 4 real overhead cool-white hangar PointLights for dramatic GTA V illumination pools
    [[-6, 6], [6, 6], [-6, -5], [6, -5]].forEach(([px, pz]) => {
      const pt = new THREE.PointLight(0xe0f2fe, 14, 24, 1.4);
      pt.position.set(px, H - 0.85, pz);
      hangarGroup.add(pt);
    });

    // 4. Iconic subtle hanging hangar signs (like reference: red No-Entry disc + glowing green EXIT)
    const noEntryGroup = new THREE.Group();
    noEntryGroup.position.set(-3.1, H - 1.1, -6.2);
    const redDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24),
      new THREE.MeshBasicMaterial({ color: 0xb91c1c })
    );
    redDisc.rotation.x = Math.PI / 2;
    const whiteBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.12, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    noEntryGroup.add(redDisc, whiteBar);
    hangarGroup.add(noEntryGroup);

    // Glowing green EXIT sign near back center beam
    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.34, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    exitSign.position.set(1.2, H - 1.0, -D / 2 + 1.8);
    hangarGroup.add(exitSign);

    freezeStaticTree(hangarGroup);
    scene.add(hangarGroup);
  }

  function resolvePickedPart(obj) {
    let cur = obj;
    while (cur) {
      if (cur.userData && cur.userData.partId) {
        return findPartById(cur.userData.partId);
      }
      if (cur.name && ['Propeller-1', 'wheel 1-3', 'wheel 2-1', 'wheel 2-2', 'cessna 172-1'].includes(cur.name)) {
        const map = {
          'Propeller-1': 'pr-spinner',
          'wheel 1-3': 'lg-nose-strut',
          'wheel 2-1': 'lg-wheels-tires',
          'wheel 2-2': 'hy-caliper',
          'cessna 172-1': 'af-cabin-frame'
        };
        return findPartById(map[cur.name]);
      }
      cur = cur.parent;
    }
    return null;
  }

  function handlePartClick(partId, clickedMesh = null) {
    if (state.challengeActive && state.onChallengeAnswer) {
      state.onChallengeAnswer(partId);
      return;
    }
    focusPart(partId, clickedMesh);
    if (state.onSelectPart) state.onSelectPart(partId);
  }

  function handleResize() {
    if (!els.stage || !renderer || !camera) return;
    const width = els.stage.clientWidth;
    const height = els.stage.clientHeight;
    if (width < 10 || height < 10) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    markDirty(false);
  }

  function setToggleStyle(btn, on, label) {
    if (!btn) return;
    btn.textContent = label;
    btn.className = on
      ? 'px-2.5 py-1 rounded-md text-xs font-semibold bg-amt-600 text-white border border-amt-700 transition-colors'
      : 'px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors';
  }

  function bindControls() {
    document.querySelectorAll('#model-switcher .model-switch-btn').forEach((btn) => {
      btn.addEventListener('click', () => setActiveModel(btn.dataset.model));
    });

    document.querySelectorAll('#camera-presets .preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    if (els.toggleHotspots) {
      setToggleStyle(els.toggleHotspots, state.hotspotsVisible, `Pins: ${state.hotspotsVisible ? 'ON' : 'OFF'}`);
      if (els.hotspotLayer) els.hotspotLayer.classList.toggle('hidden', !state.hotspotsVisible);
      els.toggleHotspots.addEventListener('click', () => {
        state.hotspotsVisible = !state.hotspotsVisible;
        setToggleStyle(els.toggleHotspots, state.hotspotsVisible, `Pins: ${state.hotspotsVisible ? 'ON' : 'OFF'}`);
        if (els.hotspotLayer) els.hotspotLayer.classList.toggle('hidden', !state.hotspotsVisible);
        if (state.hotspotsVisible) updateHotspotPositions(true);
      });
    }

    if (els.toggleAllPins) {
      els.toggleAllPins.addEventListener('click', () => {
        state.showAllPins = !state.showAllPins;
        setToggleStyle(els.toggleAllPins, state.showAllPins, state.showAllPins ? 'All 48 Pins' : 'Key Pins');
        buildHotspots();
      });
    }

    if (els.toggleGrid) {
      els.toggleGrid.addEventListener('click', () => {
        state.gridVisible = !state.gridVisible;
        setToggleStyle(els.toggleGrid, state.gridVisible, `Grid: ${state.gridVisible ? 'ON' : 'OFF'}`);
        if (gridHelper) gridHelper.visible = state.gridVisible;
        if (hangarGroup) hangarGroup.visible = !state.gridVisible;
        scene.background = state.gridVisible ? null : new THREE.Color(0x0c1116);
        if (scene.fog) scene.fog.density = state.gridVisible ? 0 : 0.022;
        if (els.stage) {
          els.stage.classList.toggle('blueprint-grid', state.gridVisible);
          els.stage.classList.toggle('hangar-bg', !state.gridVisible);
        }
        markDirty(false);
      });
    }

    if (els.toggleProp) {
      els.toggleProp.classList.toggle('prop-btn-spinning', state.propSpinning);
      els.toggleProp.addEventListener('click', () => {
        state.propSpinning = !state.propSpinning;
        setToggleStyle(els.toggleProp, state.propSpinning, `Prop: ${state.propSpinning ? 'ON' : 'OFF'}`);
        els.toggleProp.classList.toggle('prop-btn-spinning', state.propSpinning);
        markDirty(false);
      });
    }

    if (els.toggleXray) {
      els.toggleXray.addEventListener('click', () => {
        setXrayMode(!state.xrayMode);
      });
    }

    if (els.toggleLights) {
      els.toggleLights.addEventListener('click', () => {
        state.lightsOn = !state.lightsOn;
        setToggleStyle(els.toggleLights, state.lightsOn, `Lights: ${state.lightsOn ? 'ON' : 'OFF'}`);
        updateLightsVisibility();
        markDirty(false);
      });
    }

    if (els.toggleAutoRotate) {
      els.toggleAutoRotate.addEventListener('click', () => {
        state.autoRotate = !state.autoRotate;
        if (controls) controls.autoRotate = state.autoRotate;
        setToggleStyle(els.toggleAutoRotate, state.autoRotate, `Spin: ${state.autoRotate ? 'ON' : 'OFF'}`);
        markDirty(false);
      });
    }

    if (els.explodeSlider) {
      els.explodeSlider.addEventListener('input', (e) => {
        setExplodeAmount(Number(e.target.value) / 100);
      });
    }

    if (els.resetCam) {
      els.resetCam.addEventListener('click', () => {
        setExplodeAmount(0);
        if (els.explodeSlider) els.explodeSlider.value = '0';
        if (state.activeModel !== 'whole' && subModels[state.activeModel]) {
          const cam = subModels[state.activeModel].defaultCamera;
          animateCamera(cam.pos, cam.target);
        } else {
          applyPreset('iso');
        }
      });
    }

    if (els.fileInput) {
      els.fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        loadModel(URL.createObjectURL(file), file.name);
      });
    }
  }

  function setXrayMode(enabled) {
    state.xrayMode = !!enabled;
    setToggleStyle(els.toggleXray, state.xrayMode, `X-Ray: ${state.xrayMode ? 'ON' : 'OFF'}`);

    // Make outer airframe translucent so internal engine, battery, fuel tanks, and interior pop
    const xrayTarget = modelNodes['cessna 172-1'] || modelNodes['Cessna_Exterior'];
    if (xrayTarget) {
      xrayTarget.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (!bodyOriginalMaterials.has(mat)) {
            bodyOriginalMaterials.set(mat, {
              transparent: mat.transparent,
              opacity: mat.opacity,
              depthWrite: mat.depthWrite
            });
          }
          if (state.xrayMode) {
            mat.transparent = true;
            mat.opacity = 0.22;
            mat.depthWrite = false;
          } else {
            const orig = bodyOriginalMaterials.get(mat);
            mat.transparent = orig.transparent;
            mat.opacity = orig.opacity;
            mat.depthWrite = orig.depthWrite;
          }
          mat.needsUpdate = true;
        });
      });
    }

    if (internalPartsGroup) {
      internalPartsGroup.visible = state.xrayMode || state.explodeAmount > 0.05;
    }
    markDirty(true);
  }

  function computeLocalOffset(obj, worldOffsetVec) {
    if (!obj || !obj.parent) return worldOffsetVec.clone();
    obj.parent.updateMatrixWorld(true);
    const currentWorld = new THREE.Vector3();
    obj.getWorldPosition(currentWorld);
    const targetWorld = currentWorld.clone().add(worldOffsetVec);
    const targetLocal = obj.parent.worldToLocal(targetWorld);
    return targetLocal.sub(obj.position);
  }

  function setActiveModel(mode) {
    if (!['whole', 'wing', 'engine', 'gear', 'cockpit'].includes(mode)) return;
    state.activeModel = mode;

    // Update switcher button styling
    document.querySelectorAll('#model-switcher .model-switch-btn').forEach((btn) => {
      const active = btn.dataset.model === mode;
      btn.className = active
        ? 'model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-sky-300 text-slate-950 shadow-sm'
        : 'model-switch-btn px-3 py-1 rounded-lg text-xs font-bold bg-white/10 text-white hover:bg-white/20';
    });

    // Show selected 3D model, hide others
    if (modelRoot) modelRoot.visible = mode === 'whole';
    Object.entries(subModels).forEach(([key, sm]) => {
      sm.root.visible = key === mode;
      sm.setExplode(key === mode ? state.explodeAmount : 0);
    });
    if (mode === 'whole') {
      applyWholePlaneExplode(state.explodeAmount);
    }

    if (beaconMesh) beaconMesh.visible = false;
    if (beaconRing) beaconRing.visible = false;
    if (pointerArrowGroup) pointerArrowGroup.visible = false;
    activeTrackedMesh = null;
    activeFallbackWorldPos = null;
    clearHighlight();

    const labels = {
      whole: 'CESSNA 172',
      wing: 'WING',
      engine: 'ENGINE',
      gear: 'LANDING GEAR',
      cockpit: 'COCKPIT'
    };
    if (els.hudModel) els.hudModel.textContent = labels[mode];

    // Wing tab uses our rich multi-part interactive Wing model (spars, ribs, fuel tank, flap, aileron, strut, pitot, lights)
    if (mode === 'wing' && subModels.wing) {
      const cam = subModels.wing.defaultCamera;
      animateCamera(cam.pos, cam.target);
      buildHotspots();
      if (els.fileStatus) {
        els.fileStatus.textContent = `Wing (${subModels.wing.hotspots.length} interactive parts & definitions)`;
        els.fileStatus.classList.remove('hidden');
      }
      if (state.onModelChange) state.onModelChange(mode);
      return;
    }

    // Lazy-load the real 60 MB SolidWorks H-O-4 engine GLB the first time Engine tab is clicked
    if (mode === 'engine' && !engineGlbLoaded && !engineGlbLoading) {
      loadEngineGlb(ENGINE_MODEL_URL);
      if (state.onModelChange) state.onModelChange(mode);
      return;
    }

    // Lazy-load the real 2.94 MB SolidWorks Landing Gear GLB the first time Landing Gear tab is clicked
    if (mode === 'gear' && !gearGlbLoaded && !gearGlbLoading) {
      loadLandingGearGlb(LANDING_GEAR_MODEL_URL);
      if (state.onModelChange) state.onModelChange(mode);
      return;
    }

    // Lazy-load the real Cockpit Audio Panel GLB the first time Cockpit tab is clicked
    if (mode === 'cockpit' && !cockpitGlbLoaded && !cockpitGlbLoading) {
      loadCockpitGlb(COCKPIT_MODEL_URL);
      if (state.onModelChange) state.onModelChange(mode);
      return;
    }

    if (mode === 'whole') {
      applyPreset('iso');
    } else if (subModels[mode]) {
      const cam = subModels[mode].defaultCamera;
      animateCamera(cam.pos, cam.target);
    }

    buildHotspots();
    markDirty(true);
    if (state.onModelChange) state.onModelChange(mode);
  }

  function mapEngineNodeToPartId(name) {
    if (!name) return null;
    const n = name.toLowerCase();
    if (n.includes('crankshaft')) return 'ei-crankshaft';
    if (n.includes('camshaft')) return 'ei-camshaft';
    if (n.includes('cylinder')) return 'ei-cylinder';
    if (n.includes('piston head')) return 'ei-piston-head';
    if (n.includes('piston_rod') || n.includes('piston pin') || n.includes('piston_pin')) return 'ei-piston-pin';
    if (n.includes('engine valve')) return 'ei-valves';
    if (n.includes('push_rods') || n.includes('pushrods')) return 'ei-pushrods';
    if (n.includes('rocker')) return 'ei-rocker-arm';
    if (n.includes('magneto_teardown')) return 'ei-magneto';
    if (n.includes('cable_magneto')) return 'ei-ignition-cables';
    if (n.includes('fuel_pump')) return 'ei-fuel-pump';
    if (n.includes('fuel_control_valve')) return 'ei-fuel-control';
    if (n.includes('gearcover')) return 'ei-gear-cover';
    if (n.includes('exhaust_muffeler') || n.includes('exhaust')) return 'ei-exhaust-muffler';
    if (n.includes('propeller')) return 'pr-blades';
    if (n.includes('alternator')) return 'el-alternator';
    if (n.includes('body')) return 'pp-cylinders';
    return null;
  }

  function loadWingGlb(url) {
    wingGlbLoading = true;
    showLoading(true, 'Loading Wing...', 5);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (subModels.wing && subModels.wing.root) {
          scene.remove(subModels.wing.root);
        }

        const raw = gltf.scene;
        // Rotate span (Z in raw GLB) onto X so the wing stretches cleanly left-to-right
        const orient = new THREE.Group();
        orient.rotation.y = Math.PI / 2;
        orient.add(raw);
        orient.updateMatrixWorld(true);

        const rawBox = new THREE.Box3().setFromObject(orient);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
        const scale = 8.8 / maxDim;

        const root = new THREE.Group();
        root.name = 'WingNiDaveRoot';
        orient.scale.setScalar(scale);
        orient.position.set(
          -rawCenter.x * scale,
          -rawBox.min.y * scale + 1.5,
          -rawCenter.z * scale
        );
        root.add(orient);
        scene.add(root);
        root.updateMatrixWorld(true);

        const normBox = new THREE.Box3().setFromObject(root);
        const normSize = normBox.getSize(new THREE.Vector3());
        const normCenter = normBox.getCenter(new THREE.Vector3());

        const clickables = [];
        raw.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material) obj.material.envMapIntensity = 1.2;
          obj.userData.partId = 'wg-leading-edge';
          clickables.push(obj);
        });

        // Map key Cessna 172 wing parts across the normalized airfoil bounding box
        const wPos = (fx, fy, fz) => new THREE.Vector3(
          normBox.min.x + fx * normSize.x,
          normBox.min.y + fy * normSize.y,
          normBox.min.z + fz * normSize.z
        );

        const hotspots = [
          { partId: 'wg-leading-edge', pos: wPos(0.42, 0.85, 0.92) },
          { partId: 'fl-wing-tank', pos: wPos(0.24, 0.92, 0.50) },
          { partId: 'wg-flap', pos: wPos(0.25, 0.72, 0.12) },
          { partId: 'wg-aileron', pos: wPos(0.76, 0.72, 0.12) },
          { partId: 'wg-strut', pos: wPos(0.46, 0.08, 0.55) },
          { partId: 'fl-vent', pos: wPos(0.20, 0.08, 0.52) },
          { partId: 'lt-pitot', pos: wPos(0.56, 0.08, 0.78) },
          { partId: 'lt-landing', pos: wPos(0.32, 0.55, 0.96) },
          { partId: 'lt-nav-strobe', pos: wPos(0.98, 0.62, 0.55) }
        ];

        subModels.wing = {
          root,
          clickables,
          hotspots,
          defaultCamera: {
            pos: new THREE.Vector3(normCenter.x - 4.2, normCenter.y + 3.4, normCenter.z + 6.8),
            target: normCenter.clone()
          },
          update() {},
          setExplode(e) {
            // Subtle elevation preview on explode
            root.position.y = e * 0.8;
          }
        };

        root.visible = state.activeModel === 'wing';
        wingGlbLoaded = true;
        wingGlbLoading = false;
        showLoading(false);

        if (state.activeModel === 'wing') {
          const cam = subModels.wing.defaultCamera;
          animateCamera(cam.pos, cam.target, true);
          buildHotspots();
          if (els.fileStatus) {
            els.fileStatus.textContent = `Loaded Wing (${hotspots.length} labeled part definitions)`;
            els.fileStatus.classList.remove('hidden');
          }
        }
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          showLoading(true, `Loading Wing... ${pct}%`, pct);
        } else {
          const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
          showLoading(true, `Loading Wing... (${mb} MB)`, 60);
        }
      },
      (err) => {
        wingGlbLoading = false;
        console.error('[Cessna3DViewer] Failed to load wing_ni_dave.glb:', err);
        showLoading(false);
      }
    );
  }

  function mapCockpitNodeToPartId(name) {
    if (!name) return null;
    const n = name.toLowerCase();
    if (n.includes('outer knob') || n.includes('inner knob')) return 'el-master-switch';
    if (n.includes('com') || n.includes('nav') || n.includes('adf') || n.includes('dme') || n.includes('tel')) return 'in-transponder';
    if (n.includes('pilot') || n.includes('coplt') || n.includes('spkr') || n.includes('pa') || n.includes('aux')) return 'el-circuit-breakers';
    if (n.includes('dysplay') || n.includes('backup')) return 'in-attitude';
    return 'in-transponder';
  }

  function loadCockpitGlb(url) {
    cockpitGlbLoading = true;
    showLoading(true, 'Loading Cockpit...', 5);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        // Guard against empty SolidWorks/STEP exports (0 primitives / 0 bytes geometry)
        let meshCount = 0;
        gltf.scene.traverse((obj) => { if (obj.isMesh) meshCount += 1; });
        if (meshCount === 0) {
          console.warn('[Cessna3DViewer] cock_ni_dave.glb contains 0 meshes (empty export). Keeping interactive 3D Cockpit model.');
          cockpitGlbLoaded = true;
          cockpitGlbLoading = false;
          showLoading(false);
          if (state.activeModel === 'cockpit' && subModels.cockpit) {
            subModels.cockpit.root.visible = true;
            const cam = subModels.cockpit.defaultCamera;
            animateCamera(cam.pos, cam.target, true);
            buildHotspots();
            if (els.fileStatus) {
              els.fileStatus.textContent = 'Interactive 3D Cockpit active (re-export cock_ni_dave.glb with geometry)';
              els.fileStatus.classList.remove('hidden');
            }
          }
          return;
        }

        if (subModels.cockpit && subModels.cockpit.root) {
          scene.remove(subModels.cockpit.root);
        }

        const raw = gltf.scene;
        // Rotate horizontal panel so it stands cleanly facing the viewer (+Z)
        const orient = new THREE.Group();
        orient.add(raw);
        orient.updateMatrixWorld(true);

        const rawBox = new THREE.Box3().setFromObject(orient);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
        const scale = 5.6 / maxDim;

        const root = new THREE.Group();
        root.name = 'CockpitAudioPanelRoot';
        orient.scale.setScalar(scale);
        orient.position.set(
          -rawCenter.x * scale,
          -rawBox.min.y * scale + 0.65,
          -rawCenter.z * scale
        );
        root.add(orient);
        scene.add(root);
        root.updateMatrixWorld(true);

        const normBox = new THREE.Box3().setFromObject(root);
        const normCenter = normBox.getCenter(new THREE.Vector3());

        // Crisp dark avionics PBR materials since the STEP export contains 0 embedded materials
        const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.42 });
        const knobOuterMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
        const knobInnerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
        const btnComMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.45, roughness: 0.35 });
        const btnNavMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.45, roughness: 0.35 });
        const btnUtilMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.35 });
        const btnBackupMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.5, roughness: 0.3 });

        const clickables = [];
        const explodeItems = [];
        const hotspotMap = new Map();

        raw.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.castShadow = true;
          obj.receiveShadow = true;

          const name = (obj.name || obj.parent?.name || '').toLowerCase();
          if (name.includes('audio panel')) obj.material = chassisMat;
          else if (name.includes('outer knob')) obj.material = knobOuterMat;
          else if (name.includes('inner knob')) obj.material = knobInnerMat;
          else if (name.includes('com')) obj.material = btnComMat;
          else if (name.includes('nav') || name.includes('adf') || nIsUtil(name)) obj.material = name.includes('nav') || name.includes('adf') || name.includes('dme') ? btnNavMat : btnUtilMat;
          else if (name.includes('dysplay') || name.includes('backup')) obj.material = btnBackupMat;
          else obj.material = btnUtilMat;

          const partId = mapCockpitNodeToPartId(obj.name || obj.parent?.name);
          if (partId) {
            obj.userData.partId = partId;
            clickables.push(obj);

            const mBox = new THREE.Box3().setFromObject(obj);
            const mCenter = mBox.getCenter(new THREE.Vector3());
            if (!hotspotMap.has(partId)) {
              hotspotMap.set(partId, { partId, pos: mCenter.clone() });
            }

            // Pop buttons & knobs cleanly forward off the chassis during Exploded View
            if (!name.includes('audio panel')) {
              const offset = name.includes('inner knob')
                ? new THREE.Vector3(0, 0, 1.8)
                : name.includes('outer knob')
                ? new THREE.Vector3(0, 0, 1.1)
                : new THREE.Vector3(0, 0, 1.25);
              explodeItems.push({
                obj,
                base: obj.position.clone(),
                offset: offset.multiplyScalar(1 / scale)
              });
            }
          }
        });

        function nIsUtil(s) {
          return s.includes('pilot') || s.includes('coplt') || s.includes('spkr') || s.includes('pa') || s.includes('aux') || s.includes('tel') || s.includes('play') || s.includes('man sq') || s.includes('hi sens') || s.includes('mute') || s.includes('dme');
        }

        subModels.cockpit = {
          root,
          clickables,
          hotspots: Array.from(hotspotMap.values()),
          defaultCamera: {
            pos: new THREE.Vector3(normCenter.x - 1.8, normCenter.y + 0.6, normCenter.z + 6.8),
            target: normCenter.clone()
          },
          update() {},
          setExplode(e) {
            explodeItems.forEach(({ obj, base, offset }) => {
              obj.position.copy(base).addScaledVector(offset, e);
            });
          }
        };

        root.visible = state.activeModel === 'cockpit';
        cockpitGlbLoaded = true;
        cockpitGlbLoading = false;
        showLoading(false);

        if (state.activeModel === 'cockpit') {
          const cam = subModels.cockpit.defaultCamera;
          animateCamera(cam.pos, cam.target, true);
          buildHotspots();
          if (els.fileStatus) {
            els.fileStatus.textContent = `Loaded Cockpit (${clickables.length} interactive controls)`;
            els.fileStatus.classList.remove('hidden');
          }
        }
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          showLoading(true, `Loading Cockpit... ${pct}%`, pct);
        }
      },
      (err) => {
        cockpitGlbLoading = false;
        console.error('[Cessna3DViewer] Failed to load cock_ni_dave.glb:', err);
        showLoading(false);
        buildHotspots();
      }
    );
  }

  function mapGearNodeToPartId(name) {
    if (!name) return null;
    const n = name.toLowerCase();
    if (n.includes('shock absorber 1')) return 'lg-nose-strut';
    if (n.includes('shock absorber 3')) return 'lg-shimmy-damper';
    if (n.includes('shock absorber 2')) return 'hy-lines';
    if (n.includes('front wheel connection')) return 'lg-main-spring';
    if (n.includes('rim')) return 'hy-disc';
    if (n.includes('wheel')) return 'lg-wheels-tires';
    return null;
  }

  function loadLandingGearGlb(url) {
    gearGlbLoading = true;
    showLoading(true, 'Loading Landing Gear...', 5);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (subModels.gear && subModels.gear.root) {
          scene.remove(subModels.gear.root);
        }

        const raw = gltf.scene;
        raw.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(raw);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
        const scale = 4.8 / maxDim;

        const root = new THREE.Group();
        root.name = 'LandingGearNiDaveRoot';
        raw.scale.setScalar(scale);
        raw.position.set(
          -rawCenter.x * scale,
          -rawBox.min.y * scale,
          -rawCenter.z * scale
        );
        root.add(raw);
        scene.add(root);
        root.updateMatrixWorld(true);

        const normBox = new THREE.Box3().setFromObject(root);
        const normCenter = normBox.getCenter(new THREE.Vector3());

        const clickables = [];
        const explodeItems = [];
        const hotspotMap = new Map();

        // Custom clean explode offsets per named SolidWorks node (wide separation for clear inspection)
        const explodeOffsetMap = {
          'shock absorber 1': new THREE.Vector3(0, 2.2, 0),
          'shock absorber 3': new THREE.Vector3(0, 1.15, 0),
          'shock absorber 2': new THREE.Vector3(0, 0.3, 0),
          'front wheel connection': new THREE.Vector3(0, -0.5, 1.1),
          'rim': new THREE.Vector3(-2.0, -0.45, 0),
          'wheel': new THREE.Vector3(2.0, -0.45, 0)
        };

        raw.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) obj.material.envMapIntensity = 1.15;

            let partId = null;
            let matchedKey = null;
            let cur = obj;
            while (cur && cur !== raw) {
              const lower = (cur.name || '').toLowerCase();
              const mapped = mapGearNodeToPartId(cur.name);
              if (mapped) {
                partId = mapped;
                matchedKey = Object.keys(explodeOffsetMap).find((k) => lower.includes(k)) || null;
                break;
              }
              cur = cur.parent;
            }

            if (partId) {
              obj.userData.partId = partId;
              clickables.push(obj);

              const mBox = new THREE.Box3().setFromObject(obj);
              const mCenter = mBox.getCenter(new THREE.Vector3());
              if (!hotspotMap.has(partId)) {
                hotspotMap.set(partId, { partId, pos: mCenter.clone() });
              }

              const worldOffset = (matchedKey && explodeOffsetMap[matchedKey])
                ? explodeOffsetMap[matchedKey].clone()
                : mCenter.clone().sub(normCenter).normalize().multiplyScalar(0.8);

              // Convert true world-space direction into the mesh parent's rotated local space
              explodeItems.push({
                obj,
                base: obj.position.clone(),
                offset: computeLocalOffset(obj, worldOffset)
              });
            }
          }
        });

        // Add missing Cessna 172 tricycle landing gear & hydraulic brake parts around landing_gear_ni_dave.glb
        const addMissingGearPart = (mesh, partId, worldPos, worldExplode) => {
          mesh.position.copy(worldPos);
          mesh.userData.partId = partId;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          root.add(mesh);
          clickables.push(mesh);
          if (!hotspotMap.has(partId)) {
            hotspotMap.set(partId, { partId, pos: worldPos.clone() });
          }
          explodeItems.push({
            obj: mesh,
            base: mesh.position.clone(),
            offset: worldExplode.clone()
          });
        };

        const gearLegMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.35 });
        const tireRubberMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
        const wheelRimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
        const brakeRotorMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.28 });
        const brakeCalMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.3 });
        const hydLineMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.35 });

        // Nose Shimmy Dampener with chrome end-caps across steering strut
        const shimmy = new THREE.Group();
        const shimmyBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.85, 16), brakeCalMat);
        shimmyBody.rotation.z = Math.PI / 2;
        shimmy.add(shimmyBody);
        [-0.44, 0.44].forEach((sx) => {
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.08, 12), wheelRimMat);
          cap.rotation.z = Math.PI / 2;
          cap.position.x = sx;
          shimmy.add(cap);
        });
        shimmy.traverse((c) => { if (c.isMesh) { c.userData.partId = 'lg-shimmy-damper'; c.castShadow = true; clickables.push(c); } });
        addMissingGearPart(shimmy, 'lg-shimmy-damper', new THREE.Vector3(0.28, 1.55, 0.42), new THREE.Vector3(1.1, 0.35, 1.15));

        // Brake Master Cylinders with twin fluid reservoirs & toe-pedal bar
        const masterCyl = new THREE.Group();
        const mcBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.22), brakeRotorMat);
        masterCyl.add(mcBar);
        [-0.48, 0.48].forEach((mx) => {
          const res = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 14), brakeCalMat);
          res.position.set(mx, 0.18, 0.05);
          masterCyl.add(res);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), wheelRimMat);
          cap.position.set(mx, 0.4, 0.05);
          masterCyl.add(cap);
        });
        masterCyl.traverse((c) => { if (c.isMesh) { c.userData.partId = 'hy-master-cyl'; c.castShadow = true; clickables.push(c); } });
        addMissingGearPart(masterCyl, 'hy-master-cyl', new THREE.Vector3(0, 3.65, -0.75), new THREE.Vector3(0, 1.45, -0.6));

        // Left & Right Spring-Steel Main Gear Legs + Main Wheels + Brake Discs + Calipers + Hydraulic Lines
        const mainZ = -2.45;
        [-1, 1].forEach((side) => {
          const legCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.72, 2.75, mainZ),
            new THREE.Vector3(side * 1.65, 1.65, mainZ),
            new THREE.Vector3(side * 2.55, 0.68, mainZ)
          ]);
          const legMesh = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 20, 0.11, 12, false), gearLegMat);
          legMesh.userData.partId = 'lg-main-spring';
          legMesh.castShadow = true;
          root.add(legMesh);
          clickables.push(legMesh);
          explodeItems.push({ obj: legMesh, base: legMesh.position.clone(), offset: new THREE.Vector3(side * 0.55, 0.4, -0.8) });
          if (side === -1 && !hotspotMap.has('lg-main-spring')) {
            hotspotMap.set('lg-main-spring', { partId: 'lg-main-spring', pos: new THREE.Vector3(-1.65, 1.75, mainZ) });
          }

          const lineCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.68, 2.78, mainZ + 0.12),
            new THREE.Vector3(side * 1.58, 1.7, mainZ + 0.14),
            new THREE.Vector3(side * 2.48, 0.75, mainZ + 0.14)
          ]);
          const lineMesh = new THREE.Mesh(new THREE.TubeGeometry(lineCurve, 20, 0.032, 8, false), hydLineMat);
          lineMesh.userData.partId = 'hy-lines';
          root.add(lineMesh);
          clickables.push(lineMesh);
          explodeItems.push({ obj: lineMesh, base: lineMesh.position.clone(), offset: new THREE.Vector3(side * 0.75, 0.7, -0.4) });
          if (side === 1 && !hotspotMap.has('hy-lines')) {
            hotspotMap.set('hy-lines', { partId: 'hy-lines', pos: new THREE.Vector3(1.62, 1.85, mainZ + 0.2) });
          }

          // Main Wheel & Tire
          const mwGroup = new THREE.Group();
          const tire = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.20, 18, 32), tireRubberMat);
          tire.rotation.y = Math.PI / 2;
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.26, 20), wheelRimMat);
          rim.rotation.z = Math.PI / 2;
          mwGroup.add(tire, rim);
          mwGroup.traverse((c) => { if (c.isMesh) { c.userData.partId = 'lg-wheels-tires'; c.castShadow = true; clickables.push(c); } });
          addMissingGearPart(mwGroup, 'lg-wheels-tires', new THREE.Vector3(side * 2.8, 0.72, mainZ), new THREE.Vector3(side * 2.1, -0.1, -1.1));

          // Steel Brake Rotor Disc
          const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.05, 24), brakeRotorMat);
          rotor.rotation.z = Math.PI / 2;
          addMissingGearPart(rotor, 'hy-disc', new THREE.Vector3(side * 2.54, 0.72, mainZ), new THREE.Vector3(side * 1.4, -0.1, -1.1));

          // Red Brake Caliper
          const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.30, 0.30), brakeCalMat);
          addMissingGearPart(caliper, 'hy-caliper', new THREE.Vector3(side * 2.5, 0.88, mainZ + 0.22), new THREE.Vector3(side * 1.25, 0.55, -0.35));
        });

        // Pull camera slightly back to frame the full tricycle gear + main legs
        const fullBox = new THREE.Box3().setFromObject(root);
        const fullCenter = fullBox.getCenter(new THREE.Vector3());

        subModels.gear = {
          root,
          clickables,
          hotspots: Array.from(hotspotMap.values()),
          defaultCamera: {
            pos: new THREE.Vector3(fullCenter.x - 6.8, fullCenter.y + 2.8, fullCenter.z + 7.2),
            target: fullCenter.clone()
          },
          update() {},
          setExplode(e) {
            explodeItems.forEach(({ obj, base, offset }) => {
              obj.position.copy(base).addScaledVector(offset, e);
            });
          }
        };

        root.visible = state.activeModel === 'gear';
        gearGlbLoaded = true;
        gearGlbLoading = false;
        showLoading(false);

        if (state.activeModel === 'gear') {
          const cam = subModels.gear.defaultCamera;
          animateCamera(cam.pos, cam.target, true);
          buildHotspots();
          if (els.fileStatus) {
            els.fileStatus.textContent = `Loaded Landing Gear (${clickables.length} interactive meshes)`;
            els.fileStatus.classList.remove('hidden');
          }
        }
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          showLoading(true, `Loading Landing Gear... ${pct}%`, pct);
        } else {
          const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
          showLoading(true, `Loading Landing Gear... (${mb} MB)`, 60);
        }
      },
      (err) => {
        gearGlbLoading = false;
        console.error('[Cessna3DViewer] Failed to load landing_gear_ni_dave.glb:', err);
        showLoading(false);
        buildHotspots();
      }
    );
  }

  function loadEngineGlb(url) {
    engineGlbLoading = true;
    showLoading(true, 'Loading Engine...', 5);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        // Hide procedural engine fallback & replace with real SolidWorks H-O-4 engine
        if (subModels.engine && subModels.engine.root) {
          scene.remove(subModels.engine.root);
        }

        const raw = gltf.scene;
        // Tilt the vertically-opposed SolidWorks export into a true flat horizontal BOXER (H-O-4):
        //  - Z rotation -90deg: cylinders flat left/right (+/-X), camshaft on top (+Y), exhaust muffler underneath (-Y)
        //  - Y rotation 180deg: propeller faces forward (+Z) matching the Whole Plane
        const orientGroup = new THREE.Group();
        orientGroup.rotation.y = Math.PI;
        const tiltGroup = new THREE.Group();
        tiltGroup.rotation.z = -Math.PI / 2;
        tiltGroup.add(raw);
        orientGroup.add(tiltGroup);

        orientGroup.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(orientGroup);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
        const scale = 6.8 / maxDim;

        const root = new THREE.Group();
        root.name = 'EngineNiDaveRoot';
        orientGroup.scale.setScalar(scale);
        orientGroup.position.set(
          -rawCenter.x * scale,
          -rawBox.min.y * scale + 0.25,
          -rawCenter.z * scale
        );
        root.add(orientGroup);
        scene.add(root);
        root.updateMatrixWorld(true);

        const normBox = new THREE.Box3().setFromObject(root);
        const normCenter = normBox.getCenter(new THREE.Vector3());

        const clickables = [];
        const explodeItems = [];
        const hotspotMap = new Map(); // one clean pin per unique partId

        raw.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) obj.material.envMapIntensity = 1.15;

            // Resolve partId from mesh name or ancestor node name
            let partId = null;
            let cur = obj;
            while (cur && cur !== raw) {
              const mapped = mapEngineNodeToPartId(cur.name);
              if (mapped) {
                partId = mapped;
                break;
              }
              cur = cur.parent;
            }
            if (partId) {
              obj.userData.partId = partId;
              clickables.push(obj);

              const mBox = new THREE.Box3().setFromObject(obj);
              const mCenter = mBox.getCenter(new THREE.Vector3());
              if (!hotspotMap.has(partId)) {
                hotspotMap.set(partId, { partId, pos: mCenter.clone() });
              }

              // True world-space radial explode offset converted accurately into parent local space
              const dir = mCenter.clone().sub(normCenter);
              if (dir.lengthSq() < 0.001) dir.set(0, 1, 0);
              const worldOffset = dir.normalize().multiplyScalar(2.35);
              explodeItems.push({
                obj,
                base: obj.position.clone(),
                offset: computeLocalOffset(obj, worldOffset)
              });
            }
          }
        });

        // Add missing Engine accessory parts right onto the real SolidWorks H-O-4 engine
        const addMissingEngPart = (mesh, partId, worldPos, worldExplode) => {
          mesh.position.copy(worldPos);
          mesh.userData.partId = partId;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          root.add(mesh);
          clickables.push(mesh);
          if (!hotspotMap.has(partId)) {
            hotspotMap.set(partId, { partId, pos: worldPos.clone() });
          }
          explodeItems.push({
            obj: mesh,
            base: mesh.position.clone(),
            offset: worldExplode.clone()
          });
        };

        const fwPlate = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 2.3, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.22, transparent: true, opacity: 0.45 })
        );
        addMissingEngPart(fwPlate, 'af-firewall', new THREE.Vector3(normCenter.x, normCenter.y, normBox.min.z - 0.35), new THREE.Vector3(0, 0, -2.0));

        const oilCooler = new THREE.Group();
        const ocCore = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.72, 0.36),
          new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.28 })
        );
        oilCooler.add(ocCore);
        const finMatOc = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });
        for (let fy = -0.26; fy <= 0.26; fy += 0.13) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.03, 0.42), finMatOc);
          fin.position.y = fy;
          oilCooler.add(fin);
        }
        oilCooler.traverse((c) => { if (c.isMesh) { c.userData.partId = 'pp-oil-cooler'; c.castShadow = true; clickables.push(c); } });
        addMissingEngPart(oilCooler, 'pp-oil-cooler', new THREE.Vector3(normCenter.x + 1.35, normCenter.y + 0.3, normBox.min.z + 0.4), new THREE.Vector3(1.8, 0.6, -0.5));

        const batteryBox = new THREE.Group();
        const batCase = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.62, 0.72),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.25, roughness: 0.4 })
        );
        const batLid = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.1, 0.76),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
        );
        batLid.position.y = 0.31;
        const posPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        posPost.position.set(0.18, 0.4, 0.16);
        const negPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        negPost.position.set(-0.18, 0.4, 0.16);
        batteryBox.add(batCase, batLid, posPost, negPost);
        batteryBox.traverse((c) => { if (c.isMesh) { c.userData.partId = 'el-battery'; c.castShadow = true; clickables.push(c); } });
        addMissingEngPart(batteryBox, 'el-battery', new THREE.Vector3(normCenter.x - 1.25, normCenter.y - 0.1, normBox.min.z - 0.1), new THREE.Vector3(-1.8, -0.2, -1.2));

        const airIntake = new THREE.Group();
        const intakeDuct = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.38, 0.55, 16),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.45, roughness: 0.4 })
        );
        intakeDuct.rotation.x = Math.PI / 2;
        const intakeRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.34, 0.04, 10, 20),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
        );
        intakeRing.position.z = 0.26;
        airIntake.add(intakeDuct, intakeRing);
        airIntake.traverse((c) => { if (c.isMesh) { c.userData.partId = 'pp-cowling'; c.castShadow = true; clickables.push(c); } });
        addMissingEngPart(airIntake, 'pp-cowling', new THREE.Vector3(normCenter.x, normCenter.y - 0.75, normBox.max.z - 0.55), new THREE.Vector3(0, -1.5, 1.3));

        const altBelt = new THREE.Group();
        const beltLoop = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.048, 12, 28),
          new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
        );
        const pulleyWheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.1, 18),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 })
        );
        pulleyWheel.rotation.x = Math.PI / 2;
        pulleyWheel.position.set(0.28, 0, 0);
        altBelt.add(beltLoop, pulleyWheel);
        altBelt.traverse((c) => { if (c.isMesh) { c.userData.partId = 'pr-alternator-belt'; c.castShadow = true; clickables.push(c); } });
        addMissingEngPart(altBelt, 'pr-alternator-belt', new THREE.Vector3(normCenter.x + 0.48, normCenter.y - 0.25, normBox.max.z - 0.85), new THREE.Vector3(0.9, -0.5, 1.8));

        const hotspots = Array.from(hotspotMap.values());
        subModels.engine = {
          root,
          clickables,
          hotspots,
          defaultCamera: {
            pos: new THREE.Vector3(normCenter.x - 5.2, normCenter.y + 3.0, normCenter.z + 5.8),
            target: normCenter.clone()
          },
          update() {},
          setExplode(e) {
            explodeItems.forEach(({ obj, base, offset }) => {
              obj.position.copy(base).addScaledVector(offset, e);
            });
          }
        };

        root.visible = state.activeModel === 'engine';
        engineGlbLoaded = true;
        engineGlbLoading = false;
        showLoading(false);

        if (state.activeModel === 'engine') {
          const cam = subModels.engine.defaultCamera;
          animateCamera(cam.pos, cam.target, true);
          buildHotspots();
          if (els.fileStatus) {
            els.fileStatus.textContent = `Loaded Engine (${clickables.length} interactive meshes)`;
            els.fileStatus.classList.remove('hidden');
          }
        }
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          showLoading(true, `Loading Engine... ${pct}%`, pct);
        } else {
          const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
          showLoading(true, `Loading Engine... (${mb} MB)`, 60);
        }
      },
      (err) => {
        engineGlbLoading = false;
        console.error('[Cessna3DViewer] Failed to load engine_ni_dave.glb:', err);
        showLoading(false);
        buildHotspots();
      }
    );
  }

  function findModelNode(name) {
    if (!name) return null;
    if (modelNodes[name]) return modelNodes[name];
    const noDot = name.replace(/\./g, '');
    if (modelNodes[noDot]) return modelNodes[noDot];
    const under = name.replace(/\./g, '_');
    if (modelNodes[under]) return modelNodes[under];
    return null;
  }

  function mapCessna172NodeToPartId(name) {
    if (!name) return null;
    // Strip dots so matching works whether GLTFLoader preserves or sanitizes '.' in Sketchfab names
    const cleanName = name.replace(/\./g, '');
    const exact = {
      'Cessna_Exterior_Body_MAT_0': 'af-cabin-frame',
      'Cessna_Exterior_Glass_MAT_0': 'cb-windshield',
      'Cessna_Exterior_Body_MAT_0001': 'pr-blades',
      'Cessna_Exterior_Body_MAT_0002': 'wg-leading-edge',
      'Cessna_Exterior_Body_MAT_0003': 'wg-strut',
      'Cessna_Exterior_Body_MAT_0004': 'wg-leading-edge',
      'Cessna_Exterior_Body_MAT_0005': 'wg-strut',
      'Cessna_Exterior_Body_MAT_0006': 'af-cabin-frame',
      'Cessna_Exterior_Body_MAT_0007': 'af-tailcone',
      'Cessna_Exterior_Body_MAT_0008': 'em-rudder',
      'Cessna_Exterior_Body_MAT_0009': 'lt-nav-strobe',
      'Cessna_Exterior_Body_MAT_0010': 'em-hstab',
      'Cessna_Exterior_Body_MAT_0011': 'em-hstab',
      'Cessna_Exterior_Body_MAT_0012': 'em-elevator',
      'Cessna_Exterior_Body_MAT_0013': 'em-elevator',
      'Cessna_Exterior_Body_MAT_0014': 'wg-aileron',
      'Cessna_Exterior_Body_MAT_0015': 'wg-aileron',
      'Cessna_Exterior_Body_MAT_0016': 'wg-flap',
      'Cessna_Exterior_Body_MAT_0017': 'wg-flap',
      'Cessna_Exterior_Body_MAT_0018': 'af-tailcone',
      'Cessna_Exterior_Body_MAT_0019': 'lg-nose-strut',
      'Cessna_Exterior_Body_MAT_0020': 'lg-main-spring',
      'Cessna_Exterior_Body_MAT_0021': 'lg-wheels-tires',
      'Cessna_Exterior_Body_MAT_0022': 'lg-wheels-tires',
      'Cessna_Exterior_Body_MAT_0023': 'lg-wheels-tires',
      'Cessna_Exterior_Body_MAT_0024': 'pr-spinner',
      'Cessna_Exterior_Body_MAT_0025': 'lt-nav-strobe',
      'Cessna_Exterior_Body_MAT_0026': 'lt-nav-strobe'
    };
    if (exact[cleanName]) return exact[cleanName];
    // Match child mesh nodes like Cessna_Exterior_Body_MAT_0001_Body_MAT_0 (longest key first)
    const keys = Object.keys(exact).sort((a, b) => b.length - a.length);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (cleanName.startsWith(k + '_')) return exact[k];
    }
    const n = name.toLowerCase();
    if (n.includes('seatbelt')) return 'cb-seatbelts';
    if (n.includes('seat')) return 'cb-seat-rails';
    if (n.includes('steering')) return 'in-attitude';
    if (n.includes('meter')) return 'in-asi';
    if (n.includes('display')) return 'in-transponder';
    if (n.includes('switch') || n.includes('button')) return 'el-master-switch';
    if (n.includes('paddle')) return 'em-rudder';
    if (n.includes('glasspart')) return 'cb-windshield';
    if (n.includes('interior')) return 'af-cabin-frame';
    return null;
  }

  function applyWholePlaneExplode(e) {
    if (wholeExplodeItems.length > 0) {
      for (let i = 0; i < wholeExplodeItems.length; i++) {
        const { node, base, offset } = wholeExplodeItems[i];
        node.position.copy(base).addScaledVector(offset, e);
      }
    } else {
      const applyOffset = (node, dx, dy, dz) => {
        if (!node || !basePositions.has(node)) return;
        const b = basePositions.get(node);
        node.position.set(b.x + dx * e, b.y + dy * e, b.z + dz * e);
      };
      applyOffset(propSpinPivot || modelNodes['Propeller-1'], 0, 0, 3.0);
      applyOffset(modelNodes['wheel 1-3'], 0, -1.5, 1.35);
      applyOffset(modelNodes['wheel 2-1'], 2.4, -1.5, -0.3);
      applyOffset(modelNodes['wheel 2-2'], -2.4, -1.5, -0.3);
    }

    if (internalPartsGroup) {
      internalPartsGroup.visible = state.xrayMode || e > 0.05;
      internalPartsGroup.position.set(0, e * 2.4, 0);
    }
    if (externalDetailsGroup) {
      externalDetailsGroup.position.set(0, e * 0.85, 0);
    }
  }

  function setExplodeAmount(amount) {
    state.explodeAmount = Math.max(0, Math.min(1, amount));
    if (els.explodeLabel) {
      els.explodeLabel.textContent = `${Math.round(state.explodeAmount * 100)}%`;
    }

    if (state.activeModel !== 'whole' && subModels[state.activeModel]) {
      subModels[state.activeModel].setExplode(state.explodeAmount);
      markDirty(true);
      return;
    }

    applyWholePlaneExplode(state.explodeAmount);
    markDirty(true);
  }

  function updateLightsVisibility() {
    const on = state.lightsOn;
    [navRedMesh, navGreenMesh, strobeLeftMesh, strobeRightMesh, tailBeaconMesh, ...landingLightMeshes].forEach((m) => {
      if (m) m.visible = on;
    });
    if (tailBeaconLight) tailBeaconLight.intensity = on ? 1.8 : 0;
    if (landingSpotLight) landingSpotLight.intensity = on ? 2.5 : 0;
  }

  function loadModel(url, displayName = 'Cessna 172') {
    if (state.isLoading) return;
    state.isLoading = true;
    showLoading(true, `Loading ${displayName}...`, 5);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (modelRoot) {
          scene.remove(modelRoot);
          disposeObjectTree(modelRoot);
          modelRoot = null;
        }
        clearHighlight();
        modelNodes = {};
        basePositions.clear();
        wholeExplodeItems = [];
        bodyOriginalMaterials.clear();
        clickableProcedural = [];
        landingLightMeshes = [];
        propellerNode = null;
        propSpinPivot = null;
        propBlurDisc = null;
        propRpm = state.propSpinning ? 0.25 : 0;

        const raw = gltf.scene;
        const rawBox = new THREE.Box3().setFromObject(raw);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
        const scale = 10 / maxDim;

        modelRoot = new THREE.Group();
        modelRoot.name = 'Cessna172Root';

        raw.scale.setScalar(scale);
        raw.position.set(
          -rawCenter.x * scale,
          -rawBox.min.y * scale,
          -rawCenter.z * scale
        );

        raw.traverse((obj) => {
          if (obj.name) modelNodes[obj.name] = obj;
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => { m.envMapIntensity = 1.15; });
            }
            const pid = mapCessna172NodeToPartId(obj.name);
            if (pid) obj.userData.partId = pid;
          }
        });

        modelRoot.add(raw);
        scene.add(modelRoot);

        modelRoot.updateMatrixWorld(true);
        modelBounds = new THREE.Box3().setFromObject(modelRoot);
        modelBounds.getSize(modelSize);

        // Propeller spin pivot (supports sanitized GLTFLoader names for cessna172.glb + legacy cessna_whole_body.glb)
        const c172Blades = findModelNode('Cessna_Exterior_Body_MAT_0.001');
        const c172Spinner = findModelNode('Cessna_Exterior_Body_MAT_0.024');
        if (c172Blades) {
          setupPropellerSpin(c172Blades, c172Spinner ? [c172Spinner] : []);
          console.info('[Cessna3DViewer] Propeller pivot ready:', c172Blades.name, c172Spinner ? c172Spinner.name : '(no spinner)');
        } else if (modelNodes['Propeller-1']) {
          setupPropellerSpin(modelNodes['Propeller-1']);
        } else {
          console.warn('[Cessna3DViewer] Propeller node not found:', Object.keys(modelNodes).filter((k) => k.includes('001') || k.toLowerCase().includes('prop')));
        }

        // Save world-space Exploded View offsets for cessna172.glb sub-assemblies
        if (modelNodes['Cessna_Exterior']) {
          const explodeMap = [
            [propSpinPivot, 0, 0, 2.8],
            [findModelNode('Cessna_Exterior_Glass_MAT_0'), 0, 1.35, 0.45],
            [findModelNode('Cessna_Exterior_Body_MAT_0.002'), 2.4, 0.85, 0],
            [findModelNode('Cessna_Exterior_Body_MAT_0.003'), 1.65, -0.55, 0.15],
            [findModelNode('Cessna_Exterior_Body_MAT_0.004'), -2.4, 0.85, 0],
            [findModelNode('Cessna_Exterior_Body_MAT_0.005'), -1.65, -0.55, 0.15],
            [findModelNode('Cessna_Exterior_Body_MAT_0.007'), 0, 0.2, -1.6],
            [findModelNode('Cessna_Exterior_Body_MAT_0.008'), 0, 1.4, -2.5],
            [findModelNode('Cessna_Exterior_Body_MAT_0.009'), 0, 2.2, -2.5],
            [findModelNode('Cessna_Exterior_Body_MAT_0.010'), 1.3, 0.2, -2.0],
            [findModelNode('Cessna_Exterior_Body_MAT_0.011'), -1.3, 0.2, -2.0],
            [findModelNode('Cessna_Exterior_Body_MAT_0.012'), -1.3, 0.2, -2.9],
            [findModelNode('Cessna_Exterior_Body_MAT_0.013'), 1.3, 0.2, -2.9],
            [findModelNode('Cessna_Exterior_Body_MAT_0.014'), 2.8, 0.65, -1.2],
            [findModelNode('Cessna_Exterior_Body_MAT_0.015'), -2.8, 0.65, -1.2],
            [findModelNode('Cessna_Exterior_Body_MAT_0.016'), 1.45, 0.55, -1.25],
            [findModelNode('Cessna_Exterior_Body_MAT_0.017'), -1.45, 0.55, -1.25],
            [findModelNode('Cessna_Exterior_Body_MAT_0.018'), 0, 0.75, -1.4],
            [findModelNode('Cessna_Exterior_Body_MAT_0.019'), 0, -0.95, 0.9],
            [findModelNode('Cessna_Exterior_Body_MAT_0.020'), 0, -1.0, -0.15],
            [findModelNode('Cessna_Exterior_Body_MAT_0.021'), 0, -1.65, 1.15],
            [findModelNode('Cessna_Exterior_Body_MAT_0.022'), 1.3, -1.65, -0.25],
            [findModelNode('Cessna_Exterior_Body_MAT_0.023'), -1.3, -1.65, -0.25],
            [findModelNode('Cessna_Exterior_Body_MAT_0.025'), 3.25, 0.85, 0],
            [findModelNode('Cessna_Exterior_Body_MAT_0.026'), -3.25, 0.85, 0]
          ];
          explodeMap.forEach(([node, dx, dy, dz]) => {
            if (!node) return;
            const offset = computeLocalOffset(node, new THREE.Vector3(dx, dy, dz));
            wholeExplodeItems.push({ node, base: node.position.clone(), offset });
          });
        } else {
          // Legacy cessna_whole_body.glb base positions for Exploded View
          ['wheel 1-3', 'wheel 2-1', 'wheel 2-2'].forEach((name) => {
            if (modelNodes[name]) basePositions.set(modelNodes[name], modelNodes[name].position.clone());
          });
          if (propSpinPivot) {
            basePositions.set(propSpinPivot, propSpinPivot.position.clone());
          } else if (modelNodes['Propeller-1']) {
            basePositions.set(modelNodes['Propeller-1'], modelNodes['Propeller-1'].position.clone());
          }
        }

        // Add missing realistic external & internal procedural Cessna 172 parts
        buildProceduralMissingParts();

        state.modelLoaded = true;
        state.isLoading = false;

        if (els.hudModel) els.hudModel.textContent = displayName.toUpperCase();
        if (els.fileStatus) {
          els.fileStatus.textContent = `3D model + 18 procedural detail parts active`;
          els.fileStatus.classList.remove('hidden');
        }

        buildHotspots();
        applyPreset(state.preset || 'iso', true);
        showLoading(false);

        if (state.activePartId) focusPart(state.activePartId);
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          showLoading(true, `Loading ${displayName}... ${pct}%`, pct);
        } else {
          const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
          showLoading(true, `Loading ${displayName}... (${mb} MB)`, 60);
        }
      },
      (err) => {
        state.isLoading = false;
        console.error('[Cessna3DViewer] Failed to load GLB:', err);
        showLoading(true, 'Could not load 3D model file. Try opening via a local server or attaching a .GLB.', 0);
      }
    );
  }

  /**
   * Builds missing external Cessna 172 details + internal cutaway assemblies
   * so students can click, inspect, light up, X-ray, and explode the aircraft.
   */
  function buildProceduralMissingParts() {
    externalDetailsGroup = new THREE.Group();
    externalDetailsGroup.name = 'ExternalMissingParts';
    internalPartsGroup = new THREE.Group();
    internalPartsGroup.name = 'InternalCutawayParts';
    internalPartsGroup.visible = state.xrayMode;

    const addPartMesh = (group, mesh, partId, pos3d) => {
      mesh.position.copy(pos3dToWorld(pos3d));
      mesh.userData.partId = partId;
      mesh.castShadow = true;
      group.add(mesh);
      clickableProcedural.push(mesh);
      return mesh;
    };

    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.45 });
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.8, roughness: 0.5 });

    // --- 1. Heated Pitot Tube (under left wing) ---
    const pitotGroup = new THREE.Group();
    const pitotMast = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.08), metalMat);
    const pitotBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 12), metalMat);
    pitotBoom.rotation.x = Math.PI / 2;
    pitotBoom.position.set(0, -0.075, 0.12);
    pitotGroup.add(pitotMast, pitotBoom);
    addPartMesh(externalDetailsGroup, pitotGroup, 'lt-pitot', [-0.24, 0.62, 0.64]);
    pitotGroup.traverse((c) => { if (c.isMesh) { c.userData.partId = 'lt-pitot'; clickableProcedural.push(c); } });

    // --- 2. Fuel Vent Tube (under left inboard wing) ---
    const ventTube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 10), metalMat);
    ventTube.rotation.x = 0.25;
    addPartMesh(externalDetailsGroup, ventTube, 'fl-vent', [-0.19, 0.62, 0.62]);

    // --- 3. Static Air Port (left forward fuselage) ---
    const staticPort = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), metalMat);
    staticPort.rotation.z = Math.PI / 2;
    addPartMesh(externalDetailsGroup, staticPort, 'lt-static-port', [-0.068, 0.50, 0.74]);

    // --- 4. Wingtip Navigation & Strobe Lights ---
    navRedMesh = addPartMesh(
      externalDetailsGroup,
      new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2 })
      ),
      'lt-nav-strobe',
      [-0.495, 0.71, 0.62]
    );
    navGreenMesh = addPartMesh(
      externalDetailsGroup,
      new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.2 })
      ),
      'lt-nav-strobe',
      [0.495, 0.71, 0.62]
    );
    strobeLeftMesh = addPartMesh(
      externalDetailsGroup,
      new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      ),
      'lt-nav-strobe',
      [-0.498, 0.71, 0.58]
    );
    strobeRightMesh = addPartMesh(
      externalDetailsGroup,
      new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      ),
      'lt-nav-strobe',
      [0.498, 0.71, 0.58]
    );

    // --- 5. Landing & Taxi Lights (left wing leading edge) ---
    const lMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 2.6 });
    landingLightMeshes.push(
      addPartMesh(externalDetailsGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), lMat), 'lt-landing', [-0.255, 0.68, 0.695]),
      addPartMesh(externalDetailsGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), lMat), 'lt-landing', [-0.285, 0.68, 0.695])
    );
    landingLightMeshes.forEach((m) => (m.rotation.x = Math.PI / 2));

    landingSpotLight = new THREE.PointLight(0xfef08a, 2.5, 4);
    landingSpotLight.position.copy(pos3dToWorld([-0.27, 0.68, 0.74]));
    externalDetailsGroup.add(landingSpotLight);

    // --- 6. Tail Anti-Collision Red Rotating Beacon ---
    tailBeaconMesh = addPartMesh(
      externalDetailsGroup,
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.065, 0.14, 16),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 2.4 })
      ),
      'em-vstab',
      [0.0, 0.99, 0.14]
    );
    tailBeaconLight = new THREE.PointLight(0xef4444, 1.8, 3.2);
    tailBeaconLight.position.copy(pos3dToWorld([0.0, 1.03, 0.14]));
    externalDetailsGroup.add(tailBeaconLight);

    // --- 7. COM/NAV Whip Antennas & ELT Antenna ---
    const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.015, 0.62, 8), darkMetalMat);
    ant1.rotation.x = -0.35;
    addPartMesh(externalDetailsGroup, ant1, 'in-transponder', [-0.015, 0.85, 0.56]);

    const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.015, 0.54, 8), darkMetalMat);
    ant2.rotation.x = -0.35;
    addPartMesh(externalDetailsGroup, ant2, 'in-transponder', [0.025, 0.84, 0.46]);

    const eltAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.36, 8), darkMetalMat);
    eltAnt.rotation.x = -0.45;
    addPartMesh(externalDetailsGroup, eltAnt, 'af-tailcone', [0.0, 0.64, 0.31]);

    // --- 8. Dual Exhaust Pipes (under cowling chin) ---
    const exL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), exhaustMat);
    exL.rotation.x = 0.5;
    addPartMesh(externalDetailsGroup, exL, 'pp-exhaust', [-0.025, 0.33, 0.86]);
    const exR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), exhaustMat);
    exR.rotation.x = 0.5;
    addPartMesh(externalDetailsGroup, exR, 'pp-exhaust', [0.025, 0.33, 0.86]);

    // --- 9. Tail Tie-Down Ring ---
    const tieDown = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 20), metalMat);
    addPartMesh(externalDetailsGroup, tieDown, 'em-rudder', [0.0, 0.38, 0.14]);

    // ================= INTERNAL CUTAWAY ASSEMBLIES (visible in X-Ray / Explode) =================
    buildDetailedHO4Engine(addPartMesh);

    // Stainless Steel Firewall
    const fwMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide });
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.05), fwMat), 'af-firewall', [0.0, 0.49, 0.775]);

    // 24V Main Aircraft Battery
    const batMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.4 });
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.34), batMat), 'el-battery', [0.045, 0.48, 0.75]);

    // Integral Wing Fuel Tanks (Left & Right glowing cyan-blue Avgas tanks)
    const fuelMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.82
    });
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.78), fuelMat), 'fl-wing-tank', [-0.21, 0.69, 0.62]);
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.78), fuelMat), 'fl-wing-tank', [0.21, 0.69, 0.62]);

    // Instrument Panel & Avionics Block
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.45 });
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.32, 0.18), panelMat), 'in-attitude', [0.0, 0.54, 0.68]);

    // Dual Cabin Seats & Rails
    const seatMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x581c87, emissiveIntensity: 0.3 });
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 0.62), seatMat), 'cb-seat-rails', [0.0, 0.38, 0.58]);

    // Brake Master Cylinders
    const brakeMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x881337, emissiveIntensity: 0.4 });
    addPartMesh(internalPartsGroup, new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.18), brakeMat), 'hy-master-cyl', [0.0, 0.36, 0.73]);

    modelRoot.add(externalDetailsGroup);
    modelRoot.add(internalPartsGroup);
    updateLightsVisibility();
  }

  /**
   * Builds a detailed, animated Horizontally Opposed 4-Cylinder (H-O-4) cutaway engine
   * matching the user's SolidWorks assembly breakdown: crankshaft, camshaft, 4 finned
   * cylinders, moving pistons & rods, valves, push rods, rocker arms & springs,
   * dual magnetos + ignition cables, fuel pump, fuel control valve, gearcover & muffler.
   */
  function buildDetailedHO4Engine(addPartMesh) {
    enginePistons = [];
    const engCenter = pos3dToWorld([0.0, 0.47, 0.86]);
    const eng = new THREE.Group();
    eng.name = 'HO4EngineAssembly';
    eng.position.copy(engCenter);
    internalPartsGroup.add(eng);

    const tag = (obj, partId) => {
      obj.userData.partId = partId;
      obj.traverse((c) => {
        if (c.isMesh) {
          c.userData.partId = partId;
          c.castShadow = true;
          clickableProcedural.push(c);
        }
      });
      return obj;
    };

    const castMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.45 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const cylMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.35, transparent: true, opacity: 0.65 });
    const pistonMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.35 });
    const rockerMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.6, roughness: 0.35 });
    const magMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1e3a8a, emissiveIntensity: 0.3, metalness: 0.5, roughness: 0.4 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.6 });
    const fuelPumpMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.5, roughness: 0.35 });
    const mufflerMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.8, roughness: 0.5 });

    // 1. Crankshaft (rotates along Z axis with Propeller)
    engineCrankshaft = new THREE.Group();
    const crankShaftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.92, 16), steelMat);
    crankShaftBar.rotation.x = Math.PI / 2;
    engineCrankshaft.add(crankShaftBar);
    [-0.22, -0.07, 0.07, 0.22].forEach((zOff, i) => {
      const lobe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.045), steelMat);
      lobe.position.set(i % 2 === 0 ? 0.04 : -0.04, 0, zOff);
      engineCrankshaft.add(lobe);
    });
    eng.add(tag(engineCrankshaft, 'ei-crankshaft'));

    // 2. Camshaft (sits above crankshaft, rotates at 0.5x speed)
    engineCamshaft = new THREE.Group();
    engineCamshaft.position.set(0, 0.14, 0);
    const camBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 12), steelMat);
    camBar.rotation.x = Math.PI / 2;
    engineCamshaft.add(camBar);
    [-0.22, -0.07, 0.07, 0.22].forEach((zOff, i) => {
      const camLobe = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.068, 0.032), steelMat);
      camLobe.rotation.z = (i * Math.PI) / 2;
      camLobe.position.set(0, 0, zOff);
      engineCamshaft.add(camLobe);
    });
    eng.add(tag(engineCamshaft, 'ei-camshaft'));

    // 3. Four Opposed Finned Cylinders + Pistons + Connecting Rods + Push Rods + Rocker Arms + Valves
    const cylConfigs = [
      { side: -1, z: 0.18, phase: 0 },
      { side: 1, z: 0.12, phase: Math.PI },
      { side: -1, z: -0.14, phase: Math.PI },
      { side: 1, z: -0.20, phase: 0 }
    ];

    cylConfigs.forEach(({ side, z, phase }) => {
      // Finned cylinder barrel
      const cylGroup = new THREE.Group();
      cylGroup.position.set(side * 0.28, 0, z);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.34, 18), cylMat);
      barrel.rotation.z = Math.PI / 2;
      cylGroup.add(barrel);
      for (let f = -3; f <= 3; f++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.012, 18), cylMat);
        fin.rotation.z = Math.PI / 2;
        fin.position.x = f * 0.04;
        cylGroup.add(fin);
      }
      eng.add(tag(cylGroup, 'ei-cylinder'));

      // Moving Piston Head & Connecting Rod
      const pistonGroup = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.11, 16), pistonMat);
      head.rotation.z = Math.PI / 2;
      pistonGroup.add(head);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.032, 0.028), steelMat);
      rod.position.x = -side * 0.12;
      pistonGroup.add(rod);
      pistonGroup.position.set(side * 0.26, 0, z);
      eng.add(tag(pistonGroup, 'ei-piston-head'));
      enginePistons.push({ mesh: pistonGroup, side, phase });

      // Intake & Exhaust Valve pair at cylinder head
      const valveGroup = new THREE.Group();
      valveGroup.position.set(side * 0.45, 0.04, z);
      [-0.035, 0.035].forEach((vz) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), steelMat);
        stem.rotation.z = Math.PI / 2;
        stem.position.z = vz;
        valveGroup.add(stem);
      });
      eng.add(tag(valveGroup, 'ei-valves'));

      // Push rods + shroud tubes connecting camshaft side to rocker cover
      const prGroup = new THREE.Group();
      prGroup.position.set(side * 0.24, 0.13, z);
      [-0.032, 0.032].forEach((pz) => {
        const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 8), steelMat);
        pr.rotation.z = Math.PI / 2;
        pr.position.z = pz;
        prGroup.add(pr);
      });
      eng.add(tag(prGroup, 'ei-pushrods'));

      // Rocker arm & valve spring housing
      const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.13), rockerMat);
      rocker.position.set(side * 0.48, 0.09, z);
      eng.add(tag(rocker, 'ei-rocker-arm'));
    });

    // 4. Accessory Gearcase Cover (rear of engine facing firewall)
    const gearCover = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.08), castMat);
    gearCover.position.set(0, 0.02, -0.40);
    eng.add(tag(gearCover, 'ei-gear-cover'));

    // 5. Dual Magnetos + Ignition Cables (cable_magneto / cable_magneto2)
    [-0.14, 0.14].forEach((mx) => {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.14), magMat);
      mag.position.set(mx, 0.12, -0.47);
      eng.add(tag(mag, 'ei-magneto'));

      // Shielded ignition lead running forward over cylinders
      const leadCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mx, 0.15, -0.44),
        new THREE.Vector3(mx * 1.6, 0.19, -0.20),
        new THREE.Vector3(mx * 2.5, 0.13, 0.14)
      ]);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 16, 0.012, 8, false), cableMat);
      eng.add(tag(cable, 'ei-ignition-cables'));
    });

    // 6. Fuel Pump & Fuel Control Valve
    const fuelPump = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 14), fuelPumpMat);
    fuelPump.position.set(-0.14, -0.17, -0.34);
    eng.add(tag(fuelPump, 'ei-fuel-pump'));

    const fcv = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.14), fuelPumpMat);
    fcv.position.set(0.12, -0.18, -0.24);
    eng.add(tag(fcv, 'ei-fuel-control'));

    // 7. Exhaust Manifold & Muffler (underneath engine)
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 14), mufflerMat);
    muffler.rotation.z = Math.PI / 2;
    muffler.position.set(0, -0.27, -0.06);
    eng.add(tag(muffler, 'ei-exhaust-muffler'));
  }

  function createPropBlurTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.49;

    // 1. Subtle continuous air-disc ring wash
    const wash = ctx.createRadialGradient(cx, cy, maxR * 0.14, cx, cy, maxR);
    wash.addColorStop(0.0, 'rgba(203, 213, 225, 0)');
    wash.addColorStop(0.22, 'rgba(30, 41, 59, 0.24)');
    wash.addColorStop(0.76, 'rgba(15, 23, 42, 0.28)');
    wash.addColorStop(0.89, 'rgba(226, 232, 240, 0.14)');
    wash.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Two opposing swept motion-blur blade fans with metallic sheen
    for (let b = 0; b < 2; b++) {
      const baseAngle = b * Math.PI;
      const steps = 26;
      for (let i = 0; i < steps; i++) {
        const f = i / (steps - 1);
        const alpha = (1 - f) * 0.22;
        const spread = f * 1.18;
        const a0 = baseAngle - spread;
        const a1 = baseAngle - spread + 0.09;
        ctx.fillStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR * 0.98, a0, a1);
        ctx.closePath();
        ctx.fill();
      }
      // Bright cool-white specular sweep streak (catches hangar fluorescent glow)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sheen = ctx.createRadialGradient(cx, cy, maxR * 0.18, cx, cy, maxR * 0.95);
      sheen.addColorStop(0, 'rgba(186, 230, 253, 0)');
      sheen.addColorStop(0.55, 'rgba(226, 232, 240, 0.18)');
      sheen.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR * 0.96, baseAngle - 0.16, baseAngle + 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Crisp Cessna safety warning tip stripes (yellow/amber + white)
    const drawRing = (rFrac, width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * rFrac, 0, Math.PI * 2);
      ctx.stroke();
    };
    drawRing(0.955, 6, 'rgba(250, 204, 21, 0.72)');
    drawRing(0.915, 4, 'rgba(248, 250, 252, 0.58)');
    drawRing(0.885, 3, 'rgba(239, 68, 68, 0.32)');

    // 4. Cut soft transparent hole in the center so the 3D spinner stays razor-sharp
    ctx.globalCompositeOperation = 'destination-out';
    const hole = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR * 0.21);
    hole.addColorStop(0, 'rgba(0, 0, 0, 1)');
    hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function setupPropellerSpin(propNode, extraNodes = []) {
    propellerNode = propNode;
    const parent = propNode.parent;
    if (!parent) return;

    const propBox = new THREE.Box3().setFromObject(propNode);
    const propSize = propBox.getSize(new THREE.Vector3());
    const propCenterWorld = propBox.getCenter(new THREE.Vector3());
    const propCenterLocal = parent.worldToLocal(propCenterWorld.clone());

    propSpinPivot = new THREE.Group();
    propSpinPivot.name = 'PropellerSpinPivot';
    propSpinPivot.position.copy(propCenterLocal);
    parent.add(propSpinPivot);
    propSpinPivot.attach(propNode);
    extraNodes.forEach((n) => {
      if (n && n !== propNode) propSpinPivot.attach(n);
    });

    // Attach stylish radial motion-blur prop disc sized accurately to the 3D blade tips
    propSpinPivot.updateMatrixWorld(true);
    const ws = new THREE.Vector3();
    propSpinPivot.getWorldScale(ws);
    const worldRadius = Math.max(propSize.x, propSize.y) * 0.505;
    const localRadius = worldRadius / (Math.max(Math.abs(ws.x), Math.abs(ws.y)) || 1);

    const blurMat = new THREE.MeshBasicMaterial({
      map: createPropBlurTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    propBlurDisc = new THREE.Mesh(new THREE.CircleGeometry(localRadius, 48), blurMat);
    propBlurDisc.name = 'PropellerBlurDisc';
    propBlurDisc.castShadow = false;
    propBlurDisc.receiveShadow = false;
    propBlurDisc.raycast = () => {}; // never block clicking the nose/spinner/engine
    propBlurDisc.visible = false;
    propSpinPivot.add(propBlurDisc);
  }

  function showLoading(show, text = '', pct = 0) {
    if (!els.loadingOverlay) return;
    els.loadingOverlay.classList.toggle('hidden', !show);
    if (els.loadingText && text) els.loadingText.textContent = text;
    if (els.loadingBar) els.loadingBar.style.width = `${pct}%`;
    if (!show) markDirty(true);
  }

  function pos3dToWorld(pos3d) {
    if (!modelBounds || !pos3d) return new THREE.Vector3(0, 1, 0);
    const [fx, fy, fz] = pos3d;
    return new THREE.Vector3(
      fx * modelSize.x,
      modelBounds.min.y + fy * modelSize.y,
      modelBounds.min.z + fz * modelSize.z
    );
  }

  function buildHotspots() {
    if (!els.hotspotLayer) return;
    els.hotspotLayer.innerHTML = '';
    hotspotItems = [];

    // Standalone sub-assembly model hotspots
    if (state.activeModel !== 'whole' && subModels[state.activeModel]) {
      subModels[state.activeModel].hotspots.forEach(({ partId, pos }) => {
        const found = findPartById(partId);
        if (!found) return;
        const { category, part } = found;
        const isSelected = part.id === state.activePartId;
        const wrapper = document.createElement('div');
        wrapper.className = 'absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 will-change-transform';
        wrapper.style.zIndex = isSelected ? '30' : '15';
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.title = `${part.name} (${category.ata})`;
        pin.className = [
          'pointer-events-auto rounded-full border-2 transition-transform cursor-pointer focus:outline-none block',
          isSelected
            ? 'w-5 h-5 bg-amber-400 border-white scale-110 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
            : 'w-3.5 h-3.5 bg-emerald-400 border-emerald-950 hotspot-pin hover:scale-125'
        ].join(' ');
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          handlePartClick(part.id);
        });
        wrapper.appendChild(pin);
        if (isSelected) {
          const label = document.createElement('div');
          label.className = 'flex flex-col items-center -translate-x-1/2 left-1/2 relative -mt-[58px] pointer-events-none';
          label.innerHTML = `
            <div class="px-3 py-1.5 rounded-lg bg-slate-950/45 backdrop-blur-md border border-amber-400 text-white text-xs font-extrabold whitespace-nowrap shadow-[0_0_20px_rgba(251,191,36,0.45)] flex items-center gap-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
              <span class="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
              <span>${part.name}</span>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-200">${category.ata}</span>
            </div>
            <div class="w-0.5 h-4 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"></div>
          `;
          wrapper.appendChild(label);
        }
        els.hotspotLayer.appendChild(wrapper);
        hotspotItems.push({ part, category, el: wrapper, worldPos: pos.clone() });
      });
      updateHotspotPositions(true);
      markDirty(false);
      return;
    }

    const categories = window.CESSNA_DATA || [];
    const entries = [];
    categories.forEach((cat) => {
      if (state.selectedCategoryFilter !== 'all' && cat.id !== state.selectedCategoryFilter) return;
      cat.parts.forEach((part) => entries.push({ category: cat, part }));
    });

    const toShow =
      state.showAllPins || state.selectedCategoryFilter !== 'all' || state.challengeActive
        ? entries
        : entries.filter((e, idx) => idx % 4 === 0 || e.part.id === state.activePartId);

    toShow.forEach(({ category, part }) => {
      const isSelected = !state.challengeActive && part.id === state.activePartId;
      const worldPos = pos3dToWorld(part.pos3d || [0, 0.5, 0.5]);

      const wrapper = document.createElement('div');
      wrapper.className = 'absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 will-change-transform';
      wrapper.style.zIndex = isSelected ? '30' : '15';

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.title = state.challengeActive ? 'Click to identify this part' : `${part.name} (${category.ata})`;
      pin.setAttribute('aria-label', state.challengeActive ? 'Select hotspot' : `Select ${part.name}`);
      pin.className = [
        'pointer-events-auto rounded-full border-2 transition-transform cursor-pointer focus:outline-none block',
        isSelected
          ? 'w-5 h-5 bg-amber-400 border-white scale-110 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
          : state.challengeActive
          ? 'w-4 h-4 bg-sky-400 border-slate-950 hotspot-pin hover:scale-125'
          : 'w-3.5 h-3.5 bg-emerald-400 border-emerald-950 hotspot-pin hover:scale-125'
      ].join(' ');

      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        handlePartClick(part.id);
      });

      wrapper.appendChild(pin);

      if (isSelected) {
        const label = document.createElement('div');
        label.className = 'flex flex-col items-center -translate-x-1/2 left-1/2 relative -mt-[58px] pointer-events-none';
        label.innerHTML = `
          <div class="px-3 py-1.5 rounded-lg bg-slate-950/45 backdrop-blur-md border border-amber-400 text-white text-xs font-extrabold whitespace-nowrap shadow-[0_0_20px_rgba(251,191,36,0.45)] flex items-center gap-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
            <span class="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
            <span>${part.name}</span>
            <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-200">${category.ata}</span>
          </div>
          <div class="w-0.5 h-4 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"></div>
        `;
        wrapper.appendChild(label);
      }

      els.hotspotLayer.appendChild(wrapper);
      hotspotItems.push({ part, category, el: wrapper, worldPos });
    });
    updateHotspotPositions(true);
    markDirty(false);
  }

  function updateHotspotPositions(force = false) {
    if (!state.hotspotsVisible || !camera || !els.stage || hotspotItems.length === 0) return;
    const width = els.stage.clientWidth;
    const height = els.stage.clientHeight;
    const activePos = activeTrackedMesh && state.activePartId ? getActiveMarkerWorldPos() : null;

    for (let i = 0; i < hotspotItems.length; i++) {
      const item = hotspotItems[i];
      // Keep the selected pin locked to the live moved mesh in Exploded View
      if (item.part.id === state.activePartId && activePos) {
        item.worldPos.copy(activePos);
      }
      _tmpProj.copy(item.worldPos).project(camera);
      const visible = _tmpProj.z <= 1 && _tmpProj.z >= -1;
      if (!visible) {
        if (force || item._lastVis !== false) {
          item.el.style.display = 'none';
          item._lastVis = false;
        }
        continue;
      }
      if (force || item._lastVis !== true) {
        item.el.style.display = 'block';
        item._lastVis = true;
      }
      const x = Math.round((_tmpProj.x * 0.5 + 0.5) * width);
      const y = Math.round((-_tmpProj.y * 0.5 + 0.5) * height);
      if (force || item._lastX !== x) {
        item.el.style.left = `${x}px`;
        item._lastX = x;
      }
      if (force || item._lastY !== y) {
        item.el.style.top = `${y}px`;
        item._lastY = y;
      }
    }
  }

  function applyPreset(preset, instant = false) {
    state.preset = preset;
    if (els.hudPreset) els.hudPreset.textContent = preset.toUpperCase();

    document.querySelectorAll('#camera-presets .preset-btn').forEach((btn) => {
      const active = btn.dataset.preset === preset;
      btn.className = active
        ? 'preset-btn px-2.5 py-1 rounded-md text-xs font-semibold bg-amt-600 text-white'
        : 'preset-btn px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 hover:bg-slate-200';
    });

    const cy = modelBounds ? modelBounds.min.y + modelSize.y * 0.45 : 1.0;
    const presets = {
      iso: { pos: new THREE.Vector3(-8.2, 4.0, 8.2), target: new THREE.Vector3(0, cy, 0.2) },
      front: { pos: new THREE.Vector3(0, 2.0, 11.2), target: new THREE.Vector3(0, cy, 0.4) },
      top: { pos: new THREE.Vector3(0, 14.5, 0.2), target: new THREE.Vector3(0, cy, 0) },
      side: { pos: new THREE.Vector3(-12.2, 2.2, 0.2), target: new THREE.Vector3(0, cy, 0.1) },
      cockpit: { pos: new THREE.Vector3(-2.6, 2.35, 3.0), target: new THREE.Vector3(0, cy + 0.25, 1.35) },
      engine: { pos: new THREE.Vector3(-3.4, 2.0, 5.8), target: new THREE.Vector3(0, cy, 2.9) }
    };

    const goal = presets[preset] || presets.iso;
    animateCamera(goal.pos, goal.target, instant);
  }

  function animateCamera(goalPos, goalTarget, instant = false) {
    if (!camera || !controls) return;
    if (instant) {
      camera.position.copy(goalPos);
      controls.target.copy(goalTarget);
      controls.update();
      camAnim = null;
      markDirty(false);
      return;
    }
    camAnim = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: goalPos.clone(),
      endTarget: goalTarget.clone(),
      progress: 0
    };
    markDirty(false);
  }

  function setCategoryFilter(categoryId) {
    state.selectedCategoryFilter = categoryId || 'all';
    buildHotspots();
  }

  function setChallengeMode(active, targetPartId = null) {
    state.challengeActive = !!active;
    state.challengeTargetId = targetPartId;
    if (active) {
      state.selectedCategoryFilter = 'all';
      applyPreset('iso');
    }
    buildHotspots();
  }

  function getActiveMarkerWorldPos() {
    if (activeTrackedMesh) {
      if (activeBoundsDirty) {
        _tmpBox.setFromObject(activeTrackedMesh);
        activeBoundsDirty = false;
      }
      if (!_tmpBox.isEmpty()) return _tmpBox.getCenter(_tmpCenter);
    }
    return activeFallbackWorldPos ? _tmpCenter.copy(activeFallbackWorldPos) : null;
  }

  function focusPart(partId, clickedMesh = null) {
    state.activePartId = partId;
    const found = findPartById(partId);
    if (!found) return;

    const { part } = found;
    if (els.hudPart) els.hudPart.textContent = part.meshId.toUpperCase();

    clearHighlight();
    activeTrackedMesh = null;
    activeFallbackWorldPos = null;

    // Standalone sub-assembly models (Engine, Landing Gear, Cockpit)
    if (state.activeModel !== 'whole' && subModels[state.activeModel]) {
      const sm = subModels[state.activeModel];
      let targetMesh = clickedMesh;
      if (!targetMesh && sm.clickables) {
        targetMesh = sm.clickables.find((m) => m.userData && m.userData.partId === partId) || null;
      }

      let worldPos = null;
      if (targetMesh) {
        activeTrackedMesh = targetMesh;
        highlightObject(targetMesh);
        const box = new THREE.Box3().setFromObject(targetMesh);
        if (!box.isEmpty()) worldPos = box.getCenter(new THREE.Vector3());
      }
      if (!worldPos) {
        const hs = (sm.hotspots || []).find((h) => h.partId === partId);
        worldPos = hs ? hs.pos.clone() : sm.defaultCamera.target.clone();
      }

      activeFallbackWorldPos = worldPos.clone();
      if (beaconMesh && beaconRing && pointerArrowGroup) {
        beaconMesh.position.copy(worldPos);
        beaconMesh.visible = true;
        beaconRing.position.copy(worldPos);
        beaconRing.visible = true;
        pointerArrowGroup.position.set(worldPos.x, worldPos.y + 0.35, worldPos.z);
        pointerArrowGroup.visible = true;
      }

      const camDir = camera.position.clone().sub(controls.target).normalize();
      if (camDir.lengthSq() < 0.01) camDir.set(-0.6, 0.4, 0.7).normalize();
      const goalPos = worldPos.clone().addScaledVector(camDir, 4.2);
      goalPos.y = Math.max(0.65, goalPos.y);
      animateCamera(goalPos, worldPos);
      buildHotspots();
      return;
    }

    // Whole Cessna 172 mode
    const internalIds = ['af-firewall', 'pp-cylinders', 'el-battery', 'fl-wing-tank', 'in-attitude', 'cb-seat-rails', 'hy-master-cyl'];
    if ((internalIds.includes(part.id) || part.id.startsWith('ei-')) && !state.xrayMode) {
      setXrayMode(true);
    }

    if (modelBounds && part.pos3d) {
      const worldPos = pos3dToWorld(part.pos3d);
      activeFallbackWorldPos = worldPos.clone();

      if (clickedMesh && clickedMesh.userData && clickedMesh.userData.partId === part.id) {
        activeTrackedMesh = clickedMesh;
        highlightObject(clickedMesh);
      } else if (part.nodeName && part.nodeName !== 'cessna 172-1' && modelNodes[part.nodeName]) {
        activeTrackedMesh = modelNodes[part.nodeName];
        highlightObject(modelNodes[part.nodeName]);
      } else if (modelRoot) {
        let matched = null;
        modelRoot.traverse((obj) => {
          if (!matched && obj.isMesh && obj.userData && obj.userData.partId === part.id) {
            matched = obj;
          }
        });
        if (matched) {
          activeTrackedMesh = matched;
          highlightObject(matched);
          const mBox = new THREE.Box3().setFromObject(matched);
          if (!mBox.isEmpty()) mBox.getCenter(worldPos);
          activeFallbackWorldPos = worldPos.clone();
        }
      }

      if (beaconMesh && beaconRing && pointerArrowGroup) {
        beaconMesh.position.copy(worldPos);
        beaconMesh.visible = true;
        beaconRing.position.copy(worldPos);
        beaconRing.visible = true;
        pointerArrowGroup.position.set(worldPos.x, worldPos.y + 0.35, worldPos.z);
        pointerArrowGroup.visible = true;
      }

      const offsetByPreset = {
        front: new THREE.Vector3(0, 0.9, 4.4),
        top: new THREE.Vector3(-0.8, 5.2, 1.4),
        side: new THREE.Vector3(-5.0, 0.9, 0.6),
        cockpit: new THREE.Vector3(-2.4, 1.2, 2.2),
        engine: new THREE.Vector3(-2.6, 0.9, 3.0),
        iso: new THREE.Vector3(-3.6, 1.8, 3.4)
      };
      const offset = offsetByPreset[part.preset] || offsetByPreset.iso;
      const goalPos = worldPos.clone().add(offset);
      goalPos.y = Math.max(0.55, goalPos.y);
      animateCamera(goalPos, worldPos);
    }

    buildHotspots();
  }

  function highlightObject(node) {
    highlightedObj = node;
    // Clone materials per highlighted mesh so shared materials NEVER highlight unrelated parts!
    node.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const origMat = obj.material;
      if (Array.isArray(origMat)) {
        const clones = origMat.map((m) => {
          const c = m.clone();
          if (c.emissive) {
            c.emissive.setHex(0xd97706);
            c.emissiveIntensity = 0.65;
          }
          return c;
        });
        originalMaterials.push({ mesh: obj, material: origMat, clones });
        obj.material = clones;
      } else {
        const c = origMat.clone();
        if (c.emissive) {
          c.emissive.setHex(0xd97706);
          c.emissiveIntensity = 0.65;
        }
        originalMaterials.push({ mesh: obj, material: origMat, clones: [c] });
        obj.material = c;
      }
    });

    // Add crisp glowing amber bounding outline box around the exact selected part
    const box = new THREE.Box3().setFromObject(node);
    if (!box.isEmpty()) {
      selectionBoxHelper = new THREE.Box3Helper(box, 0xfbbf24);
      scene.add(selectionBoxHelper);
    }
    activeBoundsDirty = true;
    markDirty(false);
  }

  function clearHighlight() {
    for (let i = 0; i < originalMaterials.length; i++) {
      const { mesh, material, clones } = originalMaterials[i];
      mesh.material = material;
      clones.forEach((c) => c.dispose());
    }
    originalMaterials.length = 0;
    if (selectionBoxHelper) {
      scene.remove(selectionBoxHelper);
      selectionBoxHelper.geometry?.dispose();
      selectionBoxHelper.material?.dispose();
      selectionBoxHelper = null;
    }
    highlightedObj = null;
  }

  function findPartById(partId) {
    const categories = window.CESSNA_DATA || [];
    for (const category of categories) {
      const part = category.parts.find((p) => p.id === partId);
      if (part) return { category, part };
    }
    return null;
  }

  const clock = new THREE.Clock();

  function animate() {
    rafId = null;
    if (isPaused || isPageHidden) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    let movedGeometry = false;
    let frameDirty = needsRender;

    // Update active standalone sub-assembly animation
    if (state.activeModel !== 'whole' && subModels[state.activeModel]) {
      subModels[state.activeModel].update(dt, t, state.propSpinning);
      if (state.propSpinning) {
        movedGeometry = true;
        frameDirty = true;
      } else if (state.activeModel === 'wing' && state.lightsOn) {
        frameDirty = true; // keep wingtip strobe flashing
      }
    }

    // Realistic propeller spool-up / coast-down inertia & dynamic motion-blur disc
    if (state.activeModel === 'whole' && propSpinPivot) {
      const targetRpm = state.propSpinning ? 1 : 0;
      const rampRate = state.propSpinning ? 1.85 : 1.05; // brisk spool-up, smooth aerodynamic coast-down
      propRpm += (targetRpm - propRpm) * Math.min(1, dt * rampRate);
      if (!state.propSpinning && propRpm < 0.002) propRpm = 0;

      if (propRpm > 0) {
        // High-energy visual spin curve (slow idle tick-over -> sleek high-RPM blur)
        const speed = 2.0 + 26.0 * propRpm * propRpm;
        propSpinPivot.rotation.z += dt * speed;
        movedGeometry = true;
        frameDirty = true;
      }

      if (propBlurDisc) {
        const blurAmt = Math.max(0, Math.min(1, (propRpm - 0.18) / 0.52));
        propBlurDisc.visible = blurAmt > 0.01;
        if (propBlurDisc.visible) {
          propBlurDisc.material.opacity = blurAmt * blurAmt * 0.88;
          // Counter-phase shimmer so the blurred fan & warning tip ring feel alive
          propBlurDisc.rotation.z += dt * (4.0 + 18.0 * propRpm);
        }
      }
    }

    // Animate H-O-4 Engine Crankshaft, Camshaft (0.5x), and Reciprocating Pistons synced to prop RPM
    if (state.activeModel === 'whole' && propRpm > 0.002 && (state.xrayMode || state.explodeAmount > 0.05)) {
      if (engineCrankshaft) engineCrankshaft.rotation.z += dt * 10.0 * propRpm;
      if (engineCamshaft) engineCamshaft.rotation.z += dt * 5.0 * propRpm;
      for (let i = 0; i < enginePistons.length; i++) {
        const p = enginePistons[i];
        p.mesh.position.x = p.side * (0.24 + 0.055 * Math.sin(t * (3.5 + 8.0 * propRpm) + p.phase));
      }
      movedGeometry = true;
      frameDirty = true;
    }

    // Animated aviation lighting (tail rotating beacon + wingtip double-flash strobes)
    if (state.lightsOn && state.activeModel === 'whole') {
      const beaconPulse = 0.4 + 0.6 * Math.max(0, Math.sin(t * 4.5));
      if (tailBeaconMesh && tailBeaconMesh.material) tailBeaconMesh.material.emissiveIntensity = 0.6 + 3.2 * beaconPulse;
      if (tailBeaconLight) tailBeaconLight.intensity = 2.6 * beaconPulse;

      const strobePhase = t % 1.4;
      const strobeOn = (strobePhase < 0.06) || (strobePhase > 0.14 && strobePhase < 0.20);
      if (strobeLeftMesh) strobeLeftMesh.visible = strobeOn;
      if (strobeRightMesh) strobeRightMesh.visible = strobeOn;
      frameDirty = true;
    }

    // Keep beacon dot, pulsing ring, and bobbing 3D pointer arrow locked onto the active clicked part
    if (beaconRing && beaconRing.visible && camera) {
      if (movedGeometry) activeBoundsDirty = true;
      const wasBoundsDirty = activeBoundsDirty;
      const livePos = getActiveMarkerWorldPos();
      if (livePos) {
        beaconMesh.position.copy(livePos);
        beaconRing.position.copy(livePos);
        if (pointerArrowGroup) {
          pointerArrowGroup.position.set(livePos.x, livePos.y + 0.25 + 0.14 * Math.sin(t * 5.0), livePos.z);
          pointerArrowGroup.rotation.y += dt * 1.8;
        }
        if (selectionBoxHelper && activeTrackedMesh && (movedGeometry || wasBoundsDirty)) {
          selectionBoxHelper.box.copy(_tmpBox);
        }
      }
      beaconRing.lookAt(camera.position);
      const s = 1 + 0.4 * Math.sin(t * 5.2);
      beaconRing.scale.set(s, s, 1);
      beaconRing.material.opacity = 0.55 + 0.35 * Math.sin(t * 5.2);
      frameDirty = true;
    }

    if (camAnim && camera && controls) {
      camAnim.progress = Math.min(1, camAnim.progress + dt * 2.2);
      const ease = 1 - Math.pow(1 - camAnim.progress, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      if (camAnim.progress >= 1) camAnim = null;
      frameDirty = true;
    }

    const controlsChanged = controls ? controls.update() : false;
    if (controlsChanged) frameDirty = true;

    if (movedGeometry && renderer) {
      renderer.shadowMap.needsUpdate = true;
    }

    if (frameDirty && renderer && scene && camera) {
      needsRender = false;
      renderer.render(scene, camera);
      updateHotspotPositions();
    }

    // Keep looping only while something is actively moving/animating
    if (hasContinuousAnimation() || needsRender || controlsChanged) {
      scheduleFrame();
    }
  }

  return {
    init,
    setActiveModel,
    setPaused,
    applyPreset,
    setCategoryFilter,
    setChallengeMode,
    setXrayMode,
    setExplodeAmount,
    focusPart,
    loadModel,
    refreshSize: handleResize
  };
})();
