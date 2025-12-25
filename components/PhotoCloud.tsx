import React, { useRef, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, PhotoData } from '../types';
import { CONFIG } from '../constants';
import { Image } from '@react-three/drei';

interface PhotoCloudProps {
  photos: PhotoData[];
  treeState: TreeState;
}

const SinglePhoto: React.FC<{ photo: PhotoData; treeState: TreeState; index: number }> = ({ photo, treeState, index }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetProgress = treeState === TreeState.COLLAPSED ? 0 : 1;
  const currentProgress = useRef(0);
  
  // Calculate stable static rotation for COLLAPSED state once
  // This prevents recalculating it every frame which can cause jitter
  const stableRotation = useMemo(() => {
    // 1. Face Outward: Rotation around Y axis matches the polar angle of position (x, z)
    const angleY = Math.atan2(photo.treePos.x, photo.treePos.z);
    
    // 2. Tilt Top Inward: Rotation around X axis. 
    // Negative X rotation tips the top (Y+) towards the back (Z-).
    // Since we faced Z+ outward, Z- is inward (towards tree center).
    const angleX = -THREE.MathUtils.degToRad(20);
    
    return new THREE.Euler(angleX, angleY, 0);
  }, [photo.treePos]);

  // Zoom State variables
  const isZoomed = treeState === TreeState.PHOTO_ZOOM;
  // Use a simple heuristic: if zoomed, the first photo is the target (simplified for demo)
  const isTarget = isZoomed && index === 0; 

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    currentProgress.current = THREE.MathUtils.lerp(
      currentProgress.current,
      targetProgress,
      delta * CONFIG.ANIMATION_SPEED
    );

    let targetPos = new THREE.Vector3().lerpVectors(
        photo.treePos,
        photo.chaosPos,
        currentProgress.current
    );

    // Position update
    meshRef.current.position.lerp(targetPos, delta * 3);

    // Rotation Logic
    if (isTarget) {
      // 1. Zoomed in: Face camera
      meshRef.current.lookAt(state.camera.position);
    } else if (treeState === TreeState.COLLAPSED) {
      // 2. Tree Form: Use stable local rotation
      // Do NOT use lookAt() here because the parent group is rotating.
      // Using lookAt with local coordinates creates conflicts with world space.
      if (currentProgress.current < 0.05) {
         // Snap to stable rotation when fully collapsed to avoid micro-jitter
         meshRef.current.rotation.copy(stableRotation);
      } else {
         // Lerp rotation if needed, but for now direct set is most stable
         meshRef.current.rotation.copy(stableRotation);
      }
      
    } else {
      // 3. Exploded: Face Camera
      meshRef.current.lookAt(state.camera.position);
    }

    // Scale Logic
    // Base scale 2.2
    const scaleBase = 2.2;
    let scale = scaleBase;

    if (isTarget) {
      scale = 6;
    } 

    // Smoothly interpolate scale
    meshRef.current.scale.lerp(new THREE.Vector3(scale, scale * (1/photo.aspectRatio), 1), delta * 3);
  });

  return (
    <Image
      ref={meshRef}
      url={photo.url}
      transparent
      opacity={1}
      side={THREE.DoubleSide}
    />
  );
};

export const PhotoCloud: React.FC<PhotoCloudProps> = ({ photos, treeState }) => {
  return (
    <group>
      {photos.map((photo, i) => (
        <SinglePhoto key={photo.id} photo={photo} treeState={treeState} index={i} />
      ))}
    </group>
  );
};