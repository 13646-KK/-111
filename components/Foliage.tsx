import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { CONFIG, COLORS } from '../constants';

// Custom Shader for the Foliage
const FoliageShaderMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uProgress: { value: 0 }, // 0 = Tree, 1 = Chaos
    uColor1: { value: new THREE.Color(COLORS.GOLD_METALLIC) }, // Gold
    uColor2: { value: new THREE.Color(COLORS.GLOW) }, // Bright Glow
    uPixelRatio: { value: typeof window !== 'undefined' ? window.devicePixelRatio : 2 }
  },
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    uniform float uPixelRatio;
    
    attribute vec3 aChaosPos;
    attribute float aSize;
    attribute float aSparkleOffset;
    
    varying float vSparkle;
    varying vec2 vUv;

    // Cubic easing for smoother transition
    float easeInOutCubic(float x) {
      return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
    }

    void main() {
      vUv = uv;
      vSparkle = sin(uTime * 3.0 + aSparkleOffset); // Faster sparkle

      vec3 treePos = position;
      vec3 chaosPos = aChaosPos;

      // Add some noise movement when in chaos mode
      chaosPos.x += sin(uTime * 0.5 + aSparkleOffset) * 0.5;
      chaosPos.y += cos(uTime * 0.3 + aSparkleOffset) * 0.5;

      float t = easeInOutCubic(uProgress);
      vec3 newPos = mix(treePos, chaosPos, t);

      vec4 mvPosition = modelViewMatrix * vec4(newPos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      
      // Size attenuation
      gl_PointSize = aSize * uPixelRatio * (250.0 / -mvPosition.z);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor1;
    uniform vec3 uColor2;
    varying float vSparkle;

    void main() {
      // Circular particle
      vec2 center = gl_PointCoord - 0.5;
      float dist = length(center);
      if (dist > 0.5) discard;

      // Sparkle gradient
      float intensity = smoothstep(-1.0, 1.0, vSparkle);
      vec3 color = mix(uColor1, uColor2, intensity);
      
      // Bright center core - Further reduced for softer glow (was 0.15)
      color += vec3(0.05) * (1.0 - dist * 2.0);

      gl_FragColor = vec4(color, 1.0);
    }
  `
};

interface FoliageProps {
  treeState: TreeState;
}

export const Foliage: React.FC<FoliageProps> = ({ treeState }) => {
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  
  // Calculate Target Progress based on state
  const targetProgress = treeState === TreeState.COLLAPSED ? 0 : 1;
  const currentProgress = useRef(0);

  const particles = useMemo(() => {
    const count = CONFIG.FOLIAGE_COUNT;
    const positions = new Float32Array(count * 3);
    const chaosPositions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const sparkleOffsets = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // 1. Tree Position (Organic Distribution)
      const t = i / count;
      
      // Basic Cone Shape parameters
      const baseY = t * CONFIG.TREE_HEIGHT - (CONFIG.TREE_HEIGHT / 2);
      const baseRadius = (1 - t) * CONFIG.TREE_RADIUS; 
      
      // Add randomness to break regularity
      // 1. Vertical Jitter
      const yRandom = baseY + (Math.random() - 0.5) * 1.5;
      
      // 2. Radial Jitter (Volumetric thickness)
      // Push some particles deeper inside, some further out
      const rRandom = baseRadius * (0.8 + Math.random() * 0.5); 
      
      // 3. Angular Jitter (Break the spiral)
      // Instead of a perfect spiral (t * constant), we add random offsets
      const angle = (t * Math.PI * 60) + (Math.random() * Math.PI * 2);
      
      positions[i * 3] = Math.cos(angle) * rRandom;
      positions[i * 3 + 1] = yRandom;
      positions[i * 3 + 2] = Math.sin(angle) * rRandom;

      // 2. Chaos Position (Random Sphere)
      const phi = Math.acos(-1 + (2 * i) / count);
      const theta = Math.sqrt(count * Math.PI) * phi;
      const rChaos = CONFIG.EXPLOSION_RADIUS * Math.cbrt(Math.random()); 
      
      chaosPositions[i * 3] = rChaos * Math.cos(theta) * Math.sin(phi);
      chaosPositions[i * 3 + 1] = rChaos * Math.sin(theta) * Math.sin(phi);
      chaosPositions[i * 3 + 2] = rChaos * Math.cos(phi);

      // Attributes
      sizes[i] = Math.random() * 0.6 + 0.3; // Slightly larger for gold glow
      sparkleOffsets[i] = Math.random() * 100;
    }

    return { positions, chaosPositions, sizes, sparkleOffsets };
  }, []);

  useFrame((state, delta) => {
    if (shaderRef.current) {
      // Animate progress
      currentProgress.current = THREE.MathUtils.lerp(
        currentProgress.current,
        targetProgress,
        delta * CONFIG.ANIMATION_SPEED
      );
      
      shaderRef.current.uniforms.uProgress.value = currentProgress.current;
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particles.positions.length / 3}
          array={particles.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aChaosPos"
          count={particles.chaosPositions.length / 3}
          array={particles.chaosPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSize"
          count={particles.sizes.length}
          array={particles.sizes}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aSparkleOffset"
          count={particles.sparkleOffsets.length}
          array={particles.sparkleOffsets}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        attach="material"
        args={[FoliageShaderMaterial]}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending} // Additive for glowing gold effect
      />
    </points>
  );
};
