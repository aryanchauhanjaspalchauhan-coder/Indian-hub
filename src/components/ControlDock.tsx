import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Gamepad2,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  CharacterTelemetry,
  FollowerParams,
  FollowerTelemetry,
  formatFollowerGdScript,
  formatGdScript,
  parseFollowerGdScriptParams,
  parseGdScriptParams,
  PHYSICS_PRESETS,
  PhysicsParams,
} from '../physics/characterBody3D';
import { VirtualInputState } from './GodotViewport';

type DockTab = 'tuning' | 'follower' | 'state' | 'script';
type ScriptTarget = 'player' | 'follower';

interface ControlDockProps {
  params: PhysicsParams;
  onChangeParams: (next: PhysicsParams) => void;
  followerParams: FollowerParams;
  onChangeFollowerParams: (next: FollowerParams) => void;
  telemetry: CharacterTelemetry;
  followerTelemetry: FollowerTelemetry;
  activeKeys: {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
    jump: boolean;
  };
  showCollisionShape: boolean;
  onToggleCollisionShape: () => void;
  showVelocityVector: boolean;
  onToggleVelocityVector: () => void;
  showChaseGizmo: boolean;
  onToggleChaseGizmo: () => void;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  params,
  onChangeParams,
  followerParams,
  onChangeFollowerParams,
  telemetry,
  followerTelemetry,
  activeKeys,
  showCollisionShape,
  onToggleCollisionShape,
  showVelocityVector,
  onToggleVelocityVector,
  showChaseGizmo,
  onToggleChaseGizmo,
  virtualInputRef,
  collapsed,
  onToggleCollapsed,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('follower');
  const [scriptTarget, setScriptTarget] = useState<ScriptTarget>('follower');
  const [draftCode, setDraftCode] = useState(() => formatFollowerGdScript(followerParams));
  const [copied, setCopied] = useState(false);

  // Sync draft code when sliders/presets or selected script target change
  useEffect(() => {
    setDraftCode(
      scriptTarget === 'player'
        ? formatGdScript(params)
        : formatFollowerGdScript(followerParams)
    );
  }, [params, followerParams, scriptTarget]);

  const maxJumpHeight = (params.jumpPower * params.jumpPower) / (2 * params.gravity);
  const airTime = (2 * params.jumpPower) / params.gravity;
  const horizSpeed = Math.hypot(telemetry.velocity.x, telemetry.velocity.z);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(draftCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleApplyScript = () => {
    if (scriptTarget === 'player') {
      onChangeParams(parseGdScriptParams(draftCode, params));
    } else {
      onChangeFollowerParams(parseFollowerGdScriptParams(draftCode, followerParams));
    }
  };

  const bindVirtualKey = (key: 'left' | 'right' | 'up' | 'down') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      virtualInputRef.current[key] = true;
    },
    onPointerUp: () => {
      virtualInputRef.current[key] = false;
    },
    onPointerLeave: () => {
      virtualInputRef.current[key] = false;
    },
    onPointerCancel: () => {
      virtualInputRef.current[key] = false;
    },
  });

  const triggerVirtualJump = (e: React.PointerEvent) => {
    e.preventDefault();
    virtualInputRef.current.jumpQueued = true;
  };

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 w-[min(940px,95vw)] z-20 transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Top Collapse Toggle Tab */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-slate-200 bg-[#111722] border border-b-0 border-white/12 rounded-t-lg hover:text-white hover:bg-[#161e2e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-sky-400" />
              <span>Hide Controls</span>
            </>
          )}
          <span className="text-slate-500 font-mono text-[11px]">H</span>
        </button>
      </div>

      {/* Main Dock Container (solid dark slate, zero backdrop-blur over WebGL) */}
      <div className="bg-[#111722]/[0.96] border border-white/12 rounded-xl shadow-[0_18px_48px_rgba(0,0,0,0.55)] overflow-hidden">
        {/* Dock Header: Tabs + Live Compact Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/8">
          <div className="flex items-center gap-1 p-0.5 bg-[#0b0f17] rounded-lg border border-white/6 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('tuning')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'tuning'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Player</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('follower')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'follower'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Follower AI</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('state')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'state'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Controls & State</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('script')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'script'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>GDScript</span>
            </button>
          </div>

          {/* Unboxed Tabular Live Readout */}
          <div className="hidden md:flex items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  telemetry.isOnFloor ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className={telemetry.isOnFloor ? 'text-emerald-300' : 'text-amber-300'}>
                {telemetry.isOnFloor ? 'Grounded' : 'Airborne'}
              </span>
            </span>
            {followerParams.enabled && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className={followerTelemetry.isChasing ? 'text-amber-300' : 'text-emerald-300'}>
                  {followerTelemetry.isChasing ? 'Chasing' : 'In Range'} ({followerTelemetry.distanceToPlayer.toFixed(2)} m)
                </span>
              </>
            )}
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>
              v = ({telemetry.velocity.x.toFixed(1)}, {telemetry.velocity.y.toFixed(1)},{' '}
              {telemetry.velocity.z.toFixed(1)})
            </span>
          </div>
        </div>

        {/* Tab 1: Player Tuning */}
        {activeTab === 'tuning' && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-speed" className="font-mono text-slate-300">
                    speed
                  </label>
                  <span className="font-mono tabular-nums text-sky-300 font-medium">
                    {params.speed.toFixed(1)} m/s
                  </span>
                </div>
                <input
                  id="slider-speed"
                  type="range"
                  min={0.5}
                  max={16}
                  step={0.1}
                  value={params.speed}
                  onChange={(e) =>
                    onChangeParams({ ...params, speed: parseFloat(e.target.value) })
                  }
                  className="studio-slider"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-jump" className="font-mono text-slate-300">
                    jump_power
                  </label>
                  <span className="font-mono tabular-nums text-sky-300 font-medium">
                    {params.jumpPower.toFixed(1)} m/s
                  </span>
                </div>
                <input
                  id="slider-jump"
                  type="range"
                  min={1.0}
                  max={16}
                  step={0.1}
                  value={params.jumpPower}
                  onChange={(e) =>
                    onChangeParams({ ...params, jumpPower: parseFloat(e.target.value) })
                  }
                  className="studio-slider"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-gravity" className="font-mono text-slate-300">
                    gravity
                  </label>
                  <span className="font-mono tabular-nums text-sky-300 font-medium">
                    {params.gravity.toFixed(1)} m/s²
                  </span>
                </div>
                <input
                  id="slider-gravity"
                  type="range"
                  min={2.0}
                  max={35}
                  step={0.5}
                  value={params.gravity}
                  onChange={(e) =>
                    onChangeParams({ ...params, gravity: parseFloat(e.target.value) })
                  }
                  className="studio-slider"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8">
              <div className="flex flex-wrap items-center gap-1.5">
                {PHYSICS_PRESETS.map((preset) => {
                  const isActive =
                    Math.abs(params.speed - preset.params.speed) < 0.05 &&
                    Math.abs(params.jumpPower - preset.params.jumpPower) < 0.05 &&
                    Math.abs(params.gravity - preset.params.gravity) < 0.05;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeParams({ ...preset.params })}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                          : 'bg-[#0b0f17] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="font-mono tabular-nums text-slate-400">
                  Peak <span className="text-slate-200">{maxJumpHeight.toFixed(2)} m</span>
                  <span className="mx-2 text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  Air <span className="text-slate-200">{airTime.toFixed(2)} s</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleCollisionShape}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showCollisionShape
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        : 'bg-[#0b0f17] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Collider
                  </button>
                  <button
                    type="button"
                    onClick={onToggleVelocityVector}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showVelocityVector
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                        : 'bg-[#0b0f17] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Velocity Arrow
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Follower AI */}
        {activeTab === 'follower' && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-follower-speed" className="font-mono text-slate-300">
                    follower.speed
                  </label>
                  <span className="font-mono tabular-nums text-amber-300 font-medium">
                    {followerParams.speed.toFixed(1)} m/s
                  </span>
                </div>
                <input
                  id="slider-follower-speed"
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.1}
                  value={followerParams.speed}
                  onChange={(e) =>
                    onChangeFollowerParams({
                      ...followerParams,
                      speed: parseFloat(e.target.value),
                    })
                  }
                  className="studio-slider"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="slider-follower-stop" className="font-mono text-slate-300">
                    stop_distance
                  </label>
                  <span className="font-mono tabular-nums text-amber-300 font-medium">
                    {followerParams.stopDistance.toFixed(1)} m
                  </span>
                </div>
                <input
                  id="slider-follower-stop"
                  type="range"
                  min={0.8}
                  max={6.0}
                  step={0.1}
                  value={followerParams.stopDistance}
                  onChange={(e) =>
                    onChangeFollowerParams({
                      ...followerParams,
                      stopDistance: parseFloat(e.target.value),
                    })
                  }
                  className="studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums bg-[#0b0f17] border border-white/8 rounded-lg px-3 py-2">
                <div>
                  <span className="text-slate-500 block">direction.length()</span>
                  <span className="text-slate-200">
                    {followerTelemetry.distanceToPlayer.toFixed(2)} m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">state</span>
                  <span
                    className={
                      !followerParams.enabled
                        ? 'text-slate-400'
                        : followerTelemetry.isChasing
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }
                  >
                    {!followerParams.enabled
                      ? 'Disabled'
                      : followerTelemetry.isChasing
                      ? 'Chasing'
                      : 'Stopped'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/8">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeFollowerParams({
                      ...followerParams,
                      enabled: !followerParams.enabled,
                    })
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    followerParams.enabled
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                      : 'bg-[#0b0f17] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {followerParams.enabled ? 'Follower Active' : 'Follower Paused'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeFollowerParams({
                      ...followerParams,
                      applyGravity: !followerParams.applyGravity,
                    })
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    followerParams.applyGravity
                      ? 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                      : 'bg-[#0b0f17] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {followerParams.applyGravity ? 'Gravity Enabled' : 'No Gravity (Script Exact)'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleChaseGizmo}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showChaseGizmo
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                      : 'bg-[#0b0f17] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Target Radius
                </button>
                <button
                  type="button"
                  onClick={onToggleCollisionShape}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showCollisionShape
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                      : 'bg-[#0b0f17] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Colliders
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Controls & State */}
        {activeTab === 'state' && (
          <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="grid grid-cols-3 gap-1.5 w-32">
                <div />
                <button
                  type="button"
                  {...bindVirtualKey('up')}
                  aria-label="Move forward (W / Up)"
                  className={`h-9 rounded-md border font-mono text-xs font-semibold transition-colors cursor-pointer touch-none ${
                    activeKeys.up
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-[#0b0f17] text-slate-300 border-white/12 hover:border-white/30'
                  }`}
                >
                  W
                </button>
                <div />
                <button
                  type="button"
                  {...bindVirtualKey('left')}
                  aria-label="Move left (A / Left)"
                  className={`h-9 rounded-md border font-mono text-xs font-semibold transition-colors cursor-pointer touch-none ${
                    activeKeys.left
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-[#0b0f17] text-slate-300 border-white/12 hover:border-white/30'
                  }`}
                >
                  A
                </button>
                <button
                  type="button"
                  {...bindVirtualKey('down')}
                  aria-label="Move backward (S / Down)"
                  className={`h-9 rounded-md border font-mono text-xs font-semibold transition-colors cursor-pointer touch-none ${
                    activeKeys.down
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-[#0b0f17] text-slate-300 border-white/12 hover:border-white/30'
                  }`}
                >
                  S
                </button>
                <button
                  type="button"
                  {...bindVirtualKey('right')}
                  aria-label="Move right (D / Right)"
                  className={`h-9 rounded-md border font-mono text-xs font-semibold transition-colors cursor-pointer touch-none ${
                    activeKeys.right
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-[#0b0f17] text-slate-300 border-white/12 hover:border-white/30'
                  }`}
                >
                  D
                </button>
              </div>

              <button
                type="button"
                onPointerDown={triggerVirtualJump}
                className={`h-11 px-5 rounded-lg border font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-none ${
                  activeKeys.jump
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-[#0b0f17] text-slate-200 border-white/15 hover:border-sky-400/50'
                }`}
              >
                Space · Jump
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 text-xs font-mono tabular-nums w-full sm:w-auto">
              <div>
                <span className="text-slate-500 block">player.is_on_floor()</span>
                <span className={telemetry.isOnFloor ? 'text-emerald-300' : 'text-amber-300'}>
                  {telemetry.isOnFloor ? 'true' : 'false'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">player.speed</span>
                <span className="text-slate-200">{horizSpeed.toFixed(2)} m/s</span>
              </div>
              <div>
                <span className="text-slate-500 block">player.velocity.y</span>
                <span className="text-slate-200">{telemetry.velocity.y.toFixed(2)} m/s</span>
              </div>
              <div>
                <span className="text-slate-500 block">follower.distance</span>
                <span className="text-amber-300">
                  {followerTelemetry.distanceToPlayer.toFixed(2)} m
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">follower.velocity</span>
                <span className="text-slate-200">
                  ({followerTelemetry.velocity.x.toFixed(1)}, {followerTelemetry.velocity.z.toFixed(1)})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">player.position</span>
                <span className="text-slate-200">
                  ({telemetry.position.x.toFixed(1)}, {telemetry.position.y.toFixed(1)},{' '}
                  {telemetry.position.z.toFixed(1)})
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: GDScript */}
        {activeTab === 'script' && (
          <div className="p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-0.5 bg-[#0b0f17] rounded-md border border-white/8">
                <button
                  type="button"
                  onClick={() => setScriptTarget('player')}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scriptTarget === 'player'
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Player.gd
                </button>
                <button
                  type="button"
                  onClick={() => setScriptTarget('follower')}
                  className={`px-2.5 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scriptTarget === 'follower'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Follower.gd
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleApplyScript}
                  className="px-3 py-1.5 text-xs font-medium bg-sky-500 text-slate-950 rounded-md hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Apply Script
                </button>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0b0f17] text-slate-200 border border-white/12 rounded-md hover:border-white/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <textarea
              value={draftCode}
              onChange={(e) => setDraftCode(e.target.value)}
              spellCheck={false}
              rows={7}
              className="w-full font-mono text-xs leading-relaxed bg-[#0b0f17] text-slate-200 border border-white/10 rounded-lg p-3 focus:outline-none focus:border-sky-400/60 resize-none"
            />
          </div>
        )}
      </div>
    </div>
  );
};
