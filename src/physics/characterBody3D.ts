export interface PhysicsParams {
  speed: number;
  jumpPower: number;
  gravity: number;
  useDeltaStop: boolean;
}

export const DEFAULT_PHYSICS_PARAMS: PhysicsParams = {
  speed: 5.0,
  jumpPower: 5.0,
  gravity: 15.0,
  useDeltaStop: false,
};

export interface PhysicsPreset {
  id: string;
  label: string;
  params: PhysicsParams;
}

export const PHYSICS_PRESETS: PhysicsPreset[] = [
  {
    id: 'default',
    label: 'Script Default',
    params: { speed: 5.0, jumpPower: 5.0, gravity: 15.0, useDeltaStop: false },
  },
  {
    id: 'platformer',
    label: 'Snappy Platformer',
    params: { speed: 7.5, jumpPower: 8.5, gravity: 22.0, useDeltaStop: false },
  },
  {
    id: 'moon',
    label: 'Low Gravity',
    params: { speed: 5.5, jumpPower: 6.5, gravity: 5.5, useDeltaStop: false },
  },
  {
    id: 'heavy',
    label: 'Heavy Explorer',
    params: { speed: 3.8, jumpPower: 5.2, gravity: 26.0, useDeltaStop: false },
  },
];

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpJustPressed: boolean;
}

export interface CharacterTelemetry {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  inputDir: { x: number; y: number };
  direction: { x: number; y: number; z: number };
  isOnFloor: boolean;
  isOnWall: boolean;
  isOnCeiling: boolean;
  justLanded: boolean;
  justJumped: boolean;
  facingAngle: number;
  walkCycle: number;
}

export interface BoxCollider {
  id: string;
  kind: 'box';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  label?: string;
  accent?: 'neutral' | 'teal' | 'amber' | 'slate';
}

export interface RampCollider {
  id: string;
  kind: 'ramp';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  /** Direction along which height rises from minY to maxY */
  riseToward: 'z-' | 'z+' | 'x-' | 'x+';
  label?: string;
}

export type ArenaCollider = BoxCollider | RampCollider;

export const CHARACTER_RADIUS = 0.36;
export const CHARACTER_HEIGHT = 1.62;
export const ARENA_BOUND = 22;

/**
 * Calibrated 3D test course:
 * With default script (jump_power = 5.0, gravity = 15.0), max jump height = v^2 / (2g) = 0.833m.
 * Stairs (0.30m, 0.60m, 0.90m) and lower pads (0.55m -> 1.10m -> 1.65m) are all reachable
 * with default parameters, while high monoliths (2.6m) invite tuning jump_power or gravity.
 */
export const ARENA_COLLIDERS: ArenaCollider[] = [
  // Calibration staircase on the left (-X)
  {
    id: 'stair-1',
    kind: 'box',
    minX: -6.5,
    maxX: -4.2,
    minY: 0,
    maxY: 0.35,
    minZ: -2.0,
    maxZ: 0.5,
    label: '0.35m',
    accent: 'slate',
  },
  {
    id: 'stair-2',
    kind: 'box',
    minX: -6.5,
    maxX: -4.2,
    minY: 0,
    maxY: 0.7,
    minZ: -4.5,
    maxZ: -2.0,
    label: '0.70m',
    accent: 'slate',
  },
  {
    id: 'stair-3',
    kind: 'box',
    minX: -6.5,
    maxX: -4.2,
    minY: 0,
    maxY: 1.05,
    minZ: -7.0,
    maxZ: -4.5,
    label: '1.05m',
    accent: 'teal',
  },
  {
    id: 'stair-deck',
    kind: 'box',
    minX: -7.5,
    maxX: -3.5,
    minY: 0,
    maxY: 1.4,
    minZ: -10.5,
    maxZ: -7.0,
    label: '1.40m Deck',
    accent: 'teal',
  },

  // Smooth slope ramp leading to central platform
  {
    id: 'ramp-main',
    kind: 'ramp',
    minX: 3.4,
    maxX: 6.4,
    minY: 0,
    maxY: 1.4,
    minZ: -4.8,
    maxZ: 1.2,
    riseToward: 'z-',
    label: '13° Ramp',
  },
  {
    id: 'ramp-landing',
    kind: 'box',
    minX: 3.0,
    maxX: 6.8,
    minY: 0,
    maxY: 1.4,
    minZ: -8.8,
    maxZ: -4.8,
    label: 'Upper Terrace',
    accent: 'teal',
  },

  // Stepping pads across back span
  {
    id: 'pad-1',
    kind: 'box',
    minX: -1.6,
    maxX: 1.0,
    minY: 0,
    maxY: 1.4,
    minZ: -9.6,
    maxZ: -7.4,
    label: 'Bridge Pad',
    accent: 'amber',
  },

  // High jump challenge tower on the far right (+X)
  {
    id: 'tower-step-1',
    kind: 'box',
    minX: 8.6,
    maxX: 11.4,
    minY: 0,
    maxY: 0.65,
    minZ: -1.0,
    maxZ: 1.8,
    label: '0.65m',
    accent: 'neutral',
  },
  {
    id: 'tower-step-2',
    kind: 'box',
    minX: 8.6,
    maxX: 11.4,
    minY: 0,
    maxY: 1.35,
    minZ: -4.4,
    maxZ: -1.6,
    label: '1.35m',
    accent: 'neutral',
  },
  {
    id: 'tower-apex',
    kind: 'box',
    minX: 8.2,
    maxX: 11.8,
    minY: 0,
    maxY: 2.55,
    minZ: -9.2,
    maxZ: -5.4,
    label: '2.55m Apex',
    accent: 'amber',
  },

  // Low hurdle bar in foreground for quick jump checks
  {
    id: 'hurdle-1',
    kind: 'box',
    minX: -2.2,
    maxX: 2.2,
    minY: 0,
    maxY: 0.48,
    minZ: 4.4,
    maxZ: 5.1,
    label: '0.48m Hurdle',
    accent: 'amber',
  },

  // Solid wall block to demonstrate move_and_slide wall sliding
  {
    id: 'wall-slide-block',
    kind: 'box',
    minX: -10.5,
    maxX: -8.5,
    minY: 0,
    maxY: 2.6,
    minZ: -1.5,
    maxZ: 4.5,
    label: 'Slide Wall',
    accent: 'slate',
  },
];

export interface SimulationState {
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  isOnFloor: boolean;
  isOnWall: boolean;
  isOnCeiling: boolean;
  facingAngle: number;
  walkCycle: number;
  wasOnFloor: boolean;
}

export function createInitialSimulationState(): SimulationState {
  return {
    px: 0,
    py: 0,
    pz: 1.8,
    vx: 0,
    vy: 0,
    vz: 0,
    isOnFloor: true,
    isOnWall: false,
    isOnCeiling: false,
    facingAngle: Math.PI, // Facing -Z (into the course)
    walkCycle: 0,
    wasOnFloor: true,
  };
}

function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Exact translation of the user's Godot CharacterBody3D `_physics_process(delta)`
 * with 3D capsule collision and `move_and_slide()`.
 */
export function stepCharacterBody3D(
  sim: SimulationState,
  input: InputState,
  params: PhysicsParams,
  delta: number,
  colliders: ArenaCollider[]
): CharacterTelemetry {
  const prevOnFloor = sim.isOnFloor;

  // # Gravity
  // if not is_on_floor():
  //     velocity.y -= gravity * delta
  if (!sim.isOnFloor) {
    sim.vy -= params.gravity * delta;
  }

  // # Movement
  // var input_dir = Vector2(
  //     Input.get_action_strength("ui_right") - Input.get_action_strength("ui_left"),
  //     Input.get_action_strength("ui_down") - Input.get_action_strength("ui_up")
  // )
  const inputX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const inputY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  // var direction = Vector3(input_dir.x, 0, input_dir.y).normalized()
  const len = Math.hypot(inputX, inputY);
  const dirX = len > 0 ? inputX / len : 0;
  const dirZ = len > 0 ? inputY / len : 0;

  if (len > 0) {
    sim.vx = dirX * params.speed;
    sim.vz = dirZ * params.speed;
    // Smoothly turn character toward movement direction
    const targetAngle = Math.atan2(dirX, dirZ);
    let angleDiff = targetAngle - sim.facingAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    sim.facingAngle += angleDiff * Math.min(1, delta * 14);
  } else {
    const stopStep = params.useDeltaStop ? params.speed * delta * 8 : params.speed;
    sim.vx = moveToward(sim.vx, 0, stopStep);
    sim.vz = moveToward(sim.vz, 0, stopStep);
  }

  // # Jump
  // if Input.is_action_just_pressed("ui_accept") and is_on_floor():
  //     velocity.y = jump_power
  let justJumped = false;
  if (input.jumpJustPressed && sim.isOnFloor) {
    sim.vy = params.jumpPower;
    sim.isOnFloor = false;
    justJumped = true;
  }

  // # move_and_slide()
  sim.isOnFloor = false;
  sim.isOnWall = false;
  sim.isOnCeiling = false;

  const subSteps = 2;
  const subDt = delta / subSteps;

  for (let s = 0; s < subSteps; s++) {
    sim.px += sim.vx * subDt;
    sim.py += sim.vy * subDt;
    sim.pz += sim.vz * subDt;

    // Arena outer bounds
    if (sim.px < -ARENA_BOUND + CHARACTER_RADIUS) {
      sim.px = -ARENA_BOUND + CHARACTER_RADIUS;
      if (sim.vx < 0) sim.vx = 0;
      sim.isOnWall = true;
    } else if (sim.px > ARENA_BOUND - CHARACTER_RADIUS) {
      sim.px = ARENA_BOUND - CHARACTER_RADIUS;
      if (sim.vx > 0) sim.vx = 0;
      sim.isOnWall = true;
    }

    if (sim.pz < -ARENA_BOUND + CHARACTER_RADIUS) {
      sim.pz = -ARENA_BOUND + CHARACTER_RADIUS;
      if (sim.vz < 0) sim.vz = 0;
      sim.isOnWall = true;
    } else if (sim.pz > ARENA_BOUND - CHARACTER_RADIUS) {
      sim.pz = ARENA_BOUND - CHARACTER_RADIUS;
      if (sim.vz > 0) sim.vz = 0;
      sim.isOnWall = true;
    }

    // Resolve colliders
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (col.kind === 'box') {
        resolveCapsuleVsBox(sim, col);
      } else {
        resolveCapsuleVsRamp(sim, col);
      }
    }

    // Main ground plane y = 0
    if (sim.py <= 0) {
      sim.py = 0;
      if (sim.vy <= 0) {
        sim.vy = 0;
      }
      sim.isOnFloor = true;
    }
  }

  // Floor snap stability when standing on flat ground/platform with tiny downward drift
  if (!sim.isOnFloor && sim.vy <= 0 && !justJumped) {
    // Check if within 0.03m of a supporting surface
    const snapY = findSurfaceHeightUnder(sim.px, sim.py, sim.pz, colliders);
    if (snapY !== null && sim.py - snapY <= 0.045 && sim.py >= snapY - 0.02) {
      sim.py = snapY;
      sim.vy = 0;
      sim.isOnFloor = true;
    }
  }

  const horizSpeed = Math.hypot(sim.vx, sim.vz);
  if (horizSpeed > 0.05 && sim.isOnFloor) {
    sim.walkCycle += horizSpeed * delta * 2.2;
  }

  const justLanded = !prevOnFloor && sim.isOnFloor;
  sim.wasOnFloor = sim.isOnFloor;

  return {
    position: { x: sim.px, y: sim.py, z: sim.pz },
    velocity: { x: sim.vx, y: sim.vy, z: sim.vz },
    inputDir: { x: inputX, y: inputY },
    direction: { x: dirX, y: 0, z: dirZ },
    isOnFloor: sim.isOnFloor,
    isOnWall: sim.isOnWall,
    isOnCeiling: sim.isOnCeiling,
    justLanded,
    justJumped,
    facingAngle: sim.facingAngle,
    walkCycle: sim.walkCycle,
  };
}

function resolveCapsuleVsBox(sim: SimulationState, box: BoxCollider): void {
  const r = CHARACTER_RADIUS;
  const segBottom = sim.py + r;
  const segTop = sim.py + CHARACTER_HEIGHT - r;

  // Quick broadphase AABB reject
  if (
    sim.px + r <= box.minX ||
    sim.px - r >= box.maxX ||
    sim.pz + r <= box.minZ ||
    sim.pz - r >= box.maxZ ||
    sim.py + CHARACTER_HEIGHT <= box.minY ||
    sim.py >= box.maxY
  ) {
    return;
  }

  // Closest Y on capsule segment [segBottom, segTop] to [box.minY, box.maxY]
  let capY: number;
  if (segBottom > box.maxY) {
    capY = segBottom;
  } else if (segTop < box.minY) {
    capY = segTop;
  } else {
    capY = clamp((Math.max(segBottom, box.minY) + Math.min(segTop, box.maxY)) * 0.5, segBottom, segTop);
  }

  const closestX = clamp(sim.px, box.minX, box.maxX);
  const closestY = clamp(capY, box.minY, box.maxY);
  const closestZ = clamp(sim.pz, box.minZ, box.maxZ);

  const dx = sim.px - closestX;
  const dy = capY - closestY;
  const dz = sim.pz - closestZ;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (distSq >= r * r) {
    return;
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const nz = dz / dist;
    const pen = r - dist;

    sim.px += nx * pen;
    sim.py += ny * pen;
    sim.pz += nz * pen;

    if (ny >= 0.707) {
      sim.isOnFloor = true;
      if (sim.vy < 0) sim.vy = 0;
    } else if (ny <= -0.707) {
      sim.isOnCeiling = true;
      if (sim.vy > 0) sim.vy = 0;
    } else {
      sim.isOnWall = true;
      const vn = sim.vx * nx + sim.vy * ny + sim.vz * nz;
      if (vn < 0) {
        sim.vx -= nx * vn;
        sim.vy -= ny * vn;
        sim.vz -= nz * vn;
      }
    }
  } else {
    // Deep overlap fallback: push out along minimal horizontal axis
    const penLeft = sim.px + r - box.minX;
    const penRight = box.maxX - (sim.px - r);
    const penFront = sim.pz + r - box.minZ;
    const penBack = box.maxZ - (sim.pz - r);
    const minPen = Math.min(penLeft, penRight, penFront, penBack);

    if (minPen === penLeft) {
      sim.px -= penLeft;
      if (sim.vx > 0) sim.vx = 0;
    } else if (minPen === penRight) {
      sim.px += penRight;
      if (sim.vx < 0) sim.vx = 0;
    } else if (minPen === penFront) {
      sim.pz -= penFront;
      if (sim.vz > 0) sim.vz = 0;
    } else {
      sim.pz += penBack;
      if (sim.vz < 0) sim.vz = 0;
    }
    sim.isOnWall = true;
  }
}

function getRampHeightAt(x: number, z: number, ramp: RampCollider): number {
  let t = 0;
  if (ramp.riseToward === 'z-') {
    t = (ramp.maxZ - z) / (ramp.maxZ - ramp.minZ);
  } else if (ramp.riseToward === 'z+') {
    t = (z - ramp.minZ) / (ramp.maxZ - ramp.minZ);
  } else if (ramp.riseToward === 'x-') {
    t = (ramp.maxX - x) / (ramp.maxX - ramp.minX);
  } else {
    t = (x - ramp.minX) / (ramp.maxX - ramp.minX);
  }
  return ramp.minY + clamp(t, 0, 1) * (ramp.maxY - ramp.minY);
}

function resolveCapsuleVsRamp(sim: SimulationState, ramp: RampCollider): void {
  const r = CHARACTER_RADIUS;

  if (
    sim.px + r <= ramp.minX ||
    sim.px - r >= ramp.maxX ||
    sim.pz + r <= ramp.minZ ||
    sim.pz - r >= ramp.maxZ ||
    sim.py >= ramp.maxY ||
    sim.py + CHARACTER_HEIGHT <= ramp.minY
  ) {
    return;
  }

  const clampedX = clamp(sim.px, ramp.minX, ramp.maxX);
  const clampedZ = clamp(sim.pz, ramp.minZ, ramp.maxZ);
  const surfaceY = getRampHeightAt(clampedX, clampedZ, ramp);

  const insideX = sim.px >= ramp.minX - r * 0.45 && sim.px <= ramp.maxX + r * 0.45;
  const insideZ = sim.pz >= ramp.minZ - r * 0.45 && sim.pz <= ramp.maxZ + r * 0.45;

  // If feet are near or slightly below the sloped surface, step/stand smoothly on the slope
  if (insideX && insideZ && sim.py <= surfaceY + 0.02 && sim.py >= surfaceY - 0.55) {
    sim.py = surfaceY;
    if (sim.vy < 0) sim.vy = 0;
    sim.isOnFloor = true;
    return;
  }

  // Otherwise resolve horizontally against the side/back walls of the wedge
  if (sim.py < surfaceY - 0.1) {
    const penLeft = sim.px + r - ramp.minX;
    const penRight = ramp.maxX - (sim.px - r);
    const penFront = sim.pz + r - ramp.minZ;
    const penBack = ramp.maxZ - (sim.pz - r);
    const minPen = Math.min(penLeft, penRight, penFront, penBack);

    if (minPen === penLeft) {
      sim.px -= penLeft;
      if (sim.vx > 0) sim.vx = 0;
    } else if (minPen === penRight) {
      sim.px += penRight;
      if (sim.vx < 0) sim.vx = 0;
    } else if (minPen === penFront) {
      sim.pz -= penFront;
      if (sim.vz > 0) sim.vz = 0;
    } else {
      sim.pz += penBack;
      if (sim.vz < 0) sim.vz = 0;
    }
    sim.isOnWall = true;
  }
}

function findSurfaceHeightUnder(
  px: number,
  py: number,
  pz: number,
  colliders: ArenaCollider[]
): number | null {
  let bestY: number | null = py <= 0.05 ? 0 : null;
  const r = CHARACTER_RADIUS * 0.85;

  for (let i = 0; i < colliders.length; i++) {
    const col = colliders[i];
    if (px + r > col.minX && px - r < col.maxX && pz + r > col.minZ && pz - r < col.maxZ) {
      const topY =
        col.kind === 'box'
          ? col.maxY
          : getRampHeightAt(clamp(px, col.minX, col.maxX), clamp(pz, col.minZ, col.maxZ), col);
      if (topY <= py + 0.05 && (bestY === null || topY > bestY)) {
        bestY = topY;
      }
    }
  }
  return bestY;
}

export function formatGdScript(params: PhysicsParams): string {
  const stopExprX = params.useDeltaStop
    ? 'move_toward(velocity.x, 0, speed * delta * 8)'
    : 'move_toward(velocity.x, 0, speed)';
  const stopExprZ = params.useDeltaStop
    ? 'move_toward(velocity.z, 0, speed * delta * 8)'
    : 'move_toward(velocity.z, 0, speed)';

  return `extends CharacterBody3D

@export var speed = ${params.speed.toFixed(1)}
@export var jump_power = ${params.jumpPower.toFixed(1)}

var gravity = ${params.gravity.toFixed(1)}

func _physics_process(delta):

    # Gravity
    if not is_on_floor():
        velocity.y -= gravity * delta

    # Movement
    var input_dir = Vector2(
        Input.get_action_strength("ui_right") -
        Input.get_action_strength("ui_left"),
        Input.get_action_strength("ui_down") -
        Input.get_action_strength("ui_up")
    )

    var direction = Vector3(
        input_dir.x, 0, input_dir.y
    ).normalized()

    if direction:
        velocity.x = direction.x * speed
        velocity.z = direction.z * speed
    else:
        velocity.x = ${stopExprX}
        velocity.z = ${stopExprZ}

    # Jump
    if Input.is_action_just_pressed("ui_accept") and is_on_floor():
        velocity.y = jump_power

    move_and_slide()`;
}

export function parseGdScriptParams(code: string, fallback: PhysicsParams): PhysicsParams {
  const speedMatch = code.match(/@export\s+var\s+speed\s*=\s*(-?\d+(?:\.\d+)?)/);
  const jumpMatch = code.match(/@export\s+var\s+jump_power\s*=\s*(-?\d+(?:\.\d+)?)/);
  const gravMatch = code.match(/var\s+gravity\s*=\s*(-?\d+(?:\.\d+)?)/);
  const usesDeltaStop = /move_toward\([^)]*delta/.test(code);

  const clampNum = (val: string | undefined, min: number, max: number, def: number) => {
    if (!val) return def;
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, n));
  };

  return {
    speed: clampNum(speedMatch?.[1], 0.5, 20, fallback.speed),
    jumpPower: clampNum(jumpMatch?.[1], 0.5, 20, fallback.jumpPower),
    gravity: clampNum(gravMatch?.[1], 0.5, 45, fallback.gravity),
    useDeltaStop: usesDeltaStop,
  };
}

// ============================================================================
// Follower / Chaser CharacterBody3D ("player" group pursuit controller)
// ============================================================================

export interface FollowerParams {
  enabled: boolean;
  speed: number;
  stopDistance: number;
  applyGravity: boolean;
}

export const DEFAULT_FOLLOWER_PARAMS: FollowerParams = {
  enabled: true,
  speed: 2.0,
  stopDistance: 2.0,
  applyGravity: false,
};

export interface FollowerTelemetry {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  distanceToPlayer: number;
  isChasing: boolean;
  isOnFloor: boolean;
  isOnWall: boolean;
  facingAngle: number;
  walkCycle: number;
}

export function createInitialFollowerState(): SimulationState {
  return {
    px: -3.2,
    py: 0,
    pz: 6.4,
    vx: 0,
    vy: 0,
    vz: 0,
    isOnFloor: true,
    isOnWall: false,
    isOnCeiling: false,
    facingAngle: 0.45,
    walkCycle: 0,
    wasOnFloor: true,
  };
}

/**
 * Exact translation of the user's Follower CharacterBody3D script:
 * - Looks up "player" node position
 * - direction = player.global_position - global_position; direction.y = 0
 * - If direction.length() > stopDistance: move at `speed`, else stop (0, 0)
 * - Optional gravity toggle to compare grounded vs floating behavior
 * - move_and_slide()
 */
export function stepFollowerBody3D(
  follower: SimulationState,
  player: SimulationState,
  params: FollowerParams,
  gravity: number,
  delta: number,
  colliders: ArenaCollider[]
): FollowerTelemetry {
  if (!params.enabled) {
    return {
      position: { x: follower.px, y: follower.py, z: follower.pz },
      velocity: { x: 0, y: 0, z: 0 },
      distanceToPlayer: Math.hypot(player.px - follower.px, player.pz - follower.pz),
      isChasing: false,
      isOnFloor: follower.isOnFloor,
      isOnWall: false,
      facingAngle: follower.facingAngle,
      walkCycle: follower.walkCycle,
    };
  }

  if (params.applyGravity && !follower.isOnFloor) {
    follower.vy -= gravity * delta;
  } else if (!params.applyGravity) {
    follower.vy = 0;
  }

  // var direction = player.global_position - global_position
  // direction.y = 0
  const dx = player.px - follower.px;
  const dz = player.pz - follower.pz;
  const dist = Math.hypot(dx, dz);

  let isChasing = false;
  if (dist > params.stopDistance && dist > 1e-5) {
    isChasing = true;
    const nx = dx / dist;
    const nz = dz / dist;
    follower.vx = nx * params.speed;
    follower.vz = nz * params.speed;

    const targetAngle = Math.atan2(nx, nz);
    let angleDiff = targetAngle - follower.facingAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    follower.facingAngle += angleDiff * Math.min(1, delta * 10);
  } else {
    follower.vx = 0;
    follower.vz = 0;
    if (dist > 0.05) {
      const targetAngle = Math.atan2(dx / dist, dz / dist);
      let angleDiff = targetAngle - follower.facingAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      follower.facingAngle += angleDiff * Math.min(1, delta * 6);
    }
  }

  // move_and_slide()
  follower.isOnFloor = false;
  follower.isOnWall = false;
  follower.isOnCeiling = false;

  const subSteps = 2;
  const subDt = delta / subSteps;

  for (let s = 0; s < subSteps; s++) {
    follower.px += follower.vx * subDt;
    follower.py += follower.vy * subDt;
    follower.pz += follower.vz * subDt;

    if (follower.px < -ARENA_BOUND + CHARACTER_RADIUS) {
      follower.px = -ARENA_BOUND + CHARACTER_RADIUS;
      if (follower.vx < 0) follower.vx = 0;
      follower.isOnWall = true;
    } else if (follower.px > ARENA_BOUND - CHARACTER_RADIUS) {
      follower.px = ARENA_BOUND - CHARACTER_RADIUS;
      if (follower.vx > 0) follower.vx = 0;
      follower.isOnWall = true;
    }

    if (follower.pz < -ARENA_BOUND + CHARACTER_RADIUS) {
      follower.pz = -ARENA_BOUND + CHARACTER_RADIUS;
      if (follower.vz < 0) follower.vz = 0;
      follower.isOnWall = true;
    } else if (follower.pz > ARENA_BOUND - CHARACTER_RADIUS) {
      follower.pz = ARENA_BOUND - CHARACTER_RADIUS;
      if (follower.vz > 0) follower.vz = 0;
      follower.isOnWall = true;
    }

    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (col.kind === 'box') {
        resolveCapsuleVsBox(follower, col);
      } else {
        resolveCapsuleVsRamp(follower, col);
      }
    }

    if (follower.py <= 0) {
      follower.py = 0;
      if (follower.vy <= 0) follower.vy = 0;
      follower.isOnFloor = true;
    }
  }

  // Gentle body-to-body separation when player walks into follower on the same plane
  const sepDx = follower.px - player.px;
  const sepDz = follower.pz - player.pz;
  const sepDist = Math.hypot(sepDx, sepDz);
  const minSep = CHARACTER_RADIUS * 2.05;
  if (
    sepDist < minSep &&
    sepDist > 1e-5 &&
    Math.abs(follower.py - player.py) < CHARACTER_HEIGHT * 0.85
  ) {
    const push = (minSep - sepDist) * 0.5;
    follower.px += (sepDx / sepDist) * push;
    follower.pz += (sepDz / sepDist) * push;
  }

  const horizSpeed = Math.hypot(follower.vx, follower.vz);
  if (horizSpeed > 0.05) {
    follower.walkCycle += horizSpeed * delta * 2.4;
  }

  return {
    position: { x: follower.px, y: follower.py, z: follower.pz },
    velocity: { x: follower.vx, y: follower.vy, z: follower.vz },
    distanceToPlayer: Math.hypot(player.px - follower.px, player.pz - follower.pz),
    isChasing,
    isOnFloor: follower.isOnFloor,
    isOnWall: follower.isOnWall,
    facingAngle: follower.facingAngle,
    walkCycle: follower.walkCycle,
  };
}

export function formatFollowerGdScript(params: FollowerParams): string {
  const stopStr = Number.isInteger(params.stopDistance)
    ? String(params.stopDistance)
    : params.stopDistance.toFixed(1);

  const gravityBlock = params.applyGravity
    ? `
    if not is_on_floor():
        velocity.y -= 15.0 * delta
`
    : '';

  return `extends CharacterBody3D

@export var speed = ${params.speed.toFixed(1)}
var player = null

func _ready():
    player = get_tree().get_first_node_in_group("player")

func _physics_process(delta):

    if player == null:
        return
${gravityBlock}
    var direction = player.global_position - global_position
    direction.y = 0

    if direction.length() > ${stopStr}:
        direction = direction.normalized()
        velocity.x = direction.x * speed
        velocity.z = direction.z * speed
    else:
        velocity.x = 0
        velocity.z = 0

    move_and_slide()`;
}

export function parseFollowerGdScriptParams(
  code: string,
  fallback: FollowerParams
): FollowerParams {
  const speedMatch = code.match(/@export\s+var\s+speed\s*=\s*(-?\d+(?:\.\d+)?)/);
  const stopMatch = code.match(/direction\.length\(\)\s*>\s*(-?\d+(?:\.\d+)?)/);
  const hasGravity = /velocity\.y\s*-=/.test(code);

  const clampNum = (val: string | undefined, min: number, max: number, def: number) => {
    if (!val) return def;
    const n = parseFloat(val);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, n));
  };

  return {
    enabled: fallback.enabled,
    speed: clampNum(speedMatch?.[1], 0.5, 14, fallback.speed),
    stopDistance: clampNum(stopMatch?.[1], 0.5, 8, fallback.stopDistance),
    applyGravity: hasGravity,
  };
}

