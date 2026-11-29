import * as THREE from 'three';
import {
  ARENA_BOUND,
  ARENA_COLLIDERS,
  ArenaCollider,
  BoxCollider,
  RampCollider,
} from '../physics/characterBody3D';
import {
  createPlatformLabelTexture,
  createPrototypeGridTexture,
} from './proceduralAssets';

export interface ArenaSceneObjects {
  group: THREE.Group;
  spawnRing: THREE.Mesh;
  pulseRing: THREE.Mesh;
  pulseRingMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function buildArenaScene(maxAnisotropy: number): ArenaSceneObjects {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Extended horizon ground floor (160m x 160m) so horizon blends into atmospheric fog
  const floorTex = track(
    createPrototypeGridTexture(maxAnisotropy, {
      baseHex: '#1b2230',
      majorHex: '#334155',
      minorHex: '#242e40',
      repeatX: 80,
      repeatY: 80,
    })
  );

  const groundGeo = track(new THREE.PlaneGeometry(160, 160));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Playable zone perimeter trim line (offset Y + 0.008 to prevent Z-fighting)
  const boundarySize = ARENA_BOUND * 2;
  const perimeterGeo = track(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(boundarySize, 0.04, boundarySize))
  );
  const perimeterMat = track(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
    })
  );
  const perimeterLine = new THREE.LineSegments(perimeterGeo, perimeterMat);
  perimeterLine.position.y = 0.02;
  group.add(perimeterLine);

  // Instanced boundary bollards around playable range
  const bollardPositions: Array<[number, number]> = [];
  const step = 4.4;
  for (let p = -ARENA_BOUND; p <= ARENA_BOUND + 0.01; p += step) {
    bollardPositions.push([p, -ARENA_BOUND]);
    bollardPositions.push([p, ARENA_BOUND]);
    if (Math.abs(p) < ARENA_BOUND - 0.1) {
      bollardPositions.push([-ARENA_BOUND, p]);
      bollardPositions.push([ARENA_BOUND, p]);
    }
  }

  const bollardGeo = track(new THREE.CylinderGeometry(0.11, 0.14, 0.65, 10));
  bollardGeo.translate(0, 0.325, 0);
  const bollardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.55,
    })
  );
  const bollardInstanced = new THREE.InstancedMesh(
    bollardGeo,
    bollardMat,
    bollardPositions.length
  );
  bollardInstanced.castShadow = true;
  bollardInstanced.receiveShadow = true;

  const dummy = new THREE.Object3D();
  bollardPositions.forEach(([x, z], idx) => {
    dummy.position.set(x, 0, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bollardInstanced.setMatrixAt(idx, dummy.matrix);
  });
  bollardInstanced.instanceMatrix.needsUpdate = true;
  bollardInstanced.computeBoundingSphere();
  group.add(bollardInstanced);

  // Subtle distant architectural monoliths outside the test range for horizon scale
  const monolithGeo = track(new THREE.BoxGeometry(1, 1, 1));
  monolithGeo.translate(0, 0.5, 0);
  const monolithMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161d29,
      roughness: 0.9,
      metalness: 0.1,
    })
  );
  const monolithSpecs = [
    [-34, -36, 7, 11, 5],
    [-16, -42, 11, 16, 6],
    [18, -39, 8, 13, 7],
    [38, -32, 6, 9, 6],
    [-40, 12, 6, 8, 9],
    [41, 18, 7, 12, 8],
    [-22, 39, 9, 10, 6],
    [24, 41, 10, 14, 5],
  ];
  const monolithInstanced = new THREE.InstancedMesh(
    monolithGeo,
    monolithMat,
    monolithSpecs.length
  );
  monolithSpecs.forEach(([x, z, w, h, d], idx) => {
    dummy.position.set(x, 0, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    monolithInstanced.setMatrixAt(idx, dummy.matrix);
  });
  monolithInstanced.instanceMatrix.needsUpdate = true;
  monolithInstanced.computeBoundingSphere();
  group.add(monolithInstanced);

  // Spawn marker ring at (0, 0, 1.8)
  const spawnGeo = track(new THREE.RingGeometry(0.58, 0.68, 36));
  spawnGeo.rotateX(-Math.PI / 2);
  const spawnMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const spawnRing = new THREE.Mesh(spawnGeo, spawnMat);
  spawnRing.position.set(0, 0.015, 1.8);
  group.add(spawnRing);

  // Landing feedback pulse ring
  const pulseGeo = track(new THREE.RingGeometry(0.32, 0.44, 32));
  pulseGeo.rotateX(-Math.PI / 2);
  const pulseRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const pulseRing = new THREE.Mesh(pulseGeo, pulseRingMat);
  pulseRing.position.set(0, 0.025, 0);
  pulseRing.visible = false;
  group.add(pulseRing);

  // Build each collider mesh
  ARENA_COLLIDERS.forEach((col: ArenaCollider) => {
    if (col.kind === 'box') {
      buildBoxMesh(col, group, maxAnisotropy, track);
    } else {
      buildRampMesh(col, group, maxAnisotropy, track);
    }
  });

  return {
    group,
    spawnRing,
    pulseRing,
    pulseRingMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function buildBoxMesh(
  col: BoxCollider,
  group: THREE.Group,
  maxAnisotropy: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): void {
  const w = col.maxX - col.minX;
  const h = col.maxY - col.minY;
  const d = col.maxZ - col.minZ;
  const cx = (col.minX + col.maxX) * 0.5;
  const cy = (col.minY + col.maxY) * 0.5;
  const cz = (col.minZ + col.maxZ) * 0.5;

  const palette = {
    neutral: { base: '#2b3547', major: '#475569', minor: '#334155', accent: '#64748b' },
    slate: { base: '#273142', major: '#475569', minor: '#313d52', accent: '#94a3b8' },
    teal: { base: '#19353c', major: '#14b8a6', minor: '#1e4a52', accent: '#2dd4bf' },
    amber: { base: '#3d2c1c', major: '#f59e0b', minor: '#543c24', accent: '#fbbf24' },
  }[col.accent ?? 'neutral'];

  const tex = track(
    createPrototypeGridTexture(maxAnisotropy, {
      baseHex: palette.base,
      majorHex: palette.major,
      minorHex: palette.minor,
      repeatX: Math.max(1, Math.round(w)),
      repeatY: Math.max(1, Math.round(d)),
    })
  );

  const geo = track(new THREE.BoxGeometry(w, h, d));
  const mat = track(
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.68,
      metalness: 0.14,
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Subtle top bevel/trim outline
  const edgeGeo = track(new THREE.EdgesGeometry(geo));
  const edgeMat = track(
    new THREE.LineBasicMaterial({
      color: palette.accent,
      transparent: true,
      opacity: 0.45,
    })
  );
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  mesh.add(edges);

  if (col.label) {
    const labelTex = track(createPlatformLabelTexture(col.label, palette.accent, maxAnisotropy));
    const labelGeo = track(new THREE.PlaneGeometry(1.15, 0.575));
    const labelMat = track(
      new THREE.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.rotation.x = -Math.PI / 2;
    labelMesh.position.set(cx, col.maxY + 0.022, cz);
    group.add(labelMesh);
  }
}

function buildRampMesh(
  col: RampCollider,
  group: THREE.Group,
  maxAnisotropy: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): void {
  const w = col.maxX - col.minX;
  const h = col.maxY - col.minY;
  const d = col.maxZ - col.minZ;
  const cx = (col.minX + col.maxX) * 0.5;
  const cz = (col.minZ + col.maxZ) * 0.5;

  // Build wedge shape in XY, extrude along Z or X depending on riseToward
  const shape = new THREE.Shape();
  // For riseToward === 'z-': low at +Z (maxZ), high at -Z (minZ)
  shape.moveTo(0, 0);
  shape.lineTo(d, 0);
  shape.lineTo(d, h);
  shape.closePath();

  const geo = track(
    new THREE.ExtrudeGeometry(shape, {
      depth: w,
      bevelEnabled: false,
    })
  );

  // Orient so X runs [0..w] -> [-w/2..w/2], and Z runs low (+d/2) to high (-d/2)
  geo.rotateY(Math.PI / 2);
  geo.translate(-w / 2, col.minY, d / 2);

  const tex = track(
    createPrototypeGridTexture(maxAnisotropy, {
      baseHex: '#1c2f3a',
      majorHex: '#38bdf8',
      minorHex: '#254252',
      repeatX: 1,
      repeatY: 1,
    })
  );
  tex.repeat.set(0.5, 0.5);

  const mat = track(
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.6,
      metalness: 0.16,
    })
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(cx, 0, cz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const edgeGeo = track(new THREE.EdgesGeometry(geo));
  const edgeMat = track(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.5,
    })
  );
  mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
}
