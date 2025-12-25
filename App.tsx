import React, { useState, useEffect, useRef } from 'react';
import { AppScene } from './components/Scene';
import { UI } from './components/UI';
import { initializeVision, detectGesture } from './services/visionService';
import { TreeState, HandGesture, PhotoData } from './types';
import { CONFIG } from './constants';
import * as THREE from 'three';

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.COLLAPSED);
  const [gesture, setGesture] = useState<HandGesture>(HandGesture.UNKNOWN);
  const [landmarks, setLandmarks] = useState<any[]>([]);
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const requestRef = useRef<number>(0);

  // Helper to calculate Cone Radius at a given Y height
  // Tree goes from Y=-9 to Y=9 (Height 18)
  // Radius is 6.5 at bottom (-9), 0 at top (9)
  const getConeRadius = (y: number) => {
    const height = CONFIG.TREE_HEIGHT; // 18
    const maxRadius = CONFIG.TREE_RADIUS; // 6.5
    const bottomY = -height / 2; // -9
    
    // Normalize Y to 0..1 (0 at bottom, 1 at top)
    // Actually we want 0 at top for radius 0, 1 at bottom for radius max
    // t = (y - bottomY) / height; // 0 at bottom, 1 at top
    // radius = maxRadius * (1 - t)
    
    const t = (y - bottomY) / height;
    const r = maxRadius * (1 - t);
    return Math.max(0, r); // Clamp to 0 just in case
  };

  // Initialize Default Photos
  useEffect(() => {
    const defaults = [
      'https://picsum.photos/id/102/400/300',
      'https://picsum.photos/id/106/300/400',
      'https://picsum.photos/id/164/400/400',
    ].map((url, i) => {
      // Calculate positions
      const yPos = (i * 4) - 4; // -4, 0, 4 (Increased spacing)
      const angle = (i / 3) * Math.PI * 2;
      
      // Get radius at this height and add small offset to sit on surface
      const surfaceRadius = getConeRadius(yPos);
      const r = surfaceRadius + 0.2; // Very close to foliage
      
      return {
        id: `def-${i}`,
        url,
        treePos: new THREE.Vector3(Math.cos(angle) * r, yPos, Math.sin(angle) * r),
        chaosPos: new THREE.Vector3(Math.random()*20-10, Math.random()*20-10, Math.random()*20-10),
        aspectRatio: 1
      };
    });
    setPhotos(defaults);
  }, []);

  // Initialize Vision
  useEffect(() => {
    const startWebcam = async () => {
      try {
        await initializeVision();
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadeddata = predictWebcam;
          }
        }
      } catch (err) {
        console.error("Error initializing vision:", err);
      }
    };
    startWebcam();
  }, []);

  const predictWebcam = () => {
    if (videoRef.current) {
      const { gesture: detectedGesture, landmarks: detectedLandmarks } = detectGesture(videoRef.current);
      
      setGesture(detectedGesture);
      setLandmarks(detectedLandmarks);

      // State Machine Transition Logic
      setTreeState(prevState => {
        // 1. Collapse
        if (detectedGesture === HandGesture.CLOSED_FIST) {
          return TreeState.COLLAPSED;
        }
        
        // 2. Explode
        if (detectedGesture === HandGesture.OPEN_PALM || detectedGesture === HandGesture.VICTORY) {
          // Only switch to Exploded if currently collapsed or zooming (to reset zoom)
          if (prevState === TreeState.COLLAPSED) {
             return TreeState.EXPLODED;
          }
           // If we were zoomed, open palm also exits zoom but stays exploded
          if (prevState === TreeState.PHOTO_ZOOM) {
             return TreeState.EXPLODED;
          }
          return prevState; // Stay Exploded
        }

        // 3. Zoom / Grab
        if (detectedGesture === HandGesture.PINCH) {
          if (prevState === TreeState.EXPLODED) {
            return TreeState.PHOTO_ZOOM;
          }
        }

        return prevState;
      });

      requestRef.current = requestAnimationFrame(predictWebcam);
    }
  };

  // Handle Photo Uploads - REPLACES existing photos
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const fileList = Array.from(e.target.files);
      
      // Use Golden Angle for even distribution without overlapping
      const goldenAngle = Math.PI * (3 - Math.sqrt(5)); 
      
      const newPhotos: PhotoData[] = fileList.map((file, i) => {
        const url = URL.createObjectURL(file as Blob);
        
        // Evenly spread vertically from -6.5 to 6.5
        const step = 13 / (fileList.length || 1);
        const yPos = -6.5 + (i * step) + (Math.random() * 0.5); 
        
        const angle = i * goldenAngle;
        
        // Dynamic radius based on Y to match cone shape
        const surfaceRadius = getConeRadius(yPos);
        const radius = surfaceRadius + 0.2; // Sit just on top

        return {
          id: `upload-${Date.now()}-${i}`,
          url,
          treePos: new THREE.Vector3(Math.cos(angle) * radius, yPos, Math.sin(angle) * radius),
          chaosPos: new THREE.Vector3((Math.random()-0.5)*30, (Math.random()-0.5)*30, (Math.random()-0.5)*30),
          aspectRatio: 1
        };
      });
      
      // REPLACING old photos with new ones
      setPhotos(newPhotos);
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#050505]">
      <AppScene 
        treeState={treeState} 
        gesture={gesture} 
        landmarks={landmarks} 
        photos={photos} 
      />
      <UI 
        gesture={gesture} 
        treeState={treeState} 
        onUpload={handleUpload} 
        videoRef={videoRef}
      />
    </div>
  );
};

export default App;