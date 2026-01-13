
import React, { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Vector3 } from 'three';

interface Obstacle {
  id: number;
  pos: [number, number, number];
  size: [number, number, number];
}

interface EnemyProps {
  id: string;
  position: [number, number, number];
  health: number;
  isPaused: boolean;
  obstacles: Obstacle[];
}

const Enemy: React.FC<EnemyProps> = ({ id, position, health, isPaused, obstacles }) => {
  const groupRef = useRef<Group>(null);
  const { camera } = useThree();
  
  const currentPos = useRef(new Vector3(position[0], 0, position[2]));
  const speed = useRef(1.3 + Math.random() * 0.7);
  const RADIUS = 0.65;
  const AVOID_THRESHOLD = 3.0; // Дистанция начала обхода

  useEffect(() => {
    if (!isPaused) {
      currentPos.current.set(position[0], 0, position[2]);
    }
  }, [id, position, isPaused]);

  // Проверка блокировки в конкретной точке
  const isBlocked = (pos: Vector3, checkRadius: number = RADIUS) => {
    for (const obs of obstacles) {
      const minX = obs.pos[0] - obs.size[0] / 2 - checkRadius;
      const maxX = obs.pos[0] + obs.size[0] / 2 + checkRadius;
      const minZ = obs.pos[2] - obs.size[2] / 2 - checkRadius;
      const maxZ = obs.pos[2] + obs.size[2] / 2 + checkRadius;

      if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
        return true;
      }
    }
    return false;
  };

  useFrame((state, delta) => {
    if (isPaused) return;

    if (groupRef.current) {
      const playerPos = new Vector3(camera.position.x, 0, camera.position.z);
      const toPlayer = new Vector3().subVectors(playerPos, currentPos.current);
      toPlayer.y = 0;
      const distToPlayer = toPlayer.length();
      
      if (distToPlayer > 1.3) {
        const moveDir = toPlayer.clone().normalize();
        
        // 1. Предсказание столкновения (Look ahead)
        const predictionPoint = currentPos.current.clone().add(moveDir.clone().multiplyScalar(AVOID_THRESHOLD));
        
        let finalDir = moveDir.clone();

        if (isBlocked(predictionPoint)) {
          // Если путь впереди занят, пробуем отклониться влево или вправо
          const rightVector = new Vector3(-moveDir.z, 0, moveDir.x);
          const leftVector = new Vector3(moveDir.z, 0, -moveDir.x);
          
          // Проверяем несколько точек по бокам для выбора лучшего пути
          const checkDist = 1.5;
          const blockedRight = isBlocked(currentPos.current.clone().add(rightVector.clone().multiplyScalar(checkDist)));
          const blockedLeft = isBlocked(currentPos.current.clone().add(leftVector.clone().multiplyScalar(checkDist)));
          
          if (!blockedRight) {
            finalDir.lerp(rightVector, 0.4); // Плавно сворачиваем направо
          } else if (!blockedLeft) {
            finalDir.lerp(leftVector, 0.4); // Плавно сворачиваем налево
          } else {
            // Если всё заблокировано, просто пытаемся "прижаться" к стене
            finalDir.multiplyScalar(0.1);
          }
        }

        const nextStep = currentPos.current.clone().add(finalDir.multiplyScalar(speed.current * delta));
        
        // Физическая проверка - не даем зайти внутрь блока
        if (!isBlocked(nextStep)) {
          currentPos.current.copy(nextStep);
        } else {
          // Скольжение вдоль стены, если шаг заблокирован
          const slideX = currentPos.current.clone().add(new Vector3(finalDir.x, 0, 0));
          if (!isBlocked(slideX)) currentPos.current.x += finalDir.x;
          
          const slideZ = currentPos.current.clone().add(new Vector3(0, 0, finalDir.z));
          if (!isBlocked(slideZ)) currentPos.current.z += finalDir.z;
        }
      }

      groupRef.current.position.set(currentPos.current.x, 0, currentPos.current.z);
      
      // Поворачиваем зомби в сторону движения (не только игрока)
      const lookTarget = currentPos.current.clone().add(toPlayer.normalize().multiplyScalar(5));
      groupRef.current.lookAt(lookTarget.x, 0, lookTarget.z);

      // Анимация
      const walkCycle = Math.sin(state.clock.getElapsedTime() * 5);
      const bobbing = Math.abs(walkCycle) * 0.12;
      
      groupRef.current.children.forEach(child => {
          if (child.name === 'head') child.position.y = 1.9 + bobbing;
          if (child.name === 'body') child.position.y = 0.9 + bobbing;
          if (child.name === 'hp_bar') child.lookAt(camera.position);
      });
    }
  });

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.userData = { isZombie: true, enemyId: id };
      groupRef.current.children.forEach(child => {
        if (child.name === 'head') child.userData = { enemyId: id, part: 'head' };
        else if (child.name === 'body') child.userData = { enemyId: id, part: 'body' };
      });
    }
  }, [id]);

  return (
    <group ref={groupRef}>
      <mesh name="body" position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.2, 1.6, 8]} />
        <meshStandardMaterial color="#2d3a20" roughness={1} />
      </mesh>
      
      <mesh name="head" position={[0, 1.9, 0]} castShadow>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshStandardMaterial color="#3d4a30" />
        <mesh position={[0.1, 0.05, 0.22]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#ff0000" />
        </mesh>
        <mesh position={[-0.1, 0.05, 0.22]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#ff0000" />
        </mesh>
      </mesh>

      <group name="hp_bar" position={[0, 2.4, 0]}>
        <mesh>
          <planeGeometry args={[0.7 * (health / 100), 0.06]} />
          <meshBasicMaterial color={health > 50 ? "#4ade80" : "#f87171"} />
        </mesh>
        <mesh position={[0, 0, -0.01]}>
          <planeGeometry args={[0.72, 0.08]} />
          <meshBasicMaterial color="#000" transparent opacity={0.5} />
        </mesh>
      </group>
    </group>
  );
};

export default Enemy;
