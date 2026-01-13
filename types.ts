
export interface GameSettings {
  crosshairColor: string;
  crosshairSize: number;
  timeOfDay: 'day' | 'night';
}

export interface GameState {
  score: number;
  health: number;
  ammo: number;
  maxAmmo: number;
  kills: number;
  isGameOver: boolean;
  isPaused: boolean;
  isReloading: boolean;
  isAiming: boolean; // Added for ADS
  gameStarted: boolean;
  aiCommentary: string;
  settings: GameSettings;
}

export interface Enemy {
  id: string;
  position: [number, number, number];
  health: number;
}

export interface Bullet {
  id: string;
  position: [number, number, number];
  direction: [number, number, number];
  timestamp: number;
}
