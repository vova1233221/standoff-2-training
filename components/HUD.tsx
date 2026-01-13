
import React from 'react';
import { GameState } from '../types';
import { Shield, Target, Zap, MessageSquare, Settings as SettingsIcon, RotateCw } from 'lucide-react';

interface HUDProps {
  gameState: GameState;
  onReload: () => void;
  onOpenSettings: () => void;
}

const HUD: React.FC<HUDProps> = ({ gameState, onReload, onOpenSettings }) => {
  return (
    <div className="fixed inset-0 pointer-events-none p-8 flex flex-col justify-between select-none z-30">
      {/* Top Bar */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md border-l-4 border-red-500 px-4 py-2 rounded-r-md">
            <Target className="w-6 h-6 text-red-500" />
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 font-mono uppercase tracking-widest">Team Score</span>
              <span className="text-2xl font-bold font-mono text-white">{gameState.score.toString().padStart(6, '0')}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md border-l-4 border-yellow-500 px-4 py-2 rounded-r-md">
            <Zap className="w-6 h-6 text-yellow-500" />
            <div className="flex flex-col">
              <span className="text-xs text-gray-400 font-mono uppercase tracking-widest">Eliminations</span>
              <span className="text-2xl font-bold font-mono text-white">{gameState.kills}</span>
            </div>
          </div>
        </div>

        {/* Tactical Info & Settings Button */}
        <div className="flex flex-col items-end gap-4">
          <div className="max-w-xs animate-pulse">
            {gameState.aiCommentary && (
              <div className="flex items-start gap-3 bg-black/80 backdrop-blur-xl border border-blue-500/50 p-4 rounded-xl shadow-2xl shadow-blue-500/20">
                <MessageSquare className="w-5 h-5 text-blue-400 flex-shrink-0 mt-1" />
                <p className="text-blue-100 text-sm font-medium italic">
                  "{gameState.aiCommentary}"
                </p>
              </div>
            )}
          </div>
          <button 
            onClick={onOpenSettings}
            className="pointer-events-auto bg-black/60 hover:bg-white/10 text-white/50 hover:text-white p-3 rounded-full border border-white/10 transition-all backdrop-blur-md"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Center Reloading Alert */}
      {gameState.isReloading && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-4">
          <div className="bg-black/80 border border-white/20 px-8 py-4 rounded-2xl backdrop-blur-xl shadow-2xl flex items-center gap-4">
            <RotateCw className="w-8 h-8 text-yellow-500 animate-spin" />
            <span className="text-white font-black text-2xl tracking-tighter italic uppercase">Reloading Tactical Gear...</span>
          </div>
        </div>
      )}

      {/* Bottom Bar */}
      <div className="flex justify-between items-end">
        <div className="flex items-center gap-6">
          {/* Health */}
          <div className="relative w-64 h-12 bg-gray-900/80 rounded-full overflow-hidden border border-white/10 p-1">
            <div 
              className={`h-full bg-gradient-to-r ${gameState.health > 30 ? 'from-red-600 to-red-400' : 'from-red-800 to-red-600 animate-pulse'} rounded-full transition-all duration-300 flex items-center px-4`}
              style={{ width: `${gameState.health}%` }}
            >
              <Shield className="w-5 h-5 text-white mr-2" />
              <span className="text-white font-bold">{gameState.health}</span>
            </div>
          </div>
        </div>

        {/* Ammo */}
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-baseline gap-2 text-white drop-shadow-lg">
            <span className="text-5xl font-black font-mono">{gameState.ammo}</span>
            <span className="text-xl text-gray-400 font-mono">/ {gameState.maxAmmo}</span>
          </div>
          <div className="w-48 h-1 bg-white/20 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-150 ${gameState.ammo < 5 ? 'bg-red-500' : 'bg-white'} ${gameState.isReloading ? 'bg-yellow-500 animate-pulse' : ''}`}
              style={{ width: `${(gameState.ammo / gameState.maxAmmo) * 100}%` }}
            />
          </div>
          {gameState.ammo < 5 && !gameState.isReloading && (
            <button 
              onClick={onReload}
              className="mt-2 pointer-events-auto bg-red-600 hover:bg-red-700 text-white px-4 py-1 text-xs font-bold rounded animate-bounce transition-colors"
            >
              PRESS R TO RELOAD
            </button>
          )}
        </div>
      </div>

      {/* Instruction Toast */}
      {!gameState.isPaused && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-24 text-center">
          <p className="text-white/30 text-xs font-mono tracking-[0.3em] uppercase">
            Click to engage &bull; WASD to maneuver &bull; R to Reload &bull; Esc to config
          </p>
        </div>
      )}
    </div>
  );
};

export default HUD;
