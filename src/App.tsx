/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { CameraPreset, GodotViewport, VirtualInputState } from './components/GodotViewport';
import { ScriptModal } from './components/ScriptModal';
import {
  CharacterTelemetry,
  DEFAULT_FOLLOWER_PARAMS,
  DEFAULT_PHYSICS_PARAMS,
  FollowerParams,
  FollowerTelemetry,
  PhysicsParams,
} from './physics/characterBody3D';

const INITIAL_TELEMETRY: CharacterTelemetry = {
  position: { x: 0, y: 0, z: 1.8 },
  velocity: { x: 0, y: 0, z: 0 },
  inputDir: { x: 0, y: 0 },
  direction: { x: 0, y: 0, z: 0 },
  isOnFloor: true,
  isOnWall: false,
  isOnCeiling: false,
  justLanded: false,
  justJumped: false,
  facingAngle: Math.PI,
  walkCycle: 0,
};

const INITIAL_FOLLOWER_TELEMETRY: FollowerTelemetry = {
  position: { x: -3.2, y: 0, z: 6.4 },
  velocity: { x: 0, y: 0, z: 0 },
  distanceToPlayer: 5.6,
  isChasing: true,
  isOnFloor: true,
  isOnWall: false,
  facingAngle: 0.45,
  walkCycle: 0,
};

export default function App() {
  const [params, setParams] = useState<PhysicsParams>(DEFAULT_PHYSICS_PARAMS);
  const [followerParams, setFollowerParams] = useState<FollowerParams>(DEFAULT_FOLLOWER_PARAMS);
  const [telemetry, setTelemetry] = useState<CharacterTelemetry>(INITIAL_TELEMETRY);
  const [followerTelemetry, setFollowerTelemetry] = useState<FollowerTelemetry>(
    INITIAL_FOLLOWER_TELEMETRY
  );
  const [activeKeys, setActiveKeys] = useState({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
  });

  const [showCollisionShape, setShowCollisionShape] = useState(true);
  const [showVelocityVector, setShowVelocityVector] = useState(true);
  const [showChaseGizmo, setShowChaseGizmo] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('chase');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState(0);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [scriptModalOpen, setScriptModalOpen] = useState(false);

  const virtualInputRef = useRef<VirtualInputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpQueued: false,
  });

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetTrigger((c) => c + 1);
  }, []);

  const handleReset = useCallback(() => {
    setResetTrigger((c) => c + 1);
  }, []);

  // 'H' shortcut to toggle HUD controls, 'R' shortcut to reset positions
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName.toLowerCase();
      if (tag === 'textarea' || tag === 'input') return;
      if (e.code === 'KeyH' && !e.repeat) {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'KeyR' && !e.repeat) {
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0f1520]">
      {/* Isolated 3D WebGL Viewport */}
      <GodotViewport
        params={params}
        followerParams={followerParams}
        showCollisionShape={showCollisionShape}
        showVelocityVector={showVelocityVector}
        showChaseGizmo={showChaseGizmo}
        cameraPreset={cameraPreset}
        cameraPresetTrigger={cameraPresetTrigger}
        resetTrigger={resetTrigger}
        virtualInputRef={virtualInputRef}
        onTelemetry={setTelemetry}
        onFollowerTelemetry={setFollowerTelemetry}
        onActiveKeysChange={setActiveKeys}
      />

      {/* Minimal Top Bar Overlay (solid translucent surface, zero backdrop-blur) */}
      <header className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between gap-4 pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-1">
          <div className="inline-flex items-center gap-4 px-4 py-2 bg-[#111722]/[0.92] border border-white/10 rounded-xl shadow-lg">
            <span className="font-display text-sm sm:text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
              CharacterBody3D Lab
            </span>
          </div>
          <p className="hidden md:block px-1 text-xs text-slate-400">
            WASD or Arrow keys to move · Space to jump · Drag to orbit
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 px-2 py-1.5 bg-[#111722]/[0.92] border border-white/10 rounded-xl shadow-lg">
          <div className="hidden sm:flex items-center gap-1 pr-2 border-r border-white/10">
            {(
              [
                { id: 'chase', label: 'Chase' },
                { id: 'iso', label: 'Iso' },
                { id: 'side', label: 'Side' },
              ] as const
            ).map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => handleSelectCamera(view.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraPreset === view.id
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {view.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset character positions (R)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setScriptModalOpen(true)}
            className="px-3.5 py-1.5 text-xs font-medium bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Script
          </button>
        </div>
      </header>

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        params={params}
        onChangeParams={setParams}
        followerParams={followerParams}
        onChangeFollowerParams={setFollowerParams}
        telemetry={telemetry}
        followerTelemetry={followerTelemetry}
        activeKeys={activeKeys}
        showCollisionShape={showCollisionShape}
        onToggleCollisionShape={() => setShowCollisionShape((v) => !v)}
        showVelocityVector={showVelocityVector}
        onToggleVelocityVector={() => setShowVelocityVector((v) => !v)}
        showChaseGizmo={showChaseGizmo}
        onToggleChaseGizmo={() => setShowChaseGizmo((v) => !v)}
        virtualInputRef={virtualInputRef}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
      />

      {/* Full Script Reference Modal */}
      <ScriptModal
        open={scriptModalOpen}
        onClose={() => setScriptModalOpen(false)}
        params={params}
        onChangeParams={setParams}
        followerParams={followerParams}
        onChangeFollowerParams={setFollowerParams}
      />
    </div>
  );
}
