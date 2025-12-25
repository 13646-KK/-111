import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState } from '../types';
import { CONFIG } from '../constants';

const SnowGlobeShader = {
  uniforms: {
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      vUv = uv;
      vPosition = position;
      vNormal = normalize(normalMatrix * normal);
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec3 vWorldPosition;

    // Simple 3D Noise function
    float mod289(float x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
    vec4 mod289(vec4 x){return x - floor(x * (1.0 / 289.0)) * 289.0;}
    vec4 perm(vec4 x){return mod289(((x * 34.0) + 1.0) * x);}

    float noise(vec3 p){
        vec3 a = floor(p);
        vec3 d = p - a;
        d = d * d * (3.0 - 2.0 * d);
        vec4 b = a.xxyy + vec4(0.0, 1.0, 0.0, 1.0);
        vec4 k1 = perm(b.xyxy);
        vec4 k2 = perm(k1.xyxy + b.zzww);
        vec4 c = k2 + a.zzzz;
        vec4 k3 = perm(c);
        vec4 k4 = perm(c + 1.0);
        vec4 o1 = fract(k3 * (1.0 / 41.0));
        vec4 o2 = fract(k4 * (1.0 / 41.0));
        vec4 o3 = o2 * d.z + o1 * (1.0 - d.z);
        vec2 o4 = o3.yw * d.x + o3.xz * (1.0 - d.x);
        return o4.y * d.y + o4.x * (1.0 - d.y);
    }

    void main() {
      // Glass effect (Transparent)
      vec3 viewDir = normalize(cameraPosition - vWorldPosition);
      float fresnel = pow(1.0 - dot(viewDir, vNormal), 2.0);
      vec4 glassColor = vec4(0.9, 0.95, 1.0, 0.1 + fresnel * 0.3);

      // Snow Particles inside (White)
      // We map position + time to noise.
      float scale = 15.0; // Higher scale for smaller particles
      vec3 animPos = vPosition + vec3(0.0, -uTime * 0.1, 0.0);
      float n = noise(animPos * scale);
      
      float snow = 0.0;
      if(n > 0.75) { // Threshold for sparseness
        snow = 1.0;
      }
      
      vec3 finalColor = mix(glassColor.rgb, vec3(1.0), snow);
      float alpha = max(glassColor.a, snow); // Particles are opaque

      gl_FragColor = vec4(finalColor, alpha);
    }
  `
};

interface SnowGlobesProps {
  treeState: TreeState;
}

export const SnowGlobes: React.FC<SnowGlobesProps> = ({ treeState }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const targetProgress = treeState === TreeState.COLLAPSED ? 0 : 1;
  const currentProgress = useRef(0);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  const { data } = useMemo(() => {
    const temp = [];
    const count = 80; // More small globes
    for (let i = 0; i < count; i++) {
      const t = Math.random(); 
      const y = t * CONFIG.TREE_HEIGHT - (CONFIG.TREE_HEIGHT / 2);
      const rBase = (1 - t) * CONFIG.TREE_RADIUS;
      const angle = Math.random() * Math.PI * 2;
      const r = rBase + 0.5; // Sit on the surface
      
      const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const chaosPos = new THREE.Vector3(
        (Math.random() - 0.5) * CONFIG.EXPLOSION_RADIUS * 1.2,
        (Math.random() - 0.5) * CONFIG.EXPLOSION_RADIUS * 1.2,
        (Math.random() - 0.5) * CONFIG.EXPLOSION_RADIUS * 1.2
      );

      temp.push({ treePos, chaosPos, scale: Math.random() * 0.2 + 0.2 }); // Small size
    }
    return { data: temp };
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (!meshRef.current || !shaderRef.current) return;

    currentProgress.current = THREE.MathUtils.lerp(
      currentProgress.current,
      targetProgress,
      delta * CONFIG.ANIMATION_SPEED
    );
    
    // Update Shader Time
    shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;

    data.forEach((d, i) => {
      const pos = new THREE.Vector3().lerpVectors(d.treePos, d.chaosPos, currentProgress.current);
      if (currentProgress.current > 0.01) {
         pos.y += Math.sin(state.clock.elapsedTime + i) * 0.03 * currentProgress.current;
      }

      dummy.position.copy(pos);
      dummy.scale.setScalar(d.scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, data.length]}>
      <sphereGeometry args={[1, 32, 32]} />
      <shaderMaterial
        ref={shaderRef}
        args={[SnowGlobeShader]}
        transparent
        depthWrite={false}
        // side={THREE.DoubleSide} // Single side looks better for glass bubbles
        blending={THREE.NormalBlending}
      />
    </instancedMesh>
  );
};
