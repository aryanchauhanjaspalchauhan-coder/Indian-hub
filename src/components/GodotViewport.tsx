import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ARENA_COLLIDERS,
  CharacterTelemetry,
  createInitialFollowerState,
  createInitialSimulationState,
  FollowerParams,
  FollowerTelemetry,
  InputState,
  PhysicsParams,
  stepCharacterBody3D,
  stepFollowerBody3D,
} from '../physics/characterBody3D';
import { buildArenaScene } from '../three/arenaBuilder';
import { buildChaseGizmo, buildExplorerCharacter } from '../three/proceduralAssets';

export type CameraPreset = 'chase' | 'iso' | 'side';

export interface VirtualInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpQueued: boolean;
}

interface GodotViewportProps {
  params: PhysicsParams;
  followerParams: FollowerParams;
  showCollisionShape: boolean;
  showVelocityVector: boolean;
  showChaseGizmo: boolean;
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
  resetTrigger: number;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  onTelemetry: (telemetry: CharacterTelemetry) => void;
  onFollowerTelemetry: (telemetry: FollowerTelemetry) => void;
  onActiveKeysChange: (keys: {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
    jump: boolean;
  }) => void;
}

// Pre-allocated math helpers (Zero GC in render loop)
const _targetDelta = new THREE.Vector3();
const _velDir = new THREE.Vector3();
const _desiredCamOffset = new THREE.Vector3();
const _currentCamOffset = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const PRESET_OFFSETS: Record<CameraPreset, THREE.Vector3> = {
  chase: new THREE.Vector3(0, 4.6, 8.2),
  iso: new THREE.Vector3(8.5, 8.2, 8.5),
  side: new THREE.Vector3(10.5, 3.0, 0.5),
};

export const GodotViewport: React.FC<GodotViewportProps> = ({
  params,
  followerParams,
  showCollisionShape,
  showVelocityVector,
  showChaseGizmo,
  cameraPreset,
  cameraPresetTrigger,
  resetTrigger,
  virtualInputRef,
  onTelemetry,
  onFollowerTelemetry,
  onActiveKeysChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store reactive props in refs so WebGLRenderer initializes once and never tears down
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const followerParamsRef = useRef(followerParams);
  followerParamsRef.current = followerParams;

  const showCollisionRef = useRef(showCollisionShape);
  showCollisionRef.current = showCollisionShape;

  const showVelocityRef = useRef(showVelocityVector);
  showVelocityRef.current = showVelocityVector;

  const showChaseGizmoRef = useRef(showChaseGizmo);
  showChaseGizmoRef.current = showChaseGizmo;

  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;

  const onFollowerTelemetryRef = useRef(onFollowerTelemetry);
  onFollowerTelemetryRef.current = onFollowerTelemetry;

  const onActiveKeysRef = useRef(onActiveKeysChange);
  onActiveKeysRef.current = onActiveKeysChange;

  const presetGoalRef = useRef<{ active: boolean; offset: THREE.Vector3 }>({
    active: false,
    offset: PRESET_OFFSETS.chase.clone(),
  });

  const simRef = useRef(createInitialSimulationState());
  const followerSimRef = useRef(createInitialFollowerState());
  const prevCharPosRef = useRef(new THREE.Vector3(0, 0, 1.8));
  const resetQueueRef = useRef(false);

  useEffect(() => {
    if (cameraPresetTrigger > 0) {
      presetGoalRef.current = {
        active: true,
        offset: PRESET_OFFSETS[cameraPreset].clone(),
      };
    }
  }, [cameraPreset, cameraPresetTrigger]);

  useEffect(() => {
    if (resetTrigger > 0) {
      resetQueueRef.current = true;
    }
  }, [resetTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const bgHex = 0x0f1520;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.017);

    // Mandatory Studio Environment Reflection via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 180);
    camera.position.set(0, 4.6, 10.0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 3.2;
    controls.maxDistance = 28;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 1.0, 1.8);
    controls.update();

    const onControlStart = () => {
      presetGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // 3-Point Balanced Studio Lighting (warm key + cool hemi + subtle rim)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.72);
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
    keyLight.position.set(14, 22, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    const shadowBound = 24;
    keyLight.shadow.camera.left = -shadowBound;
    keyLight.shadow.camera.right = shadowBound;
    keyLight.shadow.camera.top = shadowBound;
    keyLight.shadow.camera.bottom = -shadowBound;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-14, 10, -16);
    scene.add(rimLight);

    // Build Arena & Composite Character Rig
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const arena = buildArenaScene(maxAniso);
    scene.add(arena.group);

    const character = buildExplorerCharacter('player');
    character.root.position.set(0, 0, 1.8);
    scene.add(character.root);

    const followerRig = buildExplorerCharacter('follower');
    followerRig.root.position.set(
      followerSimRef.current.px,
      followerSimRef.current.py,
      followerSimRef.current.pz
    );
    scene.add(followerRig.root);

    const chaseGizmo = buildChaseGizmo();
    scene.add(chaseGizmo.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Keyboard state tracking
    const pressedCodes = new Set<string>();
    let keyboardJumpQueued = false;

    const isInputFocused = (): boolean => {
      const active = document.activeElement;
      if (!active) return false;
      const tag = active.tagName.toLowerCase();
      return tag === 'textarea' || tag === 'input' || (active as HTMLElement).isContentEditable;
    };

    const syncKeyState = () => {
      const left = pressedCodes.has('KeyA') || pressedCodes.has('ArrowLeft');
      const right = pressedCodes.has('KeyD') || pressedCodes.has('ArrowRight');
      const up = pressedCodes.has('KeyW') || pressedCodes.has('ArrowUp');
      const down = pressedCodes.has('KeyS') || pressedCodes.has('ArrowDown');
      const jump = pressedCodes.has('Space') || pressedCodes.has('Enter');
      onActiveKeysRef.current({ left, right, up, down, jump });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputFocused()) return;
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
        keyboardJumpQueued = true;
      }
      pressedCodes.add(e.code);
      syncKeyState();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedCodes.delete(e.code);
      syncKeyState();
    };

    const onBlur = () => {
      pressedCodes.clear();
      syncKeyState();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // ResizeObserver for clean container sizing
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Simulation & animation state
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let accumulator = 0;
    const fixedDt = 1 / 60;
    let landingSquash = 0;
    let pulseProgress = 1;
    let telemetryTimer = 0;

    let latestTelemetry = stepCharacterBody3D(
      simRef.current,
      { left: false, right: false, up: false, down: false, jumpJustPressed: false },
      paramsRef.current,
      0,
      ARENA_COLLIDERS
    );

    let latestFollowerTelemetry = stepFollowerBody3D(
      followerSimRef.current,
      simRef.current,
      followerParamsRef.current,
      paramsRef.current.gravity,
      0,
      ARENA_COLLIDERS
    );

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (resetQueueRef.current) {
        resetQueueRef.current = false;
        simRef.current = createInitialSimulationState();
        followerSimRef.current = createInitialFollowerState();
        prevCharPosRef.current.set(simRef.current.px, simRef.current.py, simRef.current.pz);
        controls.target.set(simRef.current.px, simRef.current.py + 1.0, simRef.current.pz);
        camera.position.set(
          simRef.current.px + PRESET_OFFSETS.chase.x,
          simRef.current.py + PRESET_OFFSETS.chase.y,
          simRef.current.pz + PRESET_OFFSETS.chase.z
        );
        accumulator = 0;
      }

      accumulator += rawDt;

      // Consume queued jump once per physics step
      while (accumulator >= fixedDt) {
        const vInput = virtualInputRef.current;
        const jumpPressed = keyboardJumpQueued || vInput.jumpQueued;
        keyboardJumpQueued = false;
        vInput.jumpQueued = false;

        const input: InputState = {
          left: pressedCodes.has('KeyA') || pressedCodes.has('ArrowLeft') || vInput.left,
          right: pressedCodes.has('KeyD') || pressedCodes.has('ArrowRight') || vInput.right,
          up: pressedCodes.has('KeyW') || pressedCodes.has('ArrowUp') || vInput.up,
          down: pressedCodes.has('KeyS') || pressedCodes.has('ArrowDown') || vInput.down,
          jumpJustPressed: jumpPressed,
        };

        latestTelemetry = stepCharacterBody3D(
          simRef.current,
          input,
          paramsRef.current,
          fixedDt,
          ARENA_COLLIDERS
        );

        latestFollowerTelemetry = stepFollowerBody3D(
          followerSimRef.current,
          simRef.current,
          followerParamsRef.current,
          paramsRef.current.gravity,
          fixedDt,
          ARENA_COLLIDERS
        );

        if (latestTelemetry.justLanded) {
          landingSquash = 1.0;
          pulseProgress = 0.0;
          arena.pulseRing.position.set(
            latestTelemetry.position.x,
            latestTelemetry.position.y + 0.025,
            latestTelemetry.position.z
          );
          arena.pulseRing.visible = true;
        } else if (latestTelemetry.justJumped) {
          landingSquash = -0.7;
        }

        accumulator -= fixedDt;
      }

      // Sync 3D character root transform
      const sim = simRef.current;
      character.root.position.set(sim.px, sim.py, sim.pz);

      // Update body orientation, walk cycle, and squash/stretch
      character.bodyPivot.rotation.y = sim.facingAngle;
      landingSquash = THREE.MathUtils.damp(landingSquash, 0, 12, rawDt);
      const scaleY = 1 - landingSquash * 0.13;
      const scaleXZ = 1 + landingSquash * 0.08;
      character.bodyPivot.scale.set(scaleXZ, scaleY, scaleXZ);

      const horizSpeed = Math.hypot(sim.vx, sim.vz);
      const moveRatio = Math.min(1, horizSpeed / Math.max(0.5, paramsRef.current.speed));

      if (sim.isOnFloor) {
        const swing = Math.sin(sim.walkCycle) * 0.58 * moveRatio;
        character.leftLeg.rotation.x = swing;
        character.rightLeg.rotation.x = -swing;
        character.leftArm.rotation.x = -swing * 0.75;
        character.rightArm.rotation.x = swing * 0.75;
        character.leftArm.rotation.z = THREE.MathUtils.damp(character.leftArm.rotation.z, 0.08, 10, rawDt);
        character.rightArm.rotation.z = THREE.MathUtils.damp(character.rightArm.rotation.z, -0.08, 10, rawDt);
        character.bodyPivot.position.y = Math.abs(Math.cos(sim.walkCycle)) * 0.045 * moveRatio;
      } else {
        // Airborne pose
        character.leftLeg.rotation.x = THREE.MathUtils.damp(character.leftLeg.rotation.x, 0.32, 10, rawDt);
        character.rightLeg.rotation.x = THREE.MathUtils.damp(character.rightLeg.rotation.x, -0.25, 10, rawDt);
        character.leftArm.rotation.x = THREE.MathUtils.damp(character.leftArm.rotation.x, -0.4, 10, rawDt);
        character.rightArm.rotation.x = THREE.MathUtils.damp(character.rightArm.rotation.x, -0.4, 10, rawDt);
        character.leftArm.rotation.z = THREE.MathUtils.damp(character.leftArm.rotation.z, 0.35, 10, rawDt);
        character.rightArm.rotation.z = THREE.MathUtils.damp(character.rightArm.rotation.z, -0.35, 10, rawDt);
        character.bodyPivot.position.y = 0;
      }

      // Debug toggles: CollisionShape3D & Floor Ring & Velocity Arrow
      character.collisionShape.visible = showCollisionRef.current;
      character.floorRingMat.color.setHex(sim.isOnFloor ? 0x10b981 : 0xf59e0b);
      character.floorRingMat.opacity = sim.isOnFloor ? 0.78 : 0.45;
      character.contactShadowMat.opacity = sim.isOnFloor ? 0.55 : 0.22;

      const velLen = Math.hypot(sim.vx, sim.vy, sim.vz);
      if (showVelocityRef.current && velLen > 0.08) {
        character.velocityArrow.visible = true;
        _velDir.set(sim.vx, sim.vy, sim.vz).normalize();
        character.velocityArrow.setDirection(_velDir);
        const arrowLen = Math.min(3.2, 0.45 + velLen * 0.28);
        character.velocityArrow.setLength(arrowLen, 0.24, 0.13);
      } else {
        character.velocityArrow.visible = false;
      }

      // Sync Follower NPC Rig & Chase Gizmo
      const fSim = followerSimRef.current;
      const fParams = followerParamsRef.current;
      followerRig.root.visible = fParams.enabled;
      chaseGizmo.group.visible = fParams.enabled && showChaseGizmoRef.current;

      if (fParams.enabled) {
        followerRig.root.position.set(fSim.px, fSim.py, fSim.pz);
        followerRig.bodyPivot.rotation.y = fSim.facingAngle;

        const fHorizSpeed = Math.hypot(fSim.vx, fSim.vz);
        const fMoveRatio = Math.min(1, fHorizSpeed / Math.max(0.5, fParams.speed));
        const fSwing = Math.sin(fSim.walkCycle) * 0.56 * fMoveRatio;
        followerRig.leftLeg.rotation.x = fSwing;
        followerRig.rightLeg.rotation.x = -fSwing;
        followerRig.leftArm.rotation.x = -fSwing * 0.72;
        followerRig.rightArm.rotation.x = fSwing * 0.72;
        followerRig.bodyPivot.position.y = Math.abs(Math.cos(fSim.walkCycle)) * 0.04 * fMoveRatio;

        followerRig.collisionShape.visible = showCollisionRef.current;
        followerRig.floorRingMat.color.setHex(
          latestFollowerTelemetry.isChasing ? 0xf59e0b : 0x10b981
        );

        if (showVelocityRef.current && fHorizSpeed > 0.08) {
          followerRig.velocityArrow.visible = true;
          _velDir.set(fSim.vx, fSim.vy, fSim.vz).normalize();
          followerRig.velocityArrow.setDirection(_velDir);
          followerRig.velocityArrow.setLength(Math.min(2.6, 0.45 + fHorizSpeed * 0.32), 0.22, 0.12);
        } else {
          followerRig.velocityArrow.visible = false;
        }

        // Update 2.0m stop-distance ring around player + target direction line
        if (chaseGizmo.group.visible) {
          chaseGizmo.stopRing.position.set(sim.px, sim.py + 0.022, sim.pz);
          chaseGizmo.stopRing.scale.set(fParams.stopDistance, 1, fParams.stopDistance);
          const chaseColor = latestFollowerTelemetry.isChasing ? 0xf59e0b : 0x10b981;
          chaseGizmo.stopRingMat.color.setHex(chaseColor);
          chaseGizmo.targetLineMat.color.setHex(chaseColor);

          chaseGizmo.targetLinePos.setXYZ(0, fSim.px, fSim.py + 0.95, fSim.pz);
          chaseGizmo.targetLinePos.setXYZ(1, sim.px, sim.py + 0.95, sim.pz);
          chaseGizmo.targetLinePos.needsUpdate = true;
        }
      }

      // Landing ring animation
      if (pulseProgress < 1) {
        pulseProgress = Math.min(1, pulseProgress + rawDt * 2.6);
        const s = 1 + pulseProgress * 1.9;
        arena.pulseRing.scale.set(s, s, s);
        arena.pulseRingMat.opacity = (1 - pulseProgress) * 0.65;
        if (pulseProgress >= 1) {
          arena.pulseRing.visible = false;
        }
      }

      // Smooth camera tracking with OrbitControls
      _targetDelta.set(
        sim.px - prevCharPosRef.current.x,
        sim.py - prevCharPosRef.current.y,
        sim.pz - prevCharPosRef.current.z
      );
      prevCharPosRef.current.set(sim.px, sim.py, sim.pz);

      controls.target.add(_targetDelta);
      camera.position.add(_targetDelta);

      if (presetGoalRef.current.active) {
        _desiredCamOffset.copy(presetGoalRef.current.offset);
        _currentCamOffset.copy(camera.position).sub(controls.target);
        _currentCamOffset.x = THREE.MathUtils.damp(
          _currentCamOffset.x,
          _desiredCamOffset.x,
          7,
          rawDt
        );
        _currentCamOffset.y = THREE.MathUtils.damp(
          _currentCamOffset.y,
          _desiredCamOffset.y,
          7,
          rawDt
        );
        _currentCamOffset.z = THREE.MathUtils.damp(
          _currentCamOffset.z,
          _desiredCamOffset.z,
          7,
          rawDt
        );
        camera.position.copy(controls.target).add(_currentCamOffset);
        if (_currentCamOffset.distanceTo(_desiredCamOffset) < 0.04) {
          presetGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Emit telemetry at ~20Hz to keep React DOM crisp without excessive renders
      telemetryTimer += rawDt;
      if (telemetryTimer >= 0.045) {
        telemetryTimer = 0;
        onTelemetryRef.current(latestTelemetry);
        onFollowerTelemetryRef.current(latestFollowerTelemetry);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      arena.dispose();
      character.dispose();
      followerRig.dispose();
      chaseGizmo.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [virtualInputRef]);

  return (
    <div className="relative w-full h-full bg-[#0f1520]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d1117]/95 z-30 p-6">
          <div className="max-w-md text-center border border-slate-700/60 bg-slate-900 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              3D Viewport Paused
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              WebGL rendering context was interrupted. Waiting for GPU recovery or reload the page to resume.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
