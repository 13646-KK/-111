import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Environment, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { PhotoCloud } from './PhotoCloud';
import { Spirals } from './Spirals';
import { TopStar } from './TopStar';
import { TreeState, HandGesture, PhotoData } from '../types';
import { COLORS, CONFIG } from '../constants';

interface SceneProps {
  treeState: TreeState;
  gesture: HandGesture;
  landmarks: any[];
  photos: PhotoData[];
}

const CameraHandler: React.FC<{ gesture: HandGesture; landmarks: any[]; treeState: TreeState }> = ({ gesture, landmarks, treeState }) => {
  const { camera } = useThree();
  const basePos = useRef(new THREE.Vector3(0, 0, 35)); 

  useFrame((state, delta) => {
    // If gesture is OPEN_PALM or VICTORY in EXPLODED mode, rotate camera based on hand position
    if (treeState === TreeState.EXPLODED && landmarks.length > 0) {
      // Map hand x (0-1) to angle
      const wrist = landmarks[0];
      const x = (wrist.x - 0.5) * 2; // -1 to 1
      const y = (wrist.y - 0.5) * 2;
      
      const targetX = Math.sin(x * 2) * 40;
      const targetZ = Math.cos(x * 2) * 40;
      const targetY = -y * 15;

      const targetPos = new THREE.Vector3(targetX, targetY, targetZ);
      camera.position.lerp(targetPos, delta * 1.5);
      camera.lookAt(0, 0, 0); 
    } else if (treeState === TreeState.COLLAPSED) {
      // Reset slowly
      camera.position.lerp(basePos.current, delta);
      camera.lookAt(0, 0, 0); 
    }
  });

  return null;
};

// Component to handle continuous rotation of the whole tree group
const RotatingTreeGroup: React.FC<{ children: React.ReactNode; treeState: TreeState }> = ({ children, treeState }) => {
    const groupRef = useRef<THREE.Group>(null);
    useFrame((state, delta) => {
        if (groupRef.current) {
            // Constant rotation regardless of state
            groupRef.current.rotation.y += delta * 0.15;
        }
    });

    // Moved down significantly (y: -6.5) and Scaled down (1.5) to fit star in frame
    return (
        <group ref={groupRef} position={[0, -6.5, 0]} scale={[1.5, 1.5, 1.5]}>
            {children}
        </group>
    );
};

export const AppScene: React.FC<SceneProps> = ({ treeState, gesture, landmarks, photos }) => {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 0, 35], fov: 45 }}
      gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}
    >
      <color attach="background" args={['#020508']} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      {/* Lighting - Trump Luxury Style */}
      <ambientLight intensity={0.6} color={COLORS.EMERALD_DEEP} />
      <pointLight position={[10, 20, 10]} intensity={2.5} color={COLORS.GOLD_METALLIC} castShadow />
      <pointLight position={[-10, -5, 10]} intensity={1.5} color={COLORS.RED_VELVET} />
      <spotLight 
        position={[0, 30, 0]} 
        angle={0.6} 
        penumbra={0.5} 
        intensity={4} 
        color="#fff" 
        castShadow 
        shadow-bias={-0.0001}
      />

      <Environment preset="city" />

      {/* Rotating Tree Group */}
      <RotatingTreeGroup treeState={treeState}>
        <TopStar treeState={treeState} />
        <Foliage treeState={treeState} />
        <Ornaments treeState={treeState} />
        {/* SnowGlobes removed as per request to remove transparent spheres in center */}
        <Spirals treeState={treeState} />
        <PhotoCloud photos={photos} treeState={treeState} />
      </RotatingTreeGroup>

      <CameraHandler gesture={gesture} landmarks={landmarks} treeState={treeState} />

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
          luminanceThreshold={CONFIG.BLOOM_THRESHOLD} 
          luminanceSmoothing={0.9} 
          intensity={CONFIG.BLOOM_INTENSITY} 
          radius={CONFIG.BLOOM_RADIUS}
        />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </Canvas>
  );
};
