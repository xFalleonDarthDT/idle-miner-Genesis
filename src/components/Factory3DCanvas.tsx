import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import quarryTexUrl from '../assets/images/tex_ore_quarry_1798313298650.jpg';
import concreteTexUrl from '../assets/images/tex_concrete_floor_1798313297850.jpg';
import iridescentTexUrl from '../assets/images/tex_iridescent_workspace_1798316994825.jpg';
import foundryTexUrl from '../assets/images/tex_cyber_foundry_1798316992746.jpg';
import {
  STATIONS,
  THEME_BACKGROUNDS,
  formatMoney,
  getStationIncomePerSec,
  type GraphicsQuality,
  type StationTextureKind,
  type ThemeBackgroundId,
  type TycoonSaveState,
} from '../tycoon/economy';
import {
  createProceduralTextureBundle,
  createTesseract4D,
  type ProceduralTextureBundle,
  type Tesseract4DInstance,
} from '../tycoon/factory3dAssets';

interface Factory3DCanvasProps {
  state: TycoonSaveState;
  graphicsQuality: GraphicsQuality;
  themeBg: ThemeBackgroundId;
  onUnlockFloor: (stationId: string) => void;
  onCatchDrone: () => { cash: number; gems: number; rubies: number };
  onPulseEventRef: {
    current: ((stationId: string, amount: number, isUpgrade?: boolean) => void) | null;
  };
}

interface FloorVisualHandle {
  stationId: string;
  floorIndex: number;
  floorY: number;
  root: THREE.Group;
  unlockedGroup: THREE.Group;
  lockedGroup: THREE.Group;
  lockFrameMesh: THREE.Mesh;
  progressBarMesh: THREE.Mesh;
  crates: THREE.Mesh[];
  rotorOrDrill: THREE.Object3D;
  secondarySpin?: THREE.Object3D;
  machineTesseract4D: Tesseract4DInstance;
  workerTesseract4D: Tesseract4DInstance;
  workerTorso: THREE.Group;
  workerHead: THREE.Group;
  workerLeftArm: THREE.Group;
  workerRightArm: THREE.Group;
  floorLight: THREE.PointLight;
  volumetricCone: THREE.Mesh;
  pulseTimer: number;
}

const FLOOR_SPACING = 3.15;
const MIN_CAM_Y = -36.0;
const MAX_CAM_Y = 2.4;

export function Factory3DCanvas({
  state,
  graphicsQuality,
  themeBg,
  onUnlockFloor,
  onCatchDrone,
  onPulseEventRef,
}: Factory3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const gfxRef = useRef(graphicsQuality);
  gfxRef.current = graphicsQuality;
  const themeRef = useRef(themeBg);
  themeRef.current = themeBg;
  const unlockCbRef = useRef(onUnlockFloor);
  unlockCbRef.current = onUnlockFloor;
  const droneCbRef = useRef(onCatchDrone);
  droneCbRef.current = onCatchDrone;

  const cameraTargetRef = useRef({
    y: 0.6,
    yaw: 0.34,
    pitch: 0.2,
    distance: 19.5,
  });

  const [toastText, setToastText] = useState<string | null>(null);
  const [focusedFloorIdx, setFocusedFloorIdx] = useState<number>(0);
  const [contextLost, setContextLost] = useState(false);

  const showToast = (msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  useEffect(() => {
    const mount = mountRef.current;
    const container = containerRef.current;
    if (!mount || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    // Hardware vs Software WebGL detection ONLY for GPU cost tuning (identical scene & UI)
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = !isSoftwareGl && gfxRef.current === 'realistic';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';
    canvasEl.dataset.testid = 'factory-3d-canvas';
    mount.innerHTML = '';
    mount.appendChild(canvasEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = null; // Reveal AnimatedBackground (Hacker Matrix, Cosmos, etc.) behind 3D tower
    const initialTheme = THEME_BACKGROUNDS.find((t) => t.id === themeRef.current) ?? THEME_BACKGROUNDS[0];
    const sceneFog = new THREE.FogExp2(initialTheme.fogHex, 0.011);
    scene.fog = sceneFog;

    // PMREM Environment lighting (MANDATORY on all devices so metals & crystals never render black)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(44, 1, 0.5, 160);
    camera.position.set(6.4, 4.4, 18.2);
    camera.lookAt(0, -1.6, 0);

    // Lighting rig (Key shadow directional + cool hemisphere + rim fill)
    const hemiLight = new THREE.HemisphereLight(0xa5f3fc, 0x0f172a, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.3);
    keyLight.position.set(14, 22, 16);
    keyLight.castShadow = !isSoftwareGl && gfxRef.current === 'realistic';
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 70;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -44;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-14, 8, -10);
    scene.add(rimLight);

    // Synchronous Procedural PBR Textures (Guarantees immediate textured rendering on frame 1!)
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const texBundles: Record<StationTextureKind | 'steel' | 'hazard', ProceduralTextureBundle> = {
      quarry: createProceduralTextureBundle('quarry', maxAniso),
      concrete: createProceduralTextureBundle('concrete', maxAniso),
      iridescent: createProceduralTextureBundle('iridescent', maxAniso),
      foundry: createProceduralTextureBundle('foundry', maxAniso),
      steel: createProceduralTextureBundle('steel', maxAniso),
      hazard: createProceduralTextureBundle('hazard', maxAniso),
    };

    const floorDeckMaterials: Record<StationTextureKind, THREE.MeshStandardMaterial> = {
      quarry: new THREE.MeshStandardMaterial({
        map: texBundles.quarry.map,
        bumpMap: texBundles.quarry.bumpMap,
        bumpScale: 0.08,
        roughnessMap: texBundles.quarry.roughnessMap,
        roughness: 0.82,
        metalness: 0.28,
      }),
      concrete: new THREE.MeshStandardMaterial({
        map: texBundles.concrete.map,
        bumpMap: texBundles.concrete.bumpMap,
        bumpScale: 0.06,
        roughnessMap: texBundles.concrete.roughnessMap,
        roughness: 0.72,
        metalness: 0.42,
      }),
      iridescent: new THREE.MeshPhysicalMaterial({
        map: texBundles.iridescent.map,
        bumpMap: texBundles.iridescent.bumpMap,
        bumpScale: 0.05,
        roughnessMap: texBundles.iridescent.roughnessMap,
        roughness: 0.28,
        metalness: 0.78,
        clearcoat: 0.8,
        clearcoatRoughness: 0.14,
      }),
      foundry: new THREE.MeshPhysicalMaterial({
        map: texBundles.foundry.map,
        bumpMap: texBundles.foundry.bumpMap,
        bumpScale: 0.06,
        roughnessMap: texBundles.foundry.roughnessMap,
        roughness: 0.34,
        metalness: 0.74,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
      }),
    };

    // Async upgrade to crisp photographic .jpg textures when loaded (zero blocking, instant fallback already live!)
    const loadedJpgs: THREE.Texture[] = [];
    const textureLoader = new THREE.TextureLoader();
    const jpgEntries: [StationTextureKind, string][] = [
      ['quarry', quarryTexUrl],
      ['concrete', concreteTexUrl],
      ['iridescent', iridescentTexUrl],
      ['foundry', foundryTexUrl],
    ];
    for (const [kind, url] of jpgEntries) {
      textureLoader.load(
        url,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(3, 2);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          loadedJpgs.push(tex);
          floorDeckMaterials[kind].map = tex;
          floorDeckMaterials[kind].needsUpdate = true;
        },
        undefined,
        () => {
          // Procedural texture remains active cleanly if offline/blocked
        },
      );
    }

    const steelMat = new THREE.MeshPhysicalMaterial({
      map: texBundles.steel.map,
      bumpMap: texBundles.steel.bumpMap,
      bumpScale: 0.05,
      roughnessMap: texBundles.steel.roughnessMap,
      metalness: 0.85,
      roughness: 0.26,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
    });

    const hazardMat = new THREE.MeshStandardMaterial({
      map: texBundles.hazard.map,
      bumpMap: texBundles.hazard.bumpMap,
      bumpScale: 0.03,
      roughness: 0.6,
      metalness: 0.25,
    });

    // Track disposable geometries/materials outside loops
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // ==================== 1. SURFACE HQ COMPLEX (Y = 0) ====================
    const surfaceGroup = new THREE.Group();
    scene.add(surfaceGroup);

    // Concrete surface pad (top face sits at Y = 0)
    const hqPadGeo = track(new THREE.BoxGeometry(14.6, 0.4, 6.8));
    const hqPad = new THREE.Mesh(hqPadGeo, floorDeckMaterials.concrete);
    hqPad.position.set(0.2, -0.2, 0);
    hqPad.receiveShadow = true;
    surfaceGroup.add(hqPad);

    // Front hazard curb (Y = 0.025, clean offset above deck)
    const hqCurbGeo = track(new THREE.BoxGeometry(14.6, 0.06, 0.34));
    const hqCurb = new THREE.Mesh(hqCurbGeo, hazardMat);
    hqCurb.position.set(0.2, 0.03, 3.22);
    surfaceGroup.add(hqCurb);

    // HQ Command Building (composite multi-part structure grounded at Y = 0)
    const hqBuilding = new THREE.Group();
    hqBuilding.position.set(-4.3, 0, -0.8);
    surfaceGroup.add(hqBuilding);

    const hqBodyMat = track(
      new THREE.MeshPhysicalMaterial({
        map: texBundles.concrete.map,
        color: 0x334155,
        metalness: 0.65,
        roughness: 0.32,
        clearcoat: 0.4,
      }),
    );
    const hqBody = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 2.0, 2.6)), hqBodyMat);
    hqBody.position.y = 1.0;
    hqBody.castShadow = true;
    hqBody.receiveShadow = true;
    hqBuilding.add(hqBody);

    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.55,
        metalness: 0.2,
        roughness: 0.1,
        clearcoat: 1,
      }),
    );
    const hqWindowStrip = new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 0.55, 0.12)), glassMat);
    hqWindowStrip.position.set(0, 1.35, 1.32);
    hqBuilding.add(hqWindowStrip);

    // Spinning Roof Radar Dish
    const radarGroup = new THREE.Group();
    radarGroup.position.set(-0.8, 2.15, 0);
    const radarMast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 10)), steelMat);
    const radarDish = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.55, 0.16, 0.24, 14)),
      steelMat,
    );
    radarDish.position.y = 0.28;
    radarDish.rotation.x = 0.65;
    radarGroup.add(radarMast, radarDish);
    hqBuilding.add(radarGroup);

    // Twin Blast Smokestacks + rising smoke puffs
    const stackGeo = track(new THREE.CylinderGeometry(0.22, 0.28, 2.6, 14));
    const stackPositions = [-1.6, -0.7];
    stackPositions.forEach((sx) => {
      const stack = new THREE.Mesh(stackGeo, steelMat);
      stack.position.set(sx, 1.3, -1.6);
      stack.castShadow = true;
      surfaceGroup.add(stack);

      const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.26, 0.22, 14)), hazardMat);
      collar.position.set(sx, 2.35, -1.6);
      surfaceGroup.add(collar);
    });

    const smokePuffGeo = track(new THREE.SphereGeometry(0.24, 10, 10));
    const smokePuffMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.42,
        roughness: 0.95,
      }),
    );
    const smokePuffs: { mesh: THREE.Mesh; offset: number; stackX: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(smokePuffGeo, smokePuffMat);
      const sx = stackPositions[i % 2];
      m.position.set(sx, 2.8, -1.6);
      surfaceGroup.add(m);
      smokePuffs.push({ mesh: m, offset: (i / 8) * 3.0, stackX: sx });
    }

    // Surface HQ Industrial Power Substation (Realistic industrial hardware, NOT 4D)
    const hqSubstation = new THREE.Group();
    hqSubstation.position.set(3.1, 0, -0.4);
    surfaceGroup.add(hqSubstation);

    const subBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.42, 1.8)), steelMat);
    subBase.position.y = 0.21;
    const subCabinetMat = track(
      new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 }),
    );
    const subCabinet = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 1.35, 1.4)), subCabinetMat);
    subCabinet.position.y = 1.05;
    const coolingGrid = new THREE.Mesh(track(new THREE.BoxGeometry(1.86, 0.65, 0.2)), hazardMat);
    coolingGrid.position.set(0, 1.05, 0.65);
    const subBeacon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.2, 0.35, 12)),
      track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.2 })),
    );
    subBeacon.position.y = 1.9;
    hqSubstation.add(subBase, subCabinet, coolingGrid, subBeacon);

    const hqBeaconLight = new THREE.PointLight(0xf59e0b, 2.5, 9);
    hqBeaconLight.position.set(3.1, 2.05, -0.4);
    surfaceGroup.add(hqBeaconLight);

    // 3D Articulated Cargo Hauler Truck (with contact shadow + rotating wheels)
    const truckGroup = new THREE.Group();
    truckGroup.position.set(0, 0.02, 1.7);
    surfaceGroup.add(truckGroup);

    const shadowDiscMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x020617,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    const truckShadow = new THREE.Mesh(track(new THREE.CircleGeometry(1.15, 20)), shadowDiscMat);
    truckShadow.rotation.x = -Math.PI / 2;
    truckShadow.scale.set(1.3, 0.65, 1);
    truckShadow.position.y = 0.01;
    truckGroup.add(truckShadow);

    const truckChassisMat = track(
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.25, clearcoat: 0.7 }),
    );
    const truckChassis = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.34, 0.88)), steelMat);
    truckChassis.position.y = 0.34;
    const truckCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.65, 0.84)), truckChassisMat);
    truckCab.position.set(0.62, 0.74, 0);
    truckCab.castShadow = true;
    const truckBed = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.46, 0.9)), truckChassisMat);
    truckBed.position.set(-0.36, 0.66, 0);
    truckBed.castShadow = true;
    const oreLoad = new THREE.Mesh(
      track(new THREE.DodecahedronGeometry(0.35, 0)),
      track(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.4 })),
    );
    oreLoad.position.set(-0.36, 0.95, 0);
    truckGroup.add(truckChassis, truckCab, truckBed, oreLoad);

    const wheelGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14));
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));
    const truckWheels: THREE.Mesh[] = [];
    for (const [wx, wz] of [
      [-0.65, 0.46],
      [-0.65, -0.46],
      [0.58, 0.46],
      [0.58, -0.46],
    ]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.22, wz);
      truckGroup.add(w);
      truckWheels.push(w);
    }

    // Flying Golden Supply Drone (Clickable via Raycaster!)
    const droneGroup = new THREE.Group();
    droneGroup.position.set(0, 3.1, 1.4);
    scene.add(droneGroup);

    const droneBody = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.42, 0)),
      track(new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.18, clearcoat: 0.8 })),
    );
    droneBody.scale.set(1.2, 0.6, 1.0);
    droneGroup.add(droneBody);

    const rubyPod = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.24, 0)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 0.8,
          metalness: 0.2,
          roughness: 0.12,
        }),
      ),
    );
    rubyPod.position.y = -0.35;
    droneGroup.add(rubyPod);

    const rotorGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 12));
    const rotorMat = track(
      new THREE.MeshStandardMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72 }),
    );
    const droneRotors: THREE.Mesh[] = [];
    for (const [rx, rz] of [
      [-0.5, -0.4],
      [0.5, -0.4],
      [-0.5, 0.4],
      [0.5, 0.4],
    ]) {
      const r = new THREE.Mesh(rotorGeo, rotorMat);
      r.position.set(rx, 0.18, rz);
      droneGroup.add(r);
      droneRotors.push(r);
    }

    // Invisible forgiving click hitbox for the drone
    const droneHitbox = new THREE.Mesh(
      track(new THREE.SphereGeometry(1.05, 10, 10)),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    droneHitbox.userData.action = 'drone';
    droneGroup.add(droneHitbox);

    // ==================== 2. VERTICAL ELEVATOR SHAFT ====================
    const shaftGroup = new THREE.Group();
    shaftGroup.position.set(7.75, 0, 0.2);
    scene.add(shaftGroup);

    const totalShaftHeight = STATIONS.length * FLOOR_SPACING + 4;
    const shaftGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        roughness: 0.1,
        metalness: 0.15,
      }),
    );
    const shaftTube = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.25, totalShaftHeight, 1.45)),
      shaftGlassMat,
    );
    shaftTube.position.y = -totalShaftHeight / 2 + 1.4;
    shaftGroup.add(shaftTube);

    // Corner guide rails
    const railGeo = track(new THREE.CylinderGeometry(0.055, 0.055, totalShaftHeight, 8));
    for (const [rx, rz] of [
      [-0.6, -0.7],
      [0.6, -0.7],
      [-0.6, 0.7],
      [0.6, 0.7],
    ]) {
      const rail = new THREE.Mesh(railGeo, steelMat);
      rail.position.set(rx, -totalShaftHeight / 2 + 1.4, rz);
      shaftGroup.add(rail);
    }

    // Animated Elevator Cab
    const elevatorCab = new THREE.Group();
    const cabFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.02, 1.25, 1.15)),
      track(new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.22 })),
    );
    const cabLight = new THREE.PointLight(0xfbbf24, 2.5, 7);
    elevatorCab.add(cabFrame, cabLight);
    shaftGroup.add(elevatorCab);

    // ==================== 3. 12 DISTINCT 3D/4D WORKSHOPS ====================
    const floorHandles: FloorVisualHandle[] = [];
    const clickableMeshes: THREE.Object3D[] = [droneHitbox];

    const deckSlabGeo = track(new THREE.BoxGeometry(12.8, 0.34, 5.4));
    const backWallGeo = track(new THREE.BoxGeometry(12.8, 2.81, 0.24));
    const pillarGeo = track(new THREE.BoxGeometry(0.28, 2.82, 0.32));
    const conveyorGeo = track(new THREE.BoxGeometry(6.8, 0.14, 1.15));
    const crateGeo = track(new THREE.BoxGeometry(0.58, 0.52, 0.58));
    const progressRailGeo = track(new THREE.BoxGeometry(11.6, 0.09, 0.12));
    const lockCageGeo = track(new THREE.BoxGeometry(12.2, 2.4, 4.8));
    const volumetricConeGeo = track(new THREE.ConeGeometry(2.3, 2.75, 18, 1, true));

    STATIONS.forEach((def, idx) => {
      const floorY = -FLOOR_SPACING * (idx + 1);
      const accentHex = new THREE.Color(def.accentColor).getHex();
      const crateHex = new THREE.Color(def.crateColor).getHex();

      const floorRoot = new THREE.Group();
      floorRoot.position.set(0, floorY, 0);
      scene.add(floorRoot);

      // Floor slab (top surface at local Y = 0)
      const slab = new THREE.Mesh(deckSlabGeo, floorDeckMaterials[def.textureKind]);
      slab.position.set(0, -0.17, 0);
      slab.receiveShadow = true;
      floorRoot.add(slab);

      // Textured back structural wall
      const backWall = new THREE.Mesh(backWallGeo, floorDeckMaterials[def.textureKind]);
      backWall.position.set(0, 1.4, -2.58);
      backWall.receiveShadow = true;
      floorRoot.add(backWall);

      // Steel structural columns
      for (const px of [-6.25, 6.25]) {
        const colFront = new THREE.Mesh(pillarGeo, steelMat);
        colFront.position.set(px, 1.4, 2.52);
        const colBack = new THREE.Mesh(pillarGeo, steelMat);
        colBack.position.set(px, 1.4, -2.42);
        floorRoot.add(colFront, colBack);
      }

      // Neon accent pillar on left wall
      const neonMat = track(
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        }),
      );
      const neonStripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.14, 2.5, 0.2)),
        neonMat,
      );
      neonStripe.position.set(-6.06, 1.35, 2.48);
      floorRoot.add(neonStripe);

      // Front cycle progress bar
      const progressBar = new THREE.Mesh(progressRailGeo, neonMat);
      progressBar.position.set(0, 0.06, 2.66);
      floorRoot.add(progressBar);

      // Unlocked machine & conveyor container
      const unlockedGroup = new THREE.Group();
      floorRoot.add(unlockedGroup);

      // Conveyor Belt + 3 moving 3D crates
      const belt = new THREE.Mesh(
        conveyorGeo,
        track(new THREE.MeshStandardMaterial({ map: texBundles.steel.map, color: 0x1e293b, roughness: 0.55, metalness: 0.6 })),
      );
      belt.position.set(2.1, 0.09, 0.75);
      belt.receiveShadow = true;
      unlockedGroup.add(belt);

      const crateMat = track(
        new THREE.MeshPhysicalMaterial({
          color: crateHex,
          emissive: accentHex,
          emissiveIntensity: 0.22,
          metalness: 0.5,
          roughness: 0.28,
          clearcoat: 0.6,
        }),
      );
      const crates: THREE.Mesh[] = [];
      for (let c = 0; c < 3; c++) {
        const cr = new THREE.Mesh(crateGeo, crateMat);
        cr.position.set(-0.6 + c * 2.2, 0.44, 0.75);
        cr.castShadow = true;
        unlockedGroup.add(cr);
        crates.push(cr);
      }

      // Unique 3D/4D machine at X = -3.7
      const machineAnchor = new THREE.Group();
      machineAnchor.position.set(-3.7, 0.02, -0.35);
      unlockedGroup.add(machineAnchor);

      const basePlinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.8, 0.24, 2.4)),
        steelMat,
      );
      basePlinth.position.y = 0.12;
      const plinthTrim = new THREE.Mesh(track(new THREE.BoxGeometry(2.84, 0.06, 0.22)), hazardMat);
      plinthTrim.position.set(0, 0.21, 1.15);
      machineAnchor.add(basePlinth, plinthTrim);

      let rotorOrDrill: THREE.Object3D = new THREE.Group();
      let secondarySpin: THREE.Object3D | undefined;
      let machineTesseract4D: Tesseract4DInstance;

      const machineAccentMat = track(
        new THREE.MeshPhysicalMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.35,
          metalness: 0.82,
          roughness: 0.22,
          clearcoat: 0.7,
        }),
      );

      if (idx === 0) {
        // Quarry Rotary Drill Rig + Central 4D Excavation Core
        const gantry = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 2.3, 0.28)), steelMat);
        gantry.position.set(0, 1.3, -0.7);
        const topArm = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.28, 1.2)), machineAccentMat);
        topArm.position.set(0, 2.32, -0.2);
        const drillGroup = new THREE.Group();
        drillGroup.position.set(0, 1.25, 0.2);
        const cone = new THREE.Mesh(track(new THREE.ConeGeometry(0.48, 1.55, 10)), machineAccentMat);
        cone.rotation.x = Math.PI;
        drillGroup.add(cone);
        rotorOrDrill = drillGroup;
        machineAnchor.add(gantry, topArm, drillGroup);

        machineTesseract4D = createTesseract4D(0.52, accentHex, crateHex, !isSoftwareGl);
        machineTesseract4D.group.position.set(0, 1.5, -0.2);
        machineAnchor.add(machineTesseract4D.group);
      } else if (idx === 1) {
        // Crusher Dual Rollers + 4D Hyper-Press Core
        const body = new THREE.Mesh(
          track(new THREE.BoxGeometry(2.2, 1.5, 1.8)),
          steelMat,
        );
        body.position.set(0, 0.95, -0.2);
        const hopper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.65, 0.7, 12)), machineAccentMat);
        hopper.position.set(0, 1.85, -0.2);
        const drumA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.36, 1.1, 14)), steelMat);
        drumA.rotation.z = Math.PI / 2;
        drumA.position.set(0, 1.05, 0.35);
        const drumGroup = new THREE.Group();
        drumGroup.add(drumA);
        rotorOrDrill = drumGroup;
        machineAnchor.add(body, hopper, drumGroup);

        machineTesseract4D = createTesseract4D(0.56, accentHex, 0xf59e0b, !isSoftwareGl);
        machineTesseract4D.group.position.set(0, 1.45, 0.35);
        machineAnchor.add(machineTesseract4D.group);
      } else if (idx === 2) {
        // Smelter Induction Furnace + 4D Molten Plasma Core
        const furnace = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.85, 1.05, 1.55, 16)),
          steelMat,
        );
        furnace.position.set(0, 1.0, -0.2);
        const crucible = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.65, 0.48, 0.5, 14)),
          track(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xf97316, emissiveIntensity: 1.2 })),
        );
        crucible.position.set(0, 0.5, 0.45);
        const flameRing = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.55, 0.12, 8, 16)),
          machineAccentMat,
        );
        flameRing.position.set(0, 1.35, 0.45);
        flameRing.rotation.x = Math.PI / 2;
        rotorOrDrill = flameRing;
        machineAnchor.add(furnace, crucible, flameRing);

        machineTesseract4D = createTesseract4D(0.6, accentHex, 0xf97316, !isSoftwareGl);
        machineTesseract4D.group.position.set(0, 1.5, 0.45);
        machineAnchor.add(machineTesseract4D.group);
      } else if (idx === 3) {
        // Robotic Assembly Turntable + 4D Micro-Matrix Core
        const column = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.48, 1.2, 12)), steelMat);
        column.position.y = 0.8;
        const armGroup = new THREE.Group();
        armGroup.position.y = 1.45;
        const beam = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.2, 0.26)), machineAccentMat);
        beam.position.x = 0.65;
        armGroup.add(beam);
        rotorOrDrill = armGroup;
        machineAnchor.add(column, armGroup);

        machineTesseract4D = createTesseract4D(0.58, accentHex, crateHex, !isSoftwareGl);
        machineTesseract4D.group.position.set(0, 1.55, 0.25);
        machineAnchor.add(machineTesseract4D.group);
      } else if (idx === 4) {
        // Drone Terminal Catapult + 4D Telemetry Vector Core
        const ramp = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.2, 1.1)), machineAccentMat);
        ramp.position.set(0, 1.1, -0.1);
        ramp.rotation.z = -0.28;
        const dish = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.15, 0.2, 12)), steelMat);
        dish.position.set(-0.85, 1.9, -0.3);
        dish.rotation.x = 0.5;
        rotorOrDrill = dish;
        machineAnchor.add(ramp, dish);

        machineTesseract4D = createTesseract4D(0.62, accentHex, crateHex, !isSoftwareGl);
        machineTesseract4D.group.position.set(0.3, 1.55, 0.1);
        machineAnchor.add(machineTesseract4D.group);
      } else {
        // Floors 5..11 (Emerald Reactor, Cryo, Plasma, Nanite, Gravity, Orbital, Singularity)
        const cradle = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.85, 1.15, 0.42, 16)),
          steelMat,
        );
        cradle.position.y = 0.45;
        machineAnchor.add(cradle);

        for (const angle of [0, 2.09, 4.18]) {
          const px = Math.cos(angle) * 1.05;
          const pz = Math.sin(angle) * 1.05;
          const pylon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.09, 1.7, 8)), steelMat);
          pylon.position.set(px, 1.05, pz);
          const insulator = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 8, 8)), neonMat);
          insulator.position.set(px, 1.9, pz);
          machineAnchor.add(pylon, insulator);
        }

        machineTesseract4D = createTesseract4D(0.84, accentHex, crateHex, !isSoftwareGl);
        machineTesseract4D.group.position.set(0, 1.55, 0);
        machineAnchor.add(machineTesseract4D.group);
        rotorOrDrill = machineTesseract4D.group;

        // Secondary orbital counter-spinning blades
        const bladeRing = new THREE.Group();
        bladeRing.position.set(0, 1.55, 0);
        const finGeo = track(new THREE.BoxGeometry(2.3, 0.08, 0.22));
        const finA = new THREE.Mesh(finGeo, steelMat);
        const finB = new THREE.Mesh(finGeo, steelMat);
        finB.rotation.y = Math.PI / 2;
        bladeRing.add(finA, finB);
        machineAnchor.add(bladeRing);
        secondarySpin = bladeRing;
      }

      // Per-floor accent PointLight & volumetric spotlight beam
      const floorLight = new THREE.PointLight(accentHex, 2.8, 12);
      floorLight.position.set(-1.5, 2.45, 1.2);
      unlockedGroup.add(floorLight);

      const coneMat = track(
        new THREE.MeshBasicMaterial({
          color: accentHex,
          transparent: true,
          opacity: 0.09,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      const volumetricCone = new THREE.Mesh(volumetricConeGeo, coneMat);
      volumetricCone.position.set(-2.5, 1.45, 0.2);
      unlockedGroup.add(volumetricCone);

      // ==================== ARTICULATED 4D WORKER ("ЧЕЛИК В 4D") ====================
      const workerGroup = new THREE.Group();
      workerGroup.position.set(-1.45, 0.02, 0.85);
      unlockedGroup.add(workerGroup);

      // Anti-static safety operator floor mat
      const mat = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 0.02, 1.2)), hazardMat);
      mat.position.set(0, 0.01, 0.15);
      workerGroup.add(mat);

      // Ergonomic holographic console desk
      const consoleMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 }));
      const desk = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.72, 0.44)), consoleMat);
      desk.position.set(0, 0.36, -0.22);
      const screenMat = track(new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.95 }));
      const screen = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.34, 0.06)), screenMat);
      screen.position.set(0, 0.84, -0.29);
      screen.rotation.x = -0.32;
      const keyb = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.02, 0.18)), steelMat);
      keyb.position.set(0, 0.73, -0.15);
      workerGroup.add(desk, screen, keyb);

      // Worker 4D Micro-Tesseract Hologram (Floating right between the worker's hands!)
      const workerTesseract4D = createTesseract4D(0.24, accentHex, 0xffffff, !isSoftwareGl);
      workerTesseract4D.group.position.set(0, 1.02, -0.05);
      workerGroup.add(workerTesseract4D.group);

      // Articulated Worker Character Body
      const workerChar = new THREE.Group();
      workerChar.position.set(0, 0, 0.36);
      workerGroup.add(workerChar);

      const workerSuitMat = track(
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.25 }),
      );
      const bootMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }));
      const bootGeo = track(new THREE.BoxGeometry(0.14, 0.14, 0.22));
      const leftBoot = new THREE.Mesh(bootGeo, bootMat);
      leftBoot.position.set(-0.12, 0.07, 0);
      const rightBoot = new THREE.Mesh(bootGeo, bootMat);
      rightBoot.position.set(0.12, 0.07, 0);
      const legGeo = track(new THREE.CylinderGeometry(0.08, 0.09, 0.44, 8));
      const leftLeg = new THREE.Mesh(legGeo, workerSuitMat);
      leftLeg.position.set(-0.12, 0.34, 0);
      const rightLeg = new THREE.Mesh(legGeo, workerSuitMat);
      rightLeg.position.set(0.12, 0.34, 0);
      workerChar.add(leftBoot, rightBoot, leftLeg, rightLeg);

      // Torso Group (Breathing idle sway)
      const workerTorso = new THREE.Group();
      workerTorso.position.y = 0.58;
      workerChar.add(workerTorso);

      const chest = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.44, 0.26)), workerSuitMat);
      const chestBadge = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.09, 0.04)), neonMat);
      chestBadge.position.set(0, 0.05, 0.14);
      const shoulderL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.12, 0.22)), machineAccentMat);
      shoulderL.position.set(-0.25, 0.18, 0);
      const shoulderR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.12, 0.22)), machineAccentMat);
      shoulderR.position.set(0.25, 0.18, 0);
      const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.36, 0.15)), steelMat);
      pack.position.set(0, 0.05, -0.19);
      workerTorso.add(chest, chestBadge, shoulderL, shoulderR, pack);

      // Head & 4D Glowing Visor Group
      const workerHead = new THREE.Group();
      workerHead.position.set(0, 0.32, 0);
      workerTorso.add(workerHead);
      const headSkin = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 10, 10)), track(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 })));
      const helmet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 10)), machineAccentMat);
      helmet.position.y = 0.05;
      const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.08, 0.06)), neonMat);
      visor.position.set(0, 0.02, 0.13);
      workerHead.add(headSkin, helmet, visor);

      // Articulated Arms
      const workerLeftArm = new THREE.Group();
      workerLeftArm.position.set(-0.24, 0.16, 0);
      const armGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8));
      armGeo.rotateX(Math.PI / 4);
      const lArmMesh = new THREE.Mesh(armGeo, workerSuitMat);
      lArmMesh.position.set(0, -0.12, 0.1);
      workerLeftArm.add(lArmMesh);
      workerTorso.add(workerLeftArm);

      const workerRightArm = new THREE.Group();
      workerRightArm.position.set(0.24, 0.16, 0);
      const rArmMesh = new THREE.Mesh(armGeo, workerSuitMat);
      rArmMesh.position.set(0, -0.12, 0.1);
      workerRightArm.add(rArmMesh);
      workerTorso.add(workerRightArm);

      // Locked floor steel wireframe + clickable hologram unlock frame
      const lockedGroup = new THREE.Group();
      floorRoot.add(lockedGroup);

      const lockWire = new THREE.LineSegments(
        track(new THREE.EdgesGeometry(lockCageGeo)),
        track(new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.45 })),
      );
      lockWire.position.set(0, 1.25, 0);
      lockedGroup.add(lockWire);

      const lockFrameMesh = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.4, 1.15, 0.4)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: 0x0f172a,
            emissive: accentHex,
            emissiveIntensity: 0.45,
            metalness: 0.6,
            roughness: 0.3,
          }),
        ),
      );
      lockFrameMesh.position.set(0, 1.35, 0.8);
      lockFrameMesh.userData.unlockStationId = def.id;
      lockedGroup.add(lockFrameMesh);
      clickableMeshes.push(lockFrameMesh);

      floorHandles.push({
        stationId: def.id,
        floorIndex: idx,
        floorY,
        root: floorRoot,
        unlockedGroup,
        lockedGroup,
        lockFrameMesh,
        progressBarMesh: progressBar,
        crates,
        rotorOrDrill,
        secondarySpin,
        machineTesseract4D,
        workerTesseract4D,
        workerTorso,
        workerHead,
        workerLeftArm,
        workerRightArm,
        floorLight,
        volumetricCone,
        pulseTimer: 0,
      });
    });

    // Expose pulse trigger for upgrades
    onPulseEventRef.current = (stationId: string, _amount: number, isUpgrade = false) => {
      const target = floorHandles.find((f) => f.stationId === stationId);
      if (target && isUpgrade) {
        target.pulseTimer = 1.0;
      }
    };

    // ==================== 4. POINTER / WHEEL / RAYCASTER INTERACTION ====================
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let dragging = false;
    let movedDist = 0;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      movedDist = 0;
      prevX = e.clientX;
      prevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      movedDist += Math.hypot(dx, dy);

      // Horizontal drag rotates 3D orbit azimuth; vertical drag scrolls floors cleanly
      cameraTargetRef.current.yaw = THREE.MathUtils.clamp(
        cameraTargetRef.current.yaw - dx * 0.0045,
        -0.78,
        0.78,
      );
      cameraTargetRef.current.y = THREE.MathUtils.clamp(
        cameraTargetRef.current.y + dy * 0.032,
        MIN_CAM_Y,
        MAX_CAM_Y,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (movedDist > 7) return; // Dragged rather than clicked

      const rect = canvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        if (hitObj.userData.action === 'drone') {
          const drop = droneCbRef.current();
          const rubyTxt = drop.rubies > 0 ? ` +${drop.rubies} ♦!` : '';
          showToast(`Дрон пойман: +${formatMoney(drop.cash)} +${drop.gems} 💎${rubyTxt}`);
        } else if (typeof hitObj.userData.unlockStationId === 'string') {
          unlockCbRef.current(hitObj.userData.unlockStationId);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        cameraTargetRef.current.distance = THREE.MathUtils.clamp(
          cameraTargetRef.current.distance + e.deltaY * 0.015,
          12.5,
          29.0,
        );
      } else {
        cameraTargetRef.current.y = THREE.MathUtils.clamp(
          cameraTargetRef.current.y - e.deltaY * 0.025,
          MIN_CAM_Y,
          MAX_CAM_Y,
        );
      }
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('wheel', onWheel, { passive: false });

    // ResizeObserver for crisp layout sync
    const syncSize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(mount);

    // Pre-allocated animation state & vectors
    let currentCamY = cameraTargetRef.current.y;
    let currentYaw = cameraTargetRef.current.yaw;
    let currentDist = cameraTargetRef.current.distance;
    const lookTarget = new THREE.Vector3();

    let lastThemeApplied = '';
    let lastGfxApplied = '';
    let rafId = 0;
    let softwareTimerId = 0;
    const clock = new THREE.Clock();

    const stepAndRender = () => {
      const dt = Math.min(0.08, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;
      const gfx = gfxRef.current;
      const theme = themeRef.current;

      // Sync theme fog hex cleanly
      if (theme !== lastThemeApplied) {
        lastThemeApplied = theme;
        const tDef = THEME_BACKGROUNDS.find((t) => t.id === theme) ?? THEME_BACKGROUNDS[0];
        sceneFog.color.setHex(tDef.fogHex);
      }

      // Sync quality toggles cleanly
      if (gfx !== lastGfxApplied) {
        lastGfxApplied = gfx;
        const useRealistic = gfx === 'realistic';
        const useUltraPlus = gfx === 'realistic' || gfx === 'ultra';
        renderer.shadowMap.enabled = !isSoftwareGl && useRealistic;
        keyLight.castShadow = !isSoftwareGl && useRealistic;
        keyLight.intensity = useRealistic ? 2.45 : useUltraPlus ? 2.0 : 1.7;
        hemiLight.intensity = useRealistic ? 1.25 : 1.45;
        renderer.toneMappingExposure = useRealistic ? 1.18 : 1.05;
        sceneFog.density = useRealistic ? 0.012 : 0.006;
      }

      // Smooth camera interpolation
      const target = cameraTargetRef.current;
      currentCamY = THREE.MathUtils.lerp(currentCamY, target.y, 1 - Math.exp(-8 * dt));
      currentYaw = THREE.MathUtils.lerp(currentYaw, target.yaw, 1 - Math.exp(-8 * dt));
      currentDist = THREE.MathUtils.lerp(currentDist, target.distance, 1 - Math.exp(-8 * dt));

      const camX = Math.sin(currentYaw) * currentDist;
      const camZ = Math.cos(currentYaw) * currentDist;
      camera.position.set(camX, currentCamY + 2.6, camZ);
      lookTarget.set(0, currentCamY - 1.5, 0);
      camera.lookAt(lookTarget);

      // Update focused floor indicator without flooding React state
      const approxIdx = THREE.MathUtils.clamp(
        Math.round((-currentCamY - 1.5) / FLOOR_SPACING),
        0,
        STATIONS.length - 1,
      );
      setFocusedFloorIdx((prev) => (prev === approxIdx ? prev : approxIdx));

      // Surface HQ animations (radar, smoke, hauler truck, amber beacon, drone)
      radarGroup.rotation.y = elapsed * 0.9;
      hqBeaconLight.intensity = 2.4 + Math.sin(elapsed * 3.0) * 0.8;

      for (const puff of smokePuffs) {
        const cycle = (elapsed * 0.75 + puff.offset) % 3.0;
        puff.mesh.position.set(
          puff.stackX + Math.sin(elapsed + puff.offset) * 0.22,
          2.6 + cycle * 1.1,
          -1.6,
        );
        const s = 0.7 + cycle * 0.55;
        puff.mesh.scale.setScalar(s);
      }

      const truckX = Math.sin(elapsed * 0.55) * 4.4;
      const truckDir = Math.cos(elapsed * 0.55) >= 0 ? 1 : -1;
      truckGroup.position.x = truckX;
      truckGroup.rotation.y = truckDir > 0 ? 0 : Math.PI;
      for (const w of truckWheels) {
        w.rotation.z -= dt * 5 * truckDir;
      }

      // Drone figure-8 patrol above surface HQ
      droneGroup.position.x = Math.sin(elapsed * 0.85) * 5.2;
      droneGroup.position.y = 3.35 + Math.sin(elapsed * 2.1) * 0.35;
      droneGroup.position.z = 1.4 + Math.cos(elapsed * 0.85) * 1.1;
      droneGroup.rotation.z = -Math.cos(elapsed * 0.85) * 0.14;
      for (const r of droneRotors) {
        r.rotation.y += dt * 26;
      }

      // Elevator cab travels between unlocked floor 1 and deepest unlocked floor
      let deepestUnlocked = 0;
      for (const fh of floorHandles) {
        if (st.stations[fh.stationId]?.unlocked) deepestUnlocked = fh.floorIndex;
      }
      const elevTop = -FLOOR_SPACING * 0.6;
      const elevBot = -FLOOR_SPACING * (deepestUnlocked + 1);
      const elevNorm = 0.5 + 0.5 * Math.sin(elapsed * 0.65);
      elevatorCab.position.y = THREE.MathUtils.lerp(elevTop, elevBot, elevNorm);

      // Update all 12 Workshop Floors & 4D Cores
      const showVolumetric = gfx === 'realistic' || gfx === 'ultra';
      for (const fh of floorHandles) {
        const prog = st.stations[fh.stationId];
        const unlocked = Boolean(prog?.unlocked);
        fh.unlockedGroup.visible = unlocked;
        fh.lockedGroup.visible = !unlocked;

        if (!unlocked) {
          fh.lockFrameMesh.rotation.y = Math.sin(elapsed * 1.2 + fh.floorIndex) * 0.08;
          fh.progressBarMesh.scale.x = 0.12;
          continue;
        }

        const boostMult = (prog?.boostRemaining ?? 0) > 0 || st.feverRemaining > 0 ? 2.1 : 1.0;
        const cyc = prog?.cycleProgress ?? 0;
        fh.progressBarMesh.scale.x = Math.max(0.03, cyc);

        // Slide 3D cargo crates seamlessly across conveyor belt
        fh.crates.forEach((cr, ci) => {
          const t = (cyc + ci / 3) % 1;
          cr.position.x = -1.0 + t * 6.2;
          cr.position.y = 0.44 + Math.abs(Math.sin(t * Math.PI * 4)) * 0.04;
        });

        // Animate Machine 4D Core & Mechanical Components
        fh.machineTesseract4D.update(elapsed * 1.2 + fh.floorIndex * 0.7, boostMult);
        fh.rotorOrDrill.rotation.y += dt * 2.2 * boostMult;
        if (fh.secondarySpin) {
          fh.secondarySpin.rotation.y -= dt * 1.6 * boostMult;
        }

        // Animate Articulated Worker ("Челик в 4D") & 4D Hologram
        fh.workerTesseract4D.update(elapsed * 1.6 + fh.floorIndex * 0.5, boostMult);
        fh.workerTorso.position.y = 0.58 + Math.sin(elapsed * 2.4 + fh.floorIndex) * 0.012;
        fh.workerHead.rotation.y = Math.sin(elapsed * 0.85 + fh.floorIndex * 1.3) * 0.32;
        fh.workerLeftArm.rotation.x = -0.42 + Math.sin(elapsed * 7.5 + fh.floorIndex) * 0.07;
        fh.workerRightArm.rotation.x = -0.62 + Math.cos(elapsed * 4.2 + fh.floorIndex) * 0.06;
        fh.workerRightArm.rotation.y = Math.sin(elapsed * 3.1 + fh.floorIndex) * 0.08;

        // Upgrade flash + Realistic volumetric cone
        if (fh.pulseTimer > 0) {
          fh.pulseTimer = Math.max(0, fh.pulseTimer - dt * 1.8);
        }
        fh.floorLight.intensity = (gfx === 'realistic' ? 3.2 : 1.8) + fh.pulseTimer * 5.0;
        fh.volumetricCone.visible = showVolumetric;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        softwareTimerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(stepAndRender);
        }, 72);
      } else {
        rafId = window.requestAnimationFrame(stepAndRender);
      }
    };

    rafId = window.requestAnimationFrame(stepAndRender);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (softwareTimerId) window.clearTimeout(softwareTimerId);
      ro.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('wheel', onWheel);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      floorHandles.forEach((f) => {
        f.machineTesseract4D.dispose();
        f.workerTesseract4D.dispose();
      });
      Object.values(texBundles).forEach((b) => {
        b.map.dispose();
        b.bumpMap.dispose();
        b.roughnessMap.dispose();
      });
      Object.values(floorDeckMaterials).forEach((m) => m.dispose());
      loadedJpgs.forEach((t) => t.dispose());
      steelMat.dispose();
      hazardMat.dispose();
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [onPulseEventRef]);

  const jumpFloor = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(STATIONS.length - 1, focusedFloorIdx + delta));
    setFocusedFloorIdx(nextIdx);
    cameraTargetRef.current.y = THREE.MathUtils.clamp(-FLOOR_SPACING * nextIdx + 0.5, MIN_CAM_Y, MAX_CAM_Y);
  };

  const resetCamera = () => {
    cameraTargetRef.current = { y: 0.6, yaw: 0.34, pitch: 0.2, distance: 19.5 };
    setFocusedFloorIdx(0);
  };

  const view4DAngle = () => {
    cameraTargetRef.current.yaw = cameraTargetRef.current.yaw > 0.1 ? -0.58 : 0.62;
    cameraTargetRef.current.distance = 17.5;
  };

  const focusedDef = STATIONS[focusedFloorIdx] ?? STATIONS[0];
  const focusedProg = state.stations[focusedDef.id];
  const focusedRate = getStationIncomePerSec(focusedDef, state);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden select-none">
      {/* Dedicated Empty WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#091022]/90 p-4 text-center">
          <div className="max-w-xs rounded-xl border border-amber-400/40 bg-[#121c36] p-4 text-xs text-amber-100">
            3D-контекст WebGL временно недоступен. Обновите страницу или уменьшите качество графики в Настройках.
          </div>
        </div>
      )}

      {/* Top-Right Compact 3D/4D Mode & Floor Indicator */}
      <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-1.5">
        <div className="rounded-lg border border-cyan-400/35 bg-[#0a1329]/90 px-2.5 py-1 text-[11px] font-bold text-cyan-200 shadow">
          <span className="inline-flex items-center gap-1">
            <Box className="h-3.5 w-3.5 text-amber-300" />
            <span>
              4D Башня · Этаж {focusedFloorIdx + 1}/12:{' '}
              <span className="text-white">{focusedDef.name}</span>
            </span>
          </span>
          {focusedProg?.unlocked && (
            <span className="ml-2 font-mono-num text-emerald-300">
              +{formatMoney(focusedRate)}/с
            </span>
          )}
        </div>

        {toastText && (
          <div className="rounded-lg border border-amber-300/60 bg-[#1a1308]/95 px-3 py-1.5 font-mono-num text-xs font-extrabold text-amber-300 shadow-lg">
            {toastText}
          </div>
        )}
      </div>

      {/* Bottom-Left Compact 3D/4D Camera Controls (No backdrop-blur over WebGL!) */}
      <div className="absolute bottom-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => jumpFloor(-1)}
          title="Этаж выше"
          className="flex h-9 items-center gap-1 rounded-lg border border-cyan-400/30 bg-[#0b152d]/95 px-2.5 text-xs font-bold text-cyan-100 hover:border-amber-400/60"
        >
          <ChevronUp className="h-4 w-4" />
          <span className="hidden sm:inline">Выше</span>
        </button>
        <button
          type="button"
          onClick={() => jumpFloor(1)}
          title="Этаж ниже"
          className="flex h-9 items-center gap-1 rounded-lg border border-cyan-400/30 bg-[#0b152d]/95 px-2.5 text-xs font-bold text-cyan-100 hover:border-amber-400/60"
        >
          <ChevronDown className="h-4 w-4" />
          <span className="hidden sm:inline">Ниже</span>
        </button>
        <button
          type="button"
          onClick={view4DAngle}
          data-testid="cam-4d-btn"
          className="flex h-9 items-center gap-1 rounded-lg border border-fuchsia-400/40 bg-[#1a1033]/95 px-2.5 text-xs font-bold text-fuchsia-200 hover:border-fuchsia-300"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>4D Ракурс</span>
        </button>
        <button
          type="button"
          onClick={() => {
            cameraTargetRef.current.distance = Math.max(12.5, cameraTargetRef.current.distance - 2.5);
          }}
          aria-label="Приблизить"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/30 bg-[#0b152d]/95 text-cyan-100 hover:border-amber-400/60"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            cameraTargetRef.current.distance = Math.min(29, cameraTargetRef.current.distance + 2.5);
          }}
          aria-label="Отдалить"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/30 bg-[#0b152d]/95 text-cyan-100 hover:border-amber-400/60"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={resetCamera}
          aria-label="Сброс камеры"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/30 bg-[#0b152d]/95 text-cyan-100 hover:border-amber-400/60"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
