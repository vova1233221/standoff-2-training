
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameScene from './components/GameScene';
import HUD from './components/HUD';
import Crosshair from './components/Crosshair';
import { GameState } from './types';
import { getCombatCommentary } from './geminiService';
import { WEAPON_CONFIG } from './constants';
import { Trophy, Play, Settings as SettingsIcon, Info, RefreshCw, X, Sun, Moon } from 'lucide-react';

const App: React.FC = () => {
  const [showSettings, setShowSettings] = useState(false);
  const gameContainerRef = useRef<HTMLDivElement>(null);

  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    health: 100,
    ammo: 30,
    maxAmmo: 30,
    kills: 0,
    isGameOver: false,
    isPaused: true,
    isReloading: false,
    isAiming: false,
    gameStarted: false,
    aiCommentary: "Awaiting deployment orders...",
    settings: {
      crosshairColor: '#4ade80', // green-400
      crosshairSize: 32,
      timeOfDay: 'day'
    }
  });

  // Максимально тихий и безопасный метод захвата курсора
  const safeRequestLock = () => {
    // Если уже заблокировано, ничего не делаем
    if (document.pointerLockElement) return;

    const element = gameContainerRef.current;
    if (!element) return;

    try {
      const promise = element.requestPointerLock();
      
      // Обработка Promise (для современных браузеров типа Chrome)
      if (promise && typeof (promise as any).catch === 'function') {
        (promise as any).catch((e: any) => {
          const msg = e?.message || "";
          // Игнорируем специфические ошибки отмены и разрешений
          if (
            msg.includes('exited the lock') || 
            msg.includes('user gesture') || 
            e.name === 'NotAllowedError' ||
            e.name === 'SecurityError'
          ) {
            return;
          }
          console.debug("Pointer Lock quiet failure:", msg);
        });
      }
    } catch (err) {
      // Игнорируем синхронные ошибки в старых браузерах
    }
  };

  const handleStartGame = () => {
    // Захватываем курсор немедленно в контексте клика
    safeRequestLock();
    
    setGameState(prev => ({
      ...prev,
      score: 0,
      health: 100,
      ammo: 30,
      maxAmmo: 30,
      kills: 0,
      isGameOver: false,
      isPaused: false,
      isReloading: false,
      isAiming: false,
      gameStarted: true,
      aiCommentary: "Sector contaminated. Clear all infected.",
    }));
    
    getCombatCommentary('start', 0).then(commentary => {
       setGameState(prev => ({ ...prev, aiCommentary: commentary }));
    });
  };

  const handleCloseSettings = () => {
    setShowSettings(false);
    // Важно: вызываем блокировку сразу, пока активен жест клика по кнопке "Apply/Close"
    safeRequestLock();
  };

  const handleKill = useCallback(async () => {
    setGameState(prev => {
      const newKills = prev.kills + 1;
      const newScore = prev.score + 100;
      return {
        ...prev,
        kills: newKills,
        score: newScore,
      };
    });

    getCombatCommentary('kill', gameState.score + 100).then(commentary => {
       setGameState(prev => ({ ...prev, aiCommentary: commentary }));
    });
  }, [gameState.score]);

  const handlePlayerDamage = useCallback((amount: number) => {
    setGameState(prev => {
      const newHealth = Math.max(0, prev.health - amount);
      if (newHealth <= 0 && !prev.isGameOver) {
        return { ...prev, health: 0, isGameOver: true, isPaused: true };
      }
      return { ...prev, health: newHealth };
    });
  }, []);

  const handleReload = useCallback(() => {
    if (gameState.isReloading || gameState.ammo === gameState.maxAmmo) return;
    setGameState(prev => ({ ...prev, isReloading: true, isAiming: false }));
    setTimeout(() => {
      setGameState(prev => ({ 
        ...prev, 
        ammo: prev.maxAmmo, 
        isReloading: false 
      }));
    }, WEAPON_CONFIG.RELOAD_TIME);
  }, [gameState.isReloading, gameState.ammo, gameState.maxAmmo]);

  const updateSetting = (key: keyof typeof gameState.settings, value: any) => {
    setGameState(prev => ({
      ...prev,
      settings: { ...prev.settings, [key]: value }
    }));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyR' && gameState.gameStarted && !gameState.isPaused) handleReload();
      if (e.code === 'Escape' && gameState.gameStarted) {
        // При нажатии Esc браузер сам сбрасывает Pointer Lock, мы просто показываем UI
        setShowSettings(true);
      }
    };
    
    const onContextMenu = (e: MouseEvent) => {
      if (gameState.gameStarted) e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('contextmenu', onContextMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, [handleReload, gameState.gameStarted, gameState.isPaused]);

  if (gameState.isGameOver) {
    return (
      <div className="fixed inset-0 bg-red-950 flex flex-col items-center justify-center z-50 p-10">
        <h2 className="text-6xl font-black text-white mb-4 uppercase tracking-tighter">You were consumed</h2>
        <p className="text-red-200 text-xl mb-8">Eliminations: {gameState.kills} | Final Score: {gameState.score}</p>
        <button 
          onClick={handleStartGame}
          className="flex items-center gap-3 bg-white text-red-950 px-8 py-4 rounded-full font-bold text-xl hover:scale-110 transition-transform"
        >
          <RefreshCw className="w-6 h-6" />
          REDEPLOY
        </button>
      </div>
    );
  }

  return (
    <div ref={gameContainerRef} className="relative w-full h-screen overflow-hidden bg-black">
      {!gameState.gameStarted && (
        <div className="fixed inset-0 bg-[#050505] flex items-center justify-center z-40 overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className={`absolute w-[500px] h-[500px] ${gameState.settings.timeOfDay === 'day' ? 'bg-orange-500' : 'bg-green-900'} rounded-full blur-[120px] -top-20 -left-20 animate-pulse`}></div>
            <div className={`absolute w-[500px] h-[500px] ${gameState.settings.timeOfDay === 'day' ? 'bg-blue-400' : 'bg-red-900'} rounded-full blur-[120px] -bottom-20 -right-20 animate-pulse delay-700`}></div>
          </div>

          <div className="relative z-10 flex flex-col items-center max-w-2xl text-center px-6">
            <div className="mb-4 inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 px-4 py-1 rounded-full">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span>
              <span className="text-green-500 text-xs font-bold tracking-widest uppercase">Infection Detected</span>
            </div>
            
            <h1 className="text-7xl md:text-9xl font-black text-white tracking-tighter mb-2 italic">
              GEMINI<span className="text-green-600">STRIKE</span>
            </h1>
            <p className="text-gray-400 text-lg md:text-xl font-medium mb-12 tracking-wide">
              Survive the zombie outbreak. Headshots deal maximum damage.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              <button 
                onClick={handleStartGame}
                className="group relative flex items-center justify-center gap-3 bg-green-600 hover:bg-green-500 text-white font-bold py-6 px-8 rounded-2xl transition-all duration-300 hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(22,163,74,0.3)] overflow-hidden"
              >
                <Play className="w-6 h-6 fill-current" />
                <span className="text-2xl uppercase tracking-tighter">Purge Area</span>
              </button>
              
              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setShowSettings(true)}
                  className="flex items-center gap-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 py-4 px-6 rounded-2xl transition-all"
                >
                  <SettingsIcon className="w-5 h-5 text-gray-400" />
                  <span className="font-semibold uppercase text-sm tracking-wider">Tactical Settings</span>
                </button>
                <button className="flex items-center gap-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 py-4 px-6 rounded-2xl transition-all">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <span className="font-semibold uppercase text-sm tracking-wider">Survivor Stats</span>
                </button>
              </div>
            </div>

            <div className="mt-12 flex items-center gap-8 text-gray-500 text-xs font-mono uppercase tracking-[0.2em]">
              <span className="flex items-center gap-2"><Info className="w-3 h-3" /> WASD: MOVE</span>
              <span>&bull;</span>
              <span className="flex items-center gap-2">L-CLICK: FIRE</span>
              <span>&bull;</span>
              <span className="flex items-center gap-2">R-CLICK: AIM</span>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl p-6">
          <div className="bg-neutral-900 border border-white/10 w-full max-w-md rounded-3xl p-8 relative overflow-hidden shadow-2xl pointer-events-auto">
            <button 
              onClick={handleCloseSettings}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <h2 className="text-2xl font-black text-white mb-8 uppercase tracking-tighter italic">Tactical Gear Config</h2>
            
            <div className="space-y-8">
              {/* Crosshair Color */}
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-4">Crosshair Color</label>
                <div className="flex gap-4">
                  {['#4ade80', '#22d3ee', '#f87171', '#fbbf24', '#ffffff'].map(color => (
                    <button
                      key={color}
                      onClick={() => updateSetting('crosshairColor', color)}
                      className={`w-10 h-10 rounded-full border-2 transition-all ${gameState.settings.crosshairColor === color ? 'border-white scale-110 shadow-lg' : 'border-transparent scale-100'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Crosshair Size */}
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-4">Crosshair Size</label>
                <input 
                  type="range" min="16" max="64" step="4"
                  value={gameState.settings.crosshairSize}
                  onChange={(e) => updateSetting('crosshairSize', parseInt(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-green-500"
                />
              </div>

              {/* Time of Day */}
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-4">Time of Day</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => updateSetting('timeOfDay', 'day')}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${gameState.settings.timeOfDay === 'day' ? 'bg-white text-black border-white' : 'bg-white/5 text-gray-400 border-white/10'}`}
                  >
                    <Sun className="w-5 h-5" />
                    <span className="font-bold text-sm uppercase">Day</span>
                  </button>
                  <button
                    onClick={() => updateSetting('timeOfDay', 'night')}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${gameState.settings.timeOfDay === 'night' ? 'bg-white text-black border-white' : 'bg-white/5 text-gray-400 border-white/10'}`}
                  >
                    <Moon className="w-5 h-5" />
                    <span className="font-bold text-sm uppercase">Night</span>
                  </button>
                </div>
              </div>
            </div>

            <button 
              onClick={handleCloseSettings}
              className="w-full mt-10 bg-green-600 hover:bg-green-500 text-white font-black py-4 rounded-xl transition-all uppercase tracking-tighter"
            >
              Apply Configurations
            </button>
          </div>
        </div>
      )}

      {gameState.gameStarted && (
        <>
          <GameScene 
            gameState={gameState} 
            setGameState={setGameState} 
            onKill={handleKill} 
            onDamagePlayer={handlePlayerDamage}
            isSettingsOpen={showSettings}
            onPointerUnlock={() => setShowSettings(true)}
          />
          {!showSettings && <Crosshair color={gameState.settings.crosshairColor} size={gameState.settings.crosshairSize} />}
          <HUD gameState={gameState} onReload={handleReload} onOpenSettings={() => setShowSettings(true)} />
        </>
      )}
    </div>
  );
};

export default App;
