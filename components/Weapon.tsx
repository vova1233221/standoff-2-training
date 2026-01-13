
import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, Group, MathUtils } from 'three';

interface WeaponProps {
  isFiring: boolean;
  isReloading: boolean;
  isAiming: boolean;
}

const Weapon: React.FC<WeaponProps> = ({ isFiring, isReloading, isAiming }) => {
  const groupRef = useRef<Group>(null);
  const recoilRef = useRef(0);
  const swayRef = useRef(new Vector3());
  const reloadAnimRef = useRef(0);
  const adsAnimRef = useRef(0); // 0 (hip) to 1 (ads)

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Hip fire position
      const hipPos = new Vector3(0.45, -0.4, -0.7);
      // ADS position (aligned to camera center)
      const adsPos = new Vector3(0, -0.16, -0.5);
      
      // Interpolate ADS state
      const adsTarget = isAiming && !isReloading ? 1 : 0;
      adsAnimRef.current = MathUtils.lerp(adsAnimRef.current, adsTarget, delta * 12);

      // Recoil logic
      if (isFiring && !isReloading) {
        recoilRef.current = isAiming ? 0.05 : 0.12; // Lower recoil in ADS
      }
      recoilRef.current = Math.max(0, recoilRef.current - delta * 1.5);
      
      // Sway logic (reduced in ADS)
      const time = state.clock.getElapsedTime();
      const swayFactor = isAiming ? 0.002 : 0.008;
      const swayX = Math.sin(time * 3) * swayFactor;
      const swayY = Math.abs(Math.cos(time * 3)) * swayFactor;
      swayRef.current.set(swayX, swayY, 0);

      // Reload logic
      if (isReloading) {
        reloadAnimRef.current = Math.min(1, reloadAnimRef.current + delta * 0.66);
      } else {
        reloadAnimRef.current = Math.max(0, reloadAnimRef.current - delta * 2);
      }

      // Position Calculation
      const currentTargetPos = new Vector3().lerpVectors(hipPos, adsPos, adsAnimRef.current);
      const pos = currentTargetPos.clone().add(swayRef.current);
      
      if (reloadAnimRef.current > 0) {
        const t = reloadAnimRef.current;
        const tiltAmount = Math.sin(t * Math.PI);
        pos.x -= tiltAmount * 0.3;
        pos.y -= tiltAmount * 0.2;
        pos.z += tiltAmount * 0.1;
        groupRef.current.rotation.set(-tiltAmount * 0.8, -tiltAmount * 0.5, -tiltAmount * 0.3);
      } else {
        // Subtle tilt when aiming
        const aimTilt = adsAnimRef.current * 0.02;
        groupRef.current.rotation.set(-recoilRef.current * 0.8 + aimTilt, 0, 0);
      }

      pos.z += recoilRef.current;
      groupRef.current.position.copy(pos);
    }
  });

  // Вспомогательная функция для проброса userData
  const weaponData = { isWeapon: true };

  return (
    <group ref={groupRef}>
      {/* --- Bullpup Body --- */}
      <mesh position={[0, 0, 0]} castShadow userData={weaponData}>
        <boxGeometry args={[0.08, 0.18, 0.6]} />
        <meshStandardMaterial color="#111" roughness={0.3} metalness={0.9} />
      </mesh>

      {/* Buttstock */}
      <mesh position={[0, -0.05, 0.35]} castShadow userData={weaponData}>
        <boxGeometry args={[0.07, 0.2, 0.2]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.6} />
      </mesh>

      {/* Grip */}
      <mesh position={[0, -0.22, 0.1]} rotation={[0.4, 0, 0]} castShadow userData={weaponData}>
        <boxGeometry args={[0.06, 0.15, 0.08]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>

      {/* Handguard */}
      <mesh position={[0, 0.05, -0.25]} castShadow userData={weaponData}>
        <boxGeometry args={[0.06, 0.06, 0.4]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>

      {/* Barrel */}
      <mesh position={[0, 0.05, -0.6]} rotation={[Math.PI / 2, 0, 0]} castShadow userData={weaponData}>
        <cylinderGeometry args={[0.018, 0.018, 0.3, 12]} />
        <meshStandardMaterial color="#050505" metalness={1} roughness={0.1} />
      </mesh>

      {/* --- Tactical Gear --- */}
      
      {/* Holographic Sight Base */}
      <mesh position={[0, 0.12, -0.1]} castShadow userData={weaponData}>
        <boxGeometry args={[0.04, 0.05, 0.15]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>

      {/* Sight Lens */}
      <mesh position={[0, 0.16, -0.1]} userData={weaponData}>
        <boxGeometry args={[0.04, 0.04, 0.01]} />
        <meshStandardMaterial color="#22d3ee" transparent opacity={0.4} emissive="#22d3ee" emissiveIntensity={0.5} />
      </mesh>

      {/* Magazine */}
      <mesh position={[0, -0.3, 0.25]} rotation={[0.1, 0, 0]} userData={weaponData}>
        <boxGeometry args={[0.06, 0.25, 0.1]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>

      {/* Muzzle Flash */}
      {isFiring && !isReloading && (
        <group position={[0, 0.05, -0.8]}>
          <pointLight intensity={15} color="#ffcc00" distance={4} />
          <mesh rotation={[0, 0, Math.random() * Math.PI]} userData={weaponData}>
            <coneGeometry args={[0.1, 0.3, 4]} rotation={[-Math.PI / 2, 0, 0]} />
            <meshBasicMaterial color="#fff600" transparent opacity={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export default Weapon;
