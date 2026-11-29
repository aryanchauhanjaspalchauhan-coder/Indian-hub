import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import {
  FollowerParams,
  formatFollowerGdScript,
  formatGdScript,
  PhysicsParams,
} from '../physics/characterBody3D';

interface ScriptModalProps {
  open: boolean;
  onClose: () => void;
  params: PhysicsParams;
  onChangeParams: (next: PhysicsParams) => void;
  followerParams: FollowerParams;
  onChangeFollowerParams: (next: FollowerParams) => void;
}

export const ScriptModal: React.FC<ScriptModalProps> = ({
  open,
  onClose,
  params,
  onChangeParams,
  followerParams,
  onChangeFollowerParams,
}) => {
  const [selectedScript, setSelectedScript] = useState<'player' | 'follower'>('follower');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const code =
    selectedScript === 'player'
      ? formatGdScript(params)
      : formatFollowerGdScript(followerParams);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#111722] border border-white/12 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                CharacterBody3D Script Reference
              </h2>
              <p className="text-xs text-slate-400">
                Live GDScript synced with current viewport parameters
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-[#0b0f17] rounded-md border border-white/10">
              <button
                type="button"
                onClick={() => setSelectedScript('player')}
                className={`px-2.5 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedScript === 'player'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Player.gd
              </button>
              <button
                type="button"
                onClick={() => setSelectedScript('follower')}
                className={`px-2.5 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedScript === 'follower'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Follower.gd
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-500 text-slate-950 rounded-md hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close script reference"
              className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <pre className="font-mono text-xs leading-relaxed bg-[#0b0f17] text-slate-200 border border-white/10 rounded-lg p-4 overflow-x-auto select-text">
            {code}
          </pre>

          {selectedScript === 'player' ? (
            <div className="space-y-3 border-t border-white/8 pt-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Deceleration Mode (move_toward)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Your player script uses{' '}
                    <code className="font-mono text-slate-300">move_toward(velocity.x, 0, speed)</code>
                    , which stops horizontal motion in a single physics tick. Toggle smooth delta friction to compare feel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeParams({ ...params, useDeltaStop: !params.useDeltaStop })
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    params.useDeltaStop
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : 'bg-[#0b0f17] border-white/12 text-slate-300 hover:text-white'
                  }`}
                >
                  {params.useDeltaStop ? 'Smooth Delta Stop' : 'Instant Script Stop'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 border-t border-white/8 pt-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xs font-semibold text-slate-200">
                    Follower Gravity & Group Lookup
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Your follower script queries{' '}
                    <code className="font-mono text-slate-300">get_first_node_in_group("player")</code>{' '}
                    and omits vertical gravity. Toggle gravity to test how the chaser handles ledges and ramps.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeFollowerParams({
                      ...followerParams,
                      applyGravity: !followerParams.applyGravity,
                    })
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    followerParams.applyGravity
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : 'bg-[#0b0f17] border-white/12 text-slate-300 hover:text-white'
                  }`}
                >
                  {followerParams.applyGravity ? 'Gravity Enabled' : 'No Gravity (Exact)'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
