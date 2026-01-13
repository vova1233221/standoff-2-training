
import { ContactShadows, Environment, PointerLockControls, Sky, Stars } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Enemy as IEnemy, GameState } from '../types';
import Enemy from './Enemy';
import Weapon from './Weapon';

interface Obstacle {
  id: number;
  pos: [number, number, number];
  size: [number, number, number];
}

interface GameSceneProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onKill: () => void;
  onDamagePlayer: (amount: number) => void;
  isSettingsOpen: boolean;
  onPointerUnlock?: () => void;
}

// Улучшенная функция проверки столкновений
const checkCollision = (pos: THREE.Vector3, obstacles: Obstacle[], radius: number = 0.4) => {
  for (const obs of obstacles) {
    const minX = obs.pos[0] - obs.size[0] / 2 - radius;
    const maxX = obs.pos[0] + obs.size[0] / 2 + radius;
    const minZ = obs.pos[2] - obs.size[2] / 2 - radius;
    const maxZ = obs.pos[2] + obs.size[2] / 2 + radius;

    if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
      return true;
    }
  }
  return false;
};

const PlayerController: React.FC<{ 
  isFiring: boolean; 
  isPaused: boolean; 
  isReloading: boolean; 
  isAiming: boolean;
  obstacles: Obstacle[];
}> = ({ isFiring, isPaused, isReloading, isAiming, obstacles }) => {
  const { camera } = useThree();
  const moveState = useRef({ forward: false, backward: false, left: false, right: false });
  const weaponGroup = useRef<THREE.Group>(null);

  useEffect(() => {
    if (isPaused) {
      moveState.current = { forward: false, backward: false, left: false, right: false };
    }
  }, [isPaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPaused) return;
      switch (e.code) {
        case 'KeyW': moveState.current.forward = true; break;
        case 'KeyS': moveState.current.backward = true; break;
        case 'KeyA': moveState.current.left = true; break;
        case 'KeyD': moveState.current.right = true; break;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': moveState.current.forward = false; break;
        case 'KeyS': moveState.current.backward = false; break;
        case 'KeyA': moveState.current.left = false; break;
        case 'KeyD': moveState.current.right = false; break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isPaused]);

  useFrame((state, delta) => {
    if (isPaused) return;
    
    const moveSpeed = isAiming ? 3.5 : 7.0;
    const direction = new THREE.Vector3();
    const frontVector = new THREE.Vector3(0, 0, Number(moveState.current.backward) - Number(moveState.current.forward));
    const sideVector = new THREE.Vector3(Number(moveState.current.left) - Number(moveState.current.right), 0, 0);

    direction
      .subVectors(frontVector, sideVector)
      .normalize()
      .multiplyScalar(moveSpeed * delta)
      .applyQuaternion(camera.quaternion);
    
    // Полноценная обработка "скольжения" (sliding) вдоль стен
    // Проверяем движение по X
    const nextX = camera.position.clone().add(new THREE.Vector3(direction.x, 0, 0));
    if (!checkCollision(nextX, obstacles)) {
      camera.position.x += direction.x;
    }

    // Проверяем движение по Z
    const nextZ = camera.position.clone().add(new THREE.Vector3(0, 0, direction.z));
    if (!checkCollision(nextZ, obstacles)) {
      camera.position.z += direction.z;
    }

    camera.position.y = 1.7; // Фиксация высоты глаз

    const targetFOV = isAiming ? 60 : 85;
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFOV, delta * 12);
    camera.updateProjectionMatrix();

    if (weaponGroup.current) {
      weaponGroup.current.position.copy(camera.position);
      weaponGroup.current.quaternion.copy(camera.quaternion);
    }
  });

  return (
    <group ref={weaponGroup}>
      <Weapon isFiring={isFiring && !isPaused} isReloading={isReloading} isAiming={isAiming} />
    </group>
  );
};

const GameWorld: React.FC<GameSceneProps> = ({ gameState, setGameState, onKill, onDamagePlayer, isSettingsOpen, onPointerUnlock }) => {
  const [enemies, setEnemies] = useState<IEnemy[]>([]);
  const [isFiring, setIsFiring] = useState(false);
  const lastShotTime = useRef(0);
  const lastDamageTime = useRef(0);
  const { camera, scene } = useThree();

  const obstacles: Obstacle[] = useMemo(() => {
    // Генерация препятствий (блоков)
    return Array.from({ length: 45 }).map((_, i) => ({
      id: i,
      pos: [(Math.random() - 0.5) * 120, 1.5, (Math.random() - 0.5) * 120] as [number, number, number],
      size: [2.5, 3, 2.5] as [number, number, number] // Фиксированные блоки для удобства навигации
    }));
  }, []);

  useEffect(() => {
    const initialEnemies = Array.from({ length: 14 }, (_, i) => ({
      id: `zombie-${i}-${Math.random()}`,
      position: [(Math.random() - 0.5) * 100, 0, (Math.random() - 0.5) * 100] as [number, number, number],
      health: 100
    }));
    setEnemies(initialEnemies);
  }, []);

  useFrame((state) => {
    if (isSettingsOpen) return;
    
    const now = state.clock.getElapsedTime();
    if (now - lastDamageTime.current < 0.7) return;

    scene.children.forEach((obj) => {
      if (obj.userData?.isZombie) {
        const zombieXZ = new THREE.Vector3(obj.position.x, 0, obj.position.z);
        const playerXZ = new THREE.Vector3(camera.position.x, 0, camera.position.z);
        if (zombieXZ.distanceTo(playerXZ) < 1.4) {
          onDamagePlayer(12);
          lastDamageTime.current = now;
        }
      }
    });
  });

  const handleShoot = useCallback(() => {
    if (isSettingsOpen || gameState.isReloading) return;
    const now = Date.now();
    if (now - lastShotTime.current < 110 || gameState.ammo <= 0) return;

    lastShotTime.current = now;
    setIsFiring(true);
    setTimeout(() => setIsFiring(false), 50);

    setGameState(prev => ({ ...prev, ammo: prev.ammo - 1 }));

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    if (intersects.length > 0) {
      let hitInfo: { id: string; part: string } | null = null;
      
      for (const intersect of intersects) {
        if (intersect.object.userData?.isWeapon) continue;
        if (intersect.object.userData?.enemyId) {
          hitInfo = { id: intersect.object.userData.enemyId, part: intersect.object.userData.part };
          break;
        }
        if (intersect.object.type === 'Mesh' && !intersect.object.userData?.isZombie) break;
      }

      if (hitInfo) {
        const damage = hitInfo.part === 'head' ? 100 : 35;
        setEnemies(prev => {
          const target = prev.find(e => e.id === hitInfo!.id);
          if (!target) return prev;
          const newHealth = target.health - damage;
          if (newHealth <= 0) {
            onKill();
            setTimeout(() => {
              setEnemies(curr => [...curr, {
                id: `zombie-${Date.now()}-${Math.random()}`,
                position: [(Math.random() - 0.5) * 110, 0, (Math.random() - 0.5) * 110] as [number, number, number],
                health: 100
              }]);
            }, 3000);
            return prev.filter(e => e.id !== hitInfo!.id);
          }
          return prev.map(e => e.id === hitInfo!.id ? { ...e, health: newHealth } : e);
        });
      }
    }
  }, [camera, scene, gameState.ammo, gameState.isReloading, onKill, setGameState, isSettingsOpen]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      if (e.button === 0) handleShoot();
      else if (e.button === 2) setGameState(prev => ({ ...prev, isAiming: true }));
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) setGameState(prev => ({ ...prev, isAiming: false }));
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [handleShoot, setGameState]);

  const isDay = gameState.settings.timeOfDay === 'day';

  return (
    <>
      <Sky sunPosition={isDay ? [100, 80, 20] : [100, -2, 20]} turbidity={isDay ? 0.05 : 0.1} rayleigh={isDay ? 0.1 : 0.5} />
      {!isDay && <Stars radius={150} depth={50} count={5000} factor={4} />}
      <ambientLight intensity={isDay ? 0.7 : 0.35} />
      <directionalLight position={[20, 50, 20]} intensity={isDay ? 1.2 : 0.5} castShadow shadow-mapSize={[2048, 2048]} color={isDay ? "#ffffff" : "#b9d5ff"} />
      <Environment preset={isDay ? "city" : "night"} />
      
      {/* Пол */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[1000, 1000]} />
        <meshStandardMaterial color={isDay ? "#1a1a1a" : "#0a0d10"} roughness={1} />
      </mesh>
      <gridHelper args={[1000, 100, 0x333333, 0x222222]} position={[0, 0.01, 0]} />

      {/* Блоки-препятствия */}
      {obstacles.map(box => (
        <mesh key={`obstacle-${box.id}`} position={box.pos} castShadow receiveShadow>
          <boxGeometry args={box.size} />
          <meshStandardMaterial color={isDay ? "#222" : "#121518"} metalness={0.6} roughness={0.2} />
        </mesh>
      ))}

      {/* Враги */}
      {enemies.map(enemy => (
        <Enemy 
          key={enemy.id} 
          id={enemy.id} 
          position={enemy.position} 
          health={enemy.health} 
          isPaused={isSettingsOpen} 
          obstacles={obstacles}
        />
      ))}

      {/* Контроллер игрока */}
      <PlayerController 
        isFiring={isFiring} 
        isPaused={isSettingsOpen} 
        isReloading={gameState.isReloading} 
        isAiming={gameState.isAiming} 
        obstacles={obstacles}
      />
      
      <ContactShadows opacity={0.6} scale={200} blur={2.5} far={10} />
      <PointerLockControls enabled={!isSettingsOpen} onUnlock={onPointerUnlock} />
    </>
  );
};

const GameScene: React.FC<GameSceneProps> = (props) => {
  return (
    <div className="w-full h-full bg-black">
      <Canvas shadows camera={{ position: [0, 1.7, 5], fov: 85 }}>
        <GameWorld {...props} />
      </Canvas>
    </div>
  );
};

export default GameScene;
