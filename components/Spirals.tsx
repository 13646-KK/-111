import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { CONFIG, COLORS } from '../constants';
import { Line } from '@react-three/drei';

interface SpiralsProps {
  treeState: TreeState;
}

const SingleSpiral: React.FC<{ index: number; treeState: TreeState }> = ({ index, treeState }) => {
  const lineRef = useRef<any>(null);
  const targetProgress = treeState === TreeState.COLLAPSED ? 0 : 1;
  const currentProgress = useRef(0);
  
  // Create points for spiral with irregularity
  const points = useMemo(() => {
    const pts = [];
    const seed = index * 123.45;
    const rand = (n: number) => Math.sin(seed * n); 

    const baseTurns = 3.5;
    const turns = baseTurns + rand(1) * 1.5; 
    
    const heightBase = CONFIG.TREE_HEIGHT;
    const startY = (rand(2) * 4) - (heightBase / 2) - 2; 
    const endY = (heightBase / 2) + (rand(3) * 2); 
    const totalH = endY - startY;

    const segments = 120;
    const offsetAngle = (Math.PI * 2 * index) / CONFIG.SPIRAL_COUNT;
    
    const freq = 5 + rand(4) * 5; 

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = t * Math.PI * 2 * turns + offsetAngle;
      
      const yCurrent = startY + t * totalH;
      const relativeH = (yCurrent + heightBase/2) / heightBase;
      const baseRadius = Math.max(0, (1 - relativeH) * (CONFIG.TREE_RADIUS + 1.5));
      
      const wobble = Math.sin(t * freq) * 0.5;
      const r = baseRadius + 1.0 + wobble;
      
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      
      pts.push(new THREE.Vector3(x, yCurrent, z));
    }
    return pts;
  }, [index]);

  useFrame((state, delta) => {
    if (!lineRef.current) return;
    
    currentProgress.current = THREE.MathUtils.lerp(
      currentProgress.current,
      targetProgress,
      delta * CONFIG.ANIMATION_SPEED
    );

    const s = 1 + currentProgress.current * 3;
    lineRef.current.scale.set(s, s, s);
    
    lineRef.current.material.opacity = 0.6 * (1 - currentProgress.current);
    
    if(currentProgress.current > 0.1) {
        lineRef.current.rotation.y += delta * 0.1;
        lineRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.5 + index) * 0.2;
    } else {
        lineRef.current.rotation.set(0,0,0);
    }
  });

  return (
    <Line
      ref={lineRef}
      points={points}
      color="#ffffff" // White glowing light
      lineWidth={1.5} 
      transparent
      opacity={0.6}
      toneMapped={false}
    />
  );
};

export const Spirals: React.FC<SpiralsProps> = ({ treeState }) => {
  const lines = Array.from({ length: CONFIG.SPIRAL_COUNT }, (_, i) => i);
  return (
    <group>
      {lines.map(i => (
        <SingleSpiral key={i} index={i} treeState={treeState} />
      ))}
    </group>
  );
};
