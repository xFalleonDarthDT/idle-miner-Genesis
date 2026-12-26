import * as THREE from 'three';
import type { StationTextureKind } from './economy';

export interface ProceduralTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

// 4D Tesseract topology: 16 vertices in R^4 and 32 edges (vertices differing in 1 bit)
const TESSERACT_VERTS_4D: [number, number, number, number][] = [];
for (let i = 0; i < 16; i++) {
  TESSERACT_VERTS_4D.push([
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
  ]);
}

const TESSERACT_EDGES: [number, number][] = [];
for (let i = 0; i < 16; i++) {
  for (let bit = 0; bit < 4; bit++) {
    const j = i ^ (1 << bit);
    if (i < j) TESSERACT_EDGES.push([i, j]);
  }
}

export interface Tesseract4DInstance {
  group: THREE.Group;
  update: (timeSec: number, speedMult: number) => void;
  dispose: () => void;
}

export function createTesseract4D(
  scale: number,
  wireHex: number,
  coreHex: number,
  realistic: boolean,
): Tesseract4DInstance {
  const group = new THREE.Group();

  // Pre-allocate typed buffer for 32 edges * 2 endpoints * 3 coords (zero per-frame allocations)
  const positions = new Float32Array(TESSERACT_EDGES.length * 6);
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const edgeMat = new THREE.LineBasicMaterial({
    color: wireHex,
    transparent: true,
    opacity: 0.92,
  });
  const lines = new THREE.LineSegments(edgeGeo, edgeMat);
  group.add(lines);

  // Inner optical / metallic 4D crystal core
  const coreGeo = new THREE.OctahedronGeometry(scale * 0.42, 0);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: coreHex,
    emissive: wireHex,
    emissiveIntensity: realistic ? 0.9 : 0.65,
    metalness: realistic ? 0.25 : 0.5,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    transmission: realistic ? 0.55 : 0,
    ior: 1.48,
    thickness: 0.5,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  group.add(coreMesh);

  // Outer 4D orbital torus gyro rings
  const ringGeo = new THREE.TorusGeometry(scale * 1.18, scale * 0.045, 10, 40);
  const ringMat = new THREE.MeshStandardMaterial({
    color: wireHex,
    emissive: wireHex,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.2,
  });
  const ringA = new THREE.Mesh(ringGeo, ringMat);
  const ringB = new THREE.Mesh(ringGeo, ringMat);
  ringB.rotation.x = Math.PI * 0.5;
  group.add(ringA, ringB);

  const projected: [number, number, number][] = Array.from({ length: 16 }, () => [0, 0, 0]);

  const update = (timeSec: number, speedMult: number) => {
    const aXW = timeSec * 0.85 * speedMult;
    const aYW = timeSec * 0.55 * speedMult;
    const aXZ = timeSec * 0.42 * speedMult;

    const cXW = Math.cos(aXW);
    const sXW = Math.sin(aXW);
    const cYW = Math.cos(aYW);
    const sYW = Math.sin(aYW);
    const cXZ = Math.cos(aXZ);
    const sXZ = Math.sin(aXZ);

    for (let i = 0; i < 16; i++) {
      let [x, y, z, w] = TESSERACT_VERTS_4D[i];

      // Rotate XW plane (4th dimension)
      const x1 = x * cXW - w * sXW;
      const w1 = x * sXW + w * cXW;
      x = x1;
      w = w1;

      // Rotate YW plane (4th dimension)
      const y1 = y * cYW - w * sYW;
      const w2 = y * sYW + w * cYW;
      y = y1;
      w = w2;

      // Rotate XZ plane (3D yaw)
      const x2 = x * cXZ - z * sXZ;
      const z1 = x * sXZ + z * cXZ;
      x = x2;
      z = z1;

      // 4D -> 3D stereographic projection
      const perspective4D = 2.45 / (2.45 - w * 0.88);
      projected[i][0] = x * perspective4D * scale;
      projected[i][1] = y * perspective4D * scale;
      projected[i][2] = z * perspective4D * scale;
    }

    const attr = edgeGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let e = 0; e < TESSERACT_EDGES.length; e++) {
      const [i, j] = TESSERACT_EDGES[e];
      const base = e * 6;
      arr[base] = projected[i][0];
      arr[base + 1] = projected[i][1];
      arr[base + 2] = projected[i][2];
      arr[base + 3] = projected[j][0];
      arr[base + 4] = projected[j][1];
      arr[base + 5] = projected[j][2];
    }
    attr.needsUpdate = true;

    coreMesh.rotation.y = timeSec * 1.4 * speedMult;
    coreMesh.rotation.z = timeSec * 0.9 * speedMult;
    ringA.rotation.x = timeSec * 0.7 * speedMult;
    ringA.rotation.y = timeSec * 0.5 * speedMult;
    ringB.rotation.y = -timeSec * 0.8 * speedMult;
    ringB.rotation.z = timeSec * 0.6 * speedMult;
  };

  const dispose = () => {
    edgeGeo.dispose();
    edgeMat.dispose();
    coreGeo.dispose();
    coreMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  };

  return { group, update, dispose };
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextureBundle(
  kind: StationTextureKind | 'steel' | 'hazard',
  anisotropy = 4,
): ProceduralTextureBundle {
  const size = 512;
  const [albedo, aCtx] = makeCanvas(size);
  const [bump, bCtx] = makeCanvas(size);
  const [rough, rCtx] = makeCanvas(size);

  if (kind === 'hazard') {
    aCtx.fillStyle = '#eab308';
    aCtx.fillRect(0, 0, size, size);
    aCtx.fillStyle = '#18181b';
    for (let i = -size; i < size * 2; i += 64) {
      aCtx.beginPath();
      aCtx.moveTo(i, 0);
      aCtx.lineTo(i + 32, 0);
      aCtx.lineTo(i + 32 - size, size);
      aCtx.lineTo(i - size, size);
      aCtx.closePath();
      aCtx.fill();
    }
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#888888';
    rCtx.fillRect(0, 0, size, size);
    return {
      map: configureTexture(albedo, 6, 1, true, anisotropy),
      bumpMap: configureTexture(bump, 6, 1, false, anisotropy),
      roughnessMap: configureTexture(rough, 6, 1, false, anisotropy),
    };
  }

  if (kind === 'steel') {
    aCtx.fillStyle = '#334155';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#555555';
    rCtx.fillRect(0, 0, size, size);

    // Brushed lines + diamond plate studs
    for (let y = 0; y < size; y += 4) {
      const shade = 45 + ((y * 17) % 18);
      aCtx.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 26})`;
      aCtx.fillRect(0, y, size, 2);
    }
    for (let y = 16; y < size; y += 32) {
      for (let x = 16; x < size; x += 32) {
        aCtx.save();
        aCtx.translate(x, y);
        aCtx.rotate((x + y) % 64 === 0 ? 0.78 : -0.78);
        aCtx.fillStyle = '#64748b';
        aCtx.fillRect(-7, -2, 14, 4);
        aCtx.restore();

        bCtx.save();
        bCtx.translate(x, y);
        bCtx.rotate((x + y) % 64 === 0 ? 0.78 : -0.78);
        bCtx.fillStyle = '#dcdcdc';
        bCtx.fillRect(-7, -2, 14, 4);
        bCtx.restore();
      }
    }
    return {
      map: configureTexture(albedo, 3, 2, true, anisotropy),
      bumpMap: configureTexture(bump, 3, 2, false, anisotropy),
      roughnessMap: configureTexture(rough, 3, 2, false, anisotropy),
    };
  }

  // Workshop floors: quarry, concrete, iridescent, foundry
  const palettes: Record<
    StationTextureKind,
    { base: string; panel: string; seam: string; glow: string; rough: string }
  > = {
    quarry: {
      base: '#2b241d',
      panel: '#3d3124',
      seam: '#1a140f',
      glow: '#f59e0b',
      rough: '#b8b8b8',
    },
    concrete: {
      base: '#1e293b',
      panel: '#2b3b52',
      seam: '#0f172a',
      glow: '#38bdf8',
      rough: '#969696',
    },
    iridescent: {
      base: '#18183b',
      panel: '#252159',
      seam: '#0b0c22',
      glow: '#38bdf8',
      rough: '#585858',
    },
    foundry: {
      base: '#26142e',
      panel: '#3a1a42',
      seam: '#14091a',
      glow: '#e879f9',
      rough: '#666666',
    },
  };

  const p = palettes[kind];
  aCtx.fillStyle = p.base;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = p.rough;
  rCtx.fillRect(0, 0, size, size);

  // Tiled industrial panels with recessed seams & corner rivets
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      aCtx.fillStyle = p.panel;
      aCtx.fillRect(gx + 5, gy + 5, step - 10, step - 10);

      // Subtle mineral/grain speckles
      for (let k = 0; k < 28; k++) {
        const px = gx + 10 + ((k * 43 + gx) % (step - 20));
        const py = gy + 10 + ((k * 71 + gy) % (step - 20));
        aCtx.fillStyle = k % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.18)';
        aCtx.fillRect(px, py, 5, 3);
        bCtx.fillStyle = k % 2 === 0 ? '#a8a8a8' : '#585858';
        bCtx.fillRect(px, py, 5, 3);
      }

      // Panel border bevel + glow strip
      aCtx.strokeStyle = p.seam;
      aCtx.lineWidth = 5;
      aCtx.strokeRect(gx + 2, gy + 2, step - 4, step - 4);

      bCtx.strokeStyle = '#303030';
      bCtx.lineWidth = 6;
      bCtx.strokeRect(gx + 2, gy + 2, step - 4, step - 4);

      rCtx.strokeStyle = '#d4d4d4';
      rCtx.lineWidth = 4;
      rCtx.strokeRect(gx + 2, gy + 2, step - 4, step - 4);

      // Neon / ember conduit seams for iridescent & foundry
      if (kind === 'iridescent' || kind === 'foundry') {
        aCtx.fillStyle = p.glow;
        aCtx.globalAlpha = 0.28;
        aCtx.fillRect(gx + 14, gy + step - 10, step - 28, 3);
        aCtx.globalAlpha = 1;
      }

      // Rivets in corners
      const rivets = [
        [gx + 12, gy + 12],
        [gx + step - 12, gy + 12],
        [gx + 12, gy + step - 12],
        [gx + step - 12, gy + step - 12],
      ];
      for (const [rx, ry] of rivets) {
        aCtx.fillStyle = 'rgba(255,255,255,0.22)';
        aCtx.beginPath();
        aCtx.arc(rx, ry, 3, 0, Math.PI * 2);
        aCtx.fill();

        bCtx.fillStyle = '#ffffff';
        bCtx.beginPath();
        bCtx.arc(rx, ry, 3, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  return {
    map: configureTexture(albedo, 3, 2, true, anisotropy),
    bumpMap: configureTexture(bump, 3, 2, false, anisotropy),
    roughnessMap: configureTexture(rough, 3, 2, false, anisotropy),
  };
}
