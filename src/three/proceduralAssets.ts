import * as THREE from 'three';
import { CHARACTER_HEIGHT, CHARACTER_RADIUS } from '../physics/characterBody3D';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  collisionShape: THREE.Group;
  floorRing: THREE.Mesh;
  floorRingMat: THREE.MeshBasicMaterial;
  contactShadow: THREE.Mesh;
  contactShadowMat: THREE.MeshBasicMaterial;
  velocityArrow: THREE.ArrowHelper;
  dispose: () => void;
}

/**
 * Generates a crisp procedural prototyping grid texture (inspired by Godot's test grid).
 */
export function createPrototypeGridTexture(
  maxAnisotropy: number,
  options: {
    baseHex: string;
    majorHex: string;
    minorHex: string;
    repeatX?: number;
    repeatY?: number;
  }
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = options.baseHex;
  ctx.fillRect(0, 0, size, size);

  // Minor 4x4 subdivisions
  ctx.strokeStyle = options.minorHex;
  ctx.lineWidth = 2;
  const step = size / 4;
  for (let i = 1; i < 4; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major outer meter border
  ctx.strokeStyle = options.majorHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, size, size);

  // Subtle corner ticks
  ctx.fillStyle = options.majorHex;
  ctx.fillRect(0, 0, 12, 12);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a clean height / label decal texture for test platforms.
 */
export function createPlatformLabelTexture(
  label: string,
  accentColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(12, 24, 232, 80, 12);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(5, 8, 15, 0.55)');
  grad.addColorStop(0.55, 'rgba(5, 8, 15, 0.22)');
  grad.addColorStop(1, 'rgba(5, 8, 15, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a composite 11-part procedural kinematic character rig grounded at bottom-center (y = 0).
 */
export function buildExplorerCharacter(variant: 'player' | 'follower' = 'player'): CharacterRig {
  const isFollower = variant === 'follower';
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Calibrated PBR materials with >= 0.25 roughness/metalness contrast
  const ceramicMat = track(
    new THREE.MeshStandardMaterial({
      color: isFollower ? 0x1e2533 : 0xe2e8f0,
      roughness: isFollower ? 0.45 : 0.58,
      metalness: isFollower ? 0.35 : 0.1,
    })
  );
  const slateShellMat = track(
    new THREE.MeshStandardMaterial({
      color: isFollower ? 0x0f172a : 0x334155,
      roughness: 0.52,
      metalness: 0.28,
    })
  );
  const brushedSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: isFollower ? 0x64748b : 0x94a3b8,
      roughness: 0.22,
      metalness: 0.88,
    })
  );
  const accentBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: isFollower ? 0xd97706 : 0x0284c7,
      roughness: 0.35,
      metalness: 0.25,
    })
  );
  const visorMat = track(
    new THREE.MeshStandardMaterial({
      color: isFollower ? 0xfbbf24 : 0x38bdf8,
      emissive: isFollower ? 0xf59e0b : 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.15,
      metalness: 0.2,
    })
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.08,
    })
  );

  // 1. Beveled extruded torso armor shell (Primary silhouette)
  const torsoShape = new THREE.Shape();
  torsoShape.moveTo(-0.22, -0.22);
  torsoShape.lineTo(0.22, -0.22);
  torsoShape.lineTo(0.26, 0.18);
  torsoShape.lineTo(0.18, 0.26);
  torsoShape.lineTo(-0.18, 0.26);
  torsoShape.lineTo(-0.26, 0.18);
  torsoShape.closePath();

  const torsoGeo = track(
    new THREE.ExtrudeGeometry(torsoShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    })
  );
  torsoGeo.center();
  const torsoMesh = new THREE.Mesh(torsoGeo, ceramicMat);
  torsoMesh.position.set(0, 0.96, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(torsoMesh);

  // 2. Chest core plate (Secondary accent)
  const chestPlateGeo = track(new THREE.BoxGeometry(0.26, 0.22, 0.06));
  const chestPlate = new THREE.Mesh(chestPlateGeo, accentBlueMat);
  chestPlate.position.set(0, 1.0, 0.165);
  chestPlate.castShadow = true;
  bodyPivot.add(chestPlate);

  // 3. Pelvis / hip chassis
  const pelvisGeo = track(new THREE.CylinderGeometry(0.19, 0.16, 0.18, 12));
  const pelvis = new THREE.Mesh(pelvisGeo, slateShellMat);
  pelvis.position.set(0, 0.64, 0);
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  // 4. Backpack gyro stabilizer module
  const packGeo = track(new THREE.BoxGeometry(0.28, 0.34, 0.15));
  const pack = new THREE.Mesh(packGeo, slateShellMat);
  pack.position.set(0, 0.98, -0.21);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const packCoreGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16));
  packCoreGeo.rotateX(Math.PI / 2);
  const packCore = new THREE.Mesh(packCoreGeo, brushedSteelMat);
  packCore.position.set(0, 0.99, -0.29);
  bodyPivot.add(packCore);

  // 5. Head assembly (Helmet, visor, antenna)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  bodyPivot.add(headGroup);

  const helmetGeo = track(new THREE.BoxGeometry(0.38, 0.34, 0.36));
  const helmet = new THREE.Mesh(helmetGeo, ceramicMat);
  helmet.castShadow = true;
  helmet.receiveShadow = true;
  headGroup.add(helmet);

  const browGeo = track(new THREE.BoxGeometry(0.4, 0.07, 0.38));
  const brow = new THREE.Mesh(browGeo, accentBlueMat);
  brow.position.set(0, 0.11, 0);
  brow.castShadow = true;
  headGroup.add(brow);

  const visorGeo = track(new THREE.BoxGeometry(0.32, 0.11, 0.04));
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, -0.01, 0.175);
  headGroup.add(visor);

  const antennaStemGeo = track(new THREE.CylinderGeometry(0.014, 0.018, 0.15, 8));
  const antennaStem = new THREE.Mesh(antennaStemGeo, brushedSteelMat);
  antennaStem.position.set(0.14, 0.22, -0.05);
  headGroup.add(antennaStem);

  const antennaTipGeo = track(new THREE.SphereGeometry(0.032, 12, 10));
  const antennaTip = new THREE.Mesh(antennaTipGeo, visorMat);
  antennaTip.position.set(0.14, 0.3, -0.05);
  headGroup.add(antennaTip);

  // 6 & 7. Articulated Arms (Shoulder collar + forearm + hand)
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.32, 1.14, 0);

    const pauldronGeo = track(new THREE.SphereGeometry(0.095, 14, 12));
    const pauldron = new THREE.Mesh(pauldronGeo, accentBlueMat);
    pauldron.castShadow = true;
    armPivot.add(pauldron);

    const upperArmGeo = track(new THREE.CylinderGeometry(0.055, 0.05, 0.28, 12));
    const upperArm = new THREE.Mesh(upperArmGeo, brushedSteelMat);
    upperArm.position.set(0, -0.16, 0);
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const gauntletGeo = track(new THREE.BoxGeometry(0.11, 0.18, 0.12));
    const gauntlet = new THREE.Mesh(gauntletGeo, slateShellMat);
    gauntlet.position.set(0, -0.34, 0.02);
    gauntlet.castShadow = true;
    armPivot.add(gauntlet);

    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPivot.add(leftArm, rightArm);

  // 8 & 9. Articulated Legs (Hip joint + shin + grounded boot at y = 0)
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.12, 0.56, 0);

    const thighGeo = track(new THREE.CylinderGeometry(0.068, 0.06, 0.34, 12));
    const thigh = new THREE.Mesh(thighGeo, brushedSteelMat);
    thigh.position.set(0, -0.2, 0);
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneeGeo = track(new THREE.SphereGeometry(0.066, 12, 10));
    const knee = new THREE.Mesh(kneeGeo, slateShellMat);
    knee.position.set(0, -0.34, 0.01);
    legPivot.add(knee);

    // Boot sits from y = -0.56 to -0.44 relative to legPivot (y=0 in world when standing!)
    const bootGeo = track(new THREE.BoxGeometry(0.145, 0.13, 0.24));
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.495, 0.035);
    boot.castShadow = true;
    boot.receiveShadow = true;
    legPivot.add(boot);

    return legPivot;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // 10. Visible CollisionShape3D wireframe capsule (Godot debug style)
  const collisionShape = new THREE.Group();
  const capsuleGeo = track(
    new THREE.CapsuleGeometry(
      CHARACTER_RADIUS,
      CHARACTER_HEIGHT - CHARACTER_RADIUS * 2,
      8,
      16
    )
  );
  const wireframeGeo = track(new THREE.WireframeGeometry(capsuleGeo));
  const wireframeMat = track(
    new THREE.LineBasicMaterial({
      color: isFollower ? 0xf59e0b : 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    })
  );
  const wireframeLines = new THREE.LineSegments(wireframeGeo, wireframeMat);
  wireframeLines.position.y = CHARACTER_HEIGHT / 2;
  collisionShape.add(wireframeLines);
  root.add(collisionShape);

  // 11. Grounded floor ring + soft radial contact shadow
  const floorRingGeo = track(new THREE.RingGeometry(0.39, 0.46, 32));
  floorRingGeo.rotateX(-Math.PI / 2);
  const floorRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
  floorRing.position.y = 0.018;
  root.add(floorRing);

  const contactShadowTex = track(createRadialShadowTexture());
  const contactShadowGeo = track(new THREE.PlaneGeometry(1.35, 1.35));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // Velocity vector arrow helper (mounted to root, updated in world/local space)
  const velocityArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, 0.9, 0),
    0.01,
    0xf59e0b,
    0.22,
    0.12
  );
  velocityArrow.visible = false;
  root.add(velocityArrow);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    collisionShape,
    floorRing,
    floorRingMat,
    contactShadow,
    contactShadowMat,
    velocityArrow,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export interface ChaseGizmo {
  group: THREE.Group;
  stopRing: THREE.Mesh;
  stopRingMat: THREE.MeshBasicMaterial;
  targetLine: THREE.Line;
  targetLinePos: THREE.BufferAttribute;
  targetLineMat: THREE.LineBasicMaterial;
  dispose: () => void;
}

/**
 * Visualizes the Follower's `direction.length() > stopDistance` radius & target vector in 3D space.
 */
export function buildChaseGizmo(): ChaseGizmo {
  const group = new THREE.Group();

  // Unit-radius ring (scale dynamically to stopDistance)
  const ringGeo = new THREE.RingGeometry(0.97, 1.0, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const stopRingMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const stopRing = new THREE.Mesh(ringGeo, stopRingMat);
  stopRing.position.y = 0.02;
  group.add(stopRing);

  const linePositions = new Float32Array(6);
  const lineGeo = new THREE.BufferGeometry();
  const targetLinePos = new THREE.BufferAttribute(linePositions, 3);
  lineGeo.setAttribute('position', targetLinePos);
  const targetLineMat = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.72,
  });
  const targetLine = new THREE.Line(lineGeo, targetLineMat);
  targetLine.frustumCulled = false;
  group.add(targetLine);

  return {
    group,
    stopRing,
    stopRingMat,
    targetLine,
    targetLinePos,
    targetLineMat,
    dispose: () => {
      ringGeo.dispose();
      stopRingMat.dispose();
      lineGeo.dispose();
      targetLineMat.dispose();
    },
  };
}

