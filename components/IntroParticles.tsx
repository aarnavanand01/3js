'use client';

import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { introMotion } from '@/components/intro/introMotion';

const vertexShader = `
  uniform float uTime;
  uniform float uBurst;
  uniform float uCooling;
  uniform float uOpacity;
  uniform float uPixelRatio;
  attribute vec3 aDirection;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vAlpha;

  float expoOut(float value) {
    return value >= 1.0 ? 1.0 : 1.0 - exp2(-10.0 * value);
  }

  void main() {
    float burst = expoOut(clamp(uBurst, 0.0, 1.0));
    vec3 particlePosition = aDirection * aSpeed * burst * 4.8;
    particlePosition += aDirection * sin(uTime * 0.45 + aSeed * 18.0) * 0.012;

    float cooling = clamp(uCooling, 0.0, 1.0);
    vec3 cyan = vec3(0.22, 0.74, 0.97);
    vec3 purple = vec3(0.49, 0.36, 1.0);
    vec3 navy = vec3(0.04, 0.07, 0.17);
    if (cooling < 0.34) {
      vColor = mix(vec3(1.0), cyan, smoothstep(0.0, 0.34, cooling));
    } else if (cooling < 0.68) {
      vColor = mix(cyan, purple, smoothstep(0.34, 0.68, cooling));
    } else {
      vColor = mix(purple, navy, smoothstep(0.68, 1.0, cooling));
    }

    vec4 viewPosition = modelViewMatrix * vec4(particlePosition, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (14.0 / -viewPosition.z) * (1.0 - cooling * 0.68), 1.0, 9.0);
    vAlpha = uOpacity * (1.0 - cooling * 0.25);
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
    float softEdge = 1.0 - smoothstep(0.18, 0.5, distanceFromCenter);
    gl_FragColor = vec4(vColor, softEdge * vAlpha);
  }
`;

function randomValue(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function ParticlePoints() {
  const width = useThree((state) => state.size.width);
  const pixelRatio = useThree((state) => state.gl.getPixelRatio());
  const count = width < 700 ? 2500 : 6000;
  const geometry = useMemo(() => {
    const origins = new Float32Array(count * 3);
    const directions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let index = 0; index < count; index += 1) {
      const vertical = randomValue(index + 1) * 2 - 1;
      const angle = randomValue(index + count + 1) * Math.PI * 2;
      const horizontal = Math.sqrt(1 - vertical * vertical);
      directions[index * 3] = horizontal * Math.cos(angle);
      directions[index * 3 + 1] = vertical;
      directions[index * 3 + 2] = horizontal * Math.sin(angle);
      speeds[index] = 0.7 + randomValue(index + count * 2 + 1) * 2.4;
      sizes[index] = 1.2 + randomValue(index + count * 3 + 1) * 2.8;
      seeds[index] = randomValue(index + count * 4 + 1);
    }

    const bufferGeometry = new THREE.BufferGeometry();
    bufferGeometry.setAttribute('position', new THREE.BufferAttribute(origins, 3));
    bufferGeometry.setAttribute('aDirection', new THREE.BufferAttribute(directions, 3));
    bufferGeometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    bufferGeometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    bufferGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    return bufferGeometry;
  }, [count]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uBurst: { value: 0 },
    uCooling: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: pixelRatio },
  }), [pixelRatio]);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }), [uniforms]);

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uBurst.value = introMotion.burst;
    uniforms.uCooling.value = introMotion.cooling;
    uniforms.uOpacity.value = introMotion.particleOpacity;
  });

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export function IntroParticles() {
  return (
    <Canvas
      className="intro-particle-canvas"
      camera={{ position: [0, 0, 14], fov: 55 }}
      dpr={[1, 1.2]}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
      onCreated={({ gl }) => gl.setClearColor('#000000', 0)}
    >
      <ParticlePoints />
    </Canvas>
  );
}
