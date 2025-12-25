import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { CONFIG, COLORS } from '../constants';

interface TopStarProps {
  treeState: TreeState;
}

export const TopStar: React.FC<TopStarProps> = ({ treeState }) => {
  const groupRef = useRef<THREE.Group>(null);
  const starMeshRef = useRef<THREE.Mesh>(null);
  
  const targetProgress = treeState === TreeState.COLLAPSED ? 0 : 1;
  const currentProgress = useRef(0);

  // Top of the tree position
  const topY = CONFIG.TREE_HEIGHT / 2;
  // Increased Y offset from +1.8 to +2.2 to further separate from foliage and prevent clipping
  const treePos = new THREE.Vector3(0, topY + 2.2, 0); 
  const chaosPos = new THREE.Vector3(0, 15, 0); 

  // Generate 5-Pointed Star Shape
  const starShape = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    // Adjusted size: Reduced from 0.9 to 0.8 to fit inside the smaller sphere
    const outerRadius = 0.8;
    const innerRadius = 0.4;
    
    for (let i = 0; i < points * 2; i++) {
        // Offset by +PI/2 so the first outer point (i=0) points straight UP (0, 1) in 3D space
        const angle = (i * Math.PI) / points + Math.PI / 2;
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }, []);

  const extrudeSettings = useMemo(() => ({
    depth: 0.2, 
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.03,
    bevelSegments: 2
  }), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    currentProgress.current = THREE.MathUtils.lerp(
      currentProgress.current,
      targetProgress,
      delta * CONFIG.ANIMATION_SPEED
    );

    // Position Interpolation
    const pos = new THREE.Vector3().lerpVectors(treePos, chaosPos, currentProgress.current);
    pos.y += Math.sin(state.clock.elapsedTime * 1.5) * 0.2; // Float
    groupRef.current.position.copy(pos);
    
    // Rotation
    if (starMeshRef.current) {
        starMeshRef.current.rotation.y += delta * 0.5;
    }
  });

  return (
    <group ref={groupRef}>
      <pointLight color={COLORS.GLOW} intensity={5} distance={20} castShadow />
      
      {/* The Star */}
      <mesh ref={starMeshRef}>
        <extrudeGeometry args={[starShape, extrudeSettings]} />
        <meshStandardMaterial 
          color={COLORS.GOLD_METALLIC} 
          emissive={COLORS.GLOW}
          emissiveIntensity={0.8}
          roughness={0.1}
          metalness={1.0}
        />
      </mesh>

      {/* Transparent Sphere Surrounding the Star - Reduced radius from 1.3 to 1.15 */}
      <mesh>
        <sphereGeometry args={[1.15, 32, 32]} />
        <meshPhysicalMaterial 
            color={COLORS.WHITE}
            transparent={true}
            opacity={0.3}
            roughness={0}
            metalness={0.1}
            transmission={0.6} // Glass-like transmission
            thickness={0.5}
            clearcoat={1}
            side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};
