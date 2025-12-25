import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, OrnamentData } from '../types';
import { CONFIG, COLORS } from '../constants';

interface OrnamentsProps {
  treeState: TreeState;
}

export const Ornaments: React.FC<OrnamentsProps> = ({ treeState }) => {
  const ornamentRef = useRef<THREE.InstancedMesh>(null); // Regular balls
  const boxRef = useRef<THREE.InstancedMesh>(null);
  const stickRef = useRef<THREE.InstancedMesh>(null);
  
  const targetProgress = treeState === TreeState.COLLAPSED ? 0 : 1;
  const currentProgress = useRef(0);

  // Generate Data segregated by type
  const { ornaments, boxes, sticks } = useMemo(() => {
    const ornamentsData: OrnamentData[] = [];
    const boxesData: OrnamentData[] = [];
    const sticksData: OrnamentData[] = [];

    // Helper to generate positions
    const getPositions = () => {
      const t = Math.random(); 
      const y = t * CONFIG.TREE_HEIGHT - (CONFIG.TREE_HEIGHT / 2);
      const rBase = (1 - t) * CONFIG.TREE_RADIUS;
      const angle = Math.random() * Math.PI * 2;
      // Add more randomness to radius for depth
      const r = rBase * (0.8 + Math.random() * 0.4); 
      
      const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      
      const chaosPos = new THREE.Vector3(
        (Math.random() - 0.5) * CONFIG.EXPLOSION_RADIUS * 1.5,
        (Math.random() - 0.5) * CONFIG.EXPLOSION_RADIUS * 1.5,
        (Math.random() - 0.5) * CONFIG.EXPLOSION_RADIUS * 1.5
      );
      
      return { treePos, chaosPos };
    };

    // 1. Boxes & Spheres
    for (let i = 0; i < CONFIG.ORNAMENT_COUNT; i++) {
      const { treePos, chaosPos } = getPositions();
      const typeRand = Math.random();
      
      if (typeRand < 0.35) { // Increased chance for boxes
        // BOXES (Gifts) - ADDED GREEN COLORS HERE
        const colors = [
            COLORS.RED_VELVET, 
            COLORS.GOLD_ROSE, 
            COLORS.EMERALD_DEEP, // Green
            COLORS.EMERALD_LIGHT, // Green
            COLORS.BLUE_ICE, 
            COLORS.PURPLE_ROYAL, 
            COLORS.SILVER
        ];
        const col = colors[Math.floor(Math.random() * colors.length)];
        boxesData.push({
          id: i,
          treePos, chaosPos, color: col,
          scale: new THREE.Vector3().setScalar(Math.random() * 0.4 + 0.2),
          type: 'box',
          rotationSpeed: new THREE.Vector3(Math.random(), Math.random(), Math.random())
        });
      } else {
        // SPHERES
        const colors = [COLORS.GOLD_METALLIC, COLORS.RED_VELVET, COLORS.SILVER, COLORS.BLUE_ICE, COLORS.EMERALD_LIGHT];
        const col = colors[Math.floor(Math.random() * colors.length)];
        ornamentsData.push({
          id: i,
          treePos, chaosPos, color: col,
          scale: new THREE.Vector3().setScalar(Math.random() * 0.3 + 0.15),
          type: 'sphere',
          rotationSpeed: new THREE.Vector3(0, Math.random(), 0)
        });
      }
    }

    // 2. Sticks
    for (let i = 0; i < CONFIG.STICK_COUNT; i++) {
      const { treePos, chaosPos } = getPositions();
      sticksData.push({
        id: i + 10000,
        treePos, chaosPos,
        color: COLORS.WHITE,
        scale: new THREE.Vector3(0.06, Math.random() * 1.5 + 0.5, 0.06), // Thin and tall
        type: 'stick',
        rotationSpeed: new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.5, Math.random() * 0.2)
      });
    }

    return { ornaments: ornamentsData, boxes: boxesData, sticks: sticksData };
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Initialize Colors
  useEffect(() => {
    if (ornamentRef.current) {
      ornaments.forEach((d, i) => ornamentRef.current!.setColorAt(i, d.color));
      ornamentRef.current.instanceColor!.needsUpdate = true;
    }
    if (boxRef.current) {
      boxes.forEach((d, i) => boxRef.current!.setColorAt(i, d.color));
      boxRef.current.instanceColor!.needsUpdate = true;
    }
    if (stickRef.current) {
      sticks.forEach((d, i) => stickRef.current!.setColorAt(i, d.color));
      stickRef.current.instanceColor!.needsUpdate = true;
    }
  }, [ornaments, boxes, sticks]);

  useFrame((state, delta) => {
    currentProgress.current = THREE.MathUtils.lerp(
      currentProgress.current,
      targetProgress,
      delta * CONFIG.ANIMATION_SPEED
    );
    const t = currentProgress.current;
    const time = state.clock.elapsedTime;

    const updateMesh = (ref: React.RefObject<THREE.InstancedMesh | null>, data: OrnamentData[]) => {
      if (!ref.current) return;
      data.forEach((d, i) => {
        const pos = new THREE.Vector3().lerpVectors(d.treePos, d.chaosPos, t);
        
        // Floating noise in chaos
        if (t > 0.01) {
           pos.y += Math.sin(time + d.id) * 0.05 * t;
           pos.x += Math.cos(time * 0.5 + d.id) * 0.05 * t;
        }

        dummy.position.copy(pos);
        
        if (d.type === 'stick') {
            dummy.rotation.set(
                Math.sin(time + d.id) * 0.1 * t, 
                time * 0.5 + d.rotationSpeed.y, 
                Math.cos(time + d.id) * 0.1 * t
            );
        } else {
            dummy.rotation.x += d.rotationSpeed.x * 0.01;
            dummy.rotation.y += d.rotationSpeed.y * 0.02;
            dummy.rotation.z += d.rotationSpeed.z * 0.01;
        }
        
        dummy.scale.copy(d.scale);
        dummy.updateMatrix();
        ref.current!.setMatrixAt(i, dummy.matrix);
      });
      ref.current.instanceMatrix.needsUpdate = true;
    };

    updateMesh(ornamentRef, ornaments);
    updateMesh(boxRef, boxes);
    updateMesh(stickRef, sticks);
  });

  return (
    <group>
      {/* 1. Regular Ornaments */}
      <instancedMesh ref={ornamentRef} args={[undefined, undefined, ornaments.length]} castShadow receiveShadow>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
          roughness={0.9} 
          metalness={0.1} 
          envMapIntensity={0.2}
        />
      </instancedMesh>

      {/* 2. Boxes (Now including green ones) */}
      <instancedMesh ref={boxRef} args={[undefined, undefined, boxes.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.3} metalness={0.4} />
      </instancedMesh>

      {/* 3. Sticks */}
      <instancedMesh ref={stickRef} args={[undefined, undefined, sticks.length]} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshStandardMaterial color="white" roughness={0.1} metalness={0.1} emissive="white" emissiveIntensity={0.3} />
      </instancedMesh>
    </group>
  );
};
