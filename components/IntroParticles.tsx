'use client';

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { introMotion } from '@/components/intro/introMotion';

const vertexShader = `
  uniform float uTime;
  uniform float uTension;
  uniform float uBurst;
  uniform float uSettle;
  uniform float uOpacity;
  uniform float uPixelRatio;
  attribute vec3 aDirection;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vStreak;
  varying vec2 vDirection;

  float expoOut(float value) {
    return value >= 1.0 ? 1.0 : 1.0 - exp2(-10.0 * value);
  }

  void main() {
    float burst = expoOut(clamp(uBurst, 0.0, 1.0));
    float tension = smoothstep(0.0, 1.0, uTension);
    vec3 origin = aDirection * mix(2.8 + aSeed * 13.0, 0.025, tension);
    vec3 explosion = aDirection * aSpeed * burst * 38.0;
    vec3 settled = aDirection * (20.0 + aSeed * 48.0);
    vec3 particlePosition = mix(origin, explosion, burst);
    particlePosition = mix(particlePosition, settled, smoothstep(0.0, 1.0, uSettle));
    particlePosition += aDirection * sin(uTime * 0.45 + aSeed * 18.0) * 0.012;

    float cooling = smoothstep(0.0, 1.0, uSettle);
    vec3 cyan = vec3(0.22, 0.74, 0.97);
    vec3 purple = vec3(0.49, 0.36, 1.0);
    vec3 navy = vec3(0.04, 0.07, 0.17);
    float colorPhase = clamp(uBurst * 0.52 + cooling * 0.5, 0.0, 1.0);
    if (colorPhase < 0.34) {
      vColor = mix(vec3(1.0), cyan, smoothstep(0.0, 0.34, colorPhase));
    } else if (colorPhase < 0.68) {
      vColor = mix(cyan, purple, smoothstep(0.34, 0.68, colorPhase));
    } else {
      vColor = mix(purple, navy, smoothstep(0.68, 1.0, colorPhase));
    }

    vec4 viewPosition = modelViewMatrix * vec4(particlePosition, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    float radiusFade = 1.0 - smoothstep(34.0, 72.0, length(particlePosition));
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(-viewPosition.z, 0.1)) * (1.0 - cooling * 0.7) * (0.7 + radiusFade * 0.55), 1.0, 12.0);
    vec4 projectedDirection = projectionMatrix * modelViewMatrix * vec4(aDirection, 0.0);
    vDirection = normalize(projectedDirection.xy + vec2(0.0001));
    vStreak = smoothstep(0.04, 0.85, uBurst) * (0.4 + aSpeed * 0.17);
    vAlpha = uOpacity * (1.0 - cooling * 0.34) * (1.0 - smoothstep(60.0, 78.0, length(particlePosition)) * 0.55);
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vStreak;
  varying vec2 vDirection;

  void main() {
    vec2 point = gl_PointCoord - vec2(0.5);
    float along = dot(point, vDirection);
    float across = dot(point, vec2(-vDirection.y, vDirection.x));
    float streak = length(vec2(along / (0.19 + vStreak * 0.55), across / 0.22));
    float softEdge = 1.0 - smoothstep(0.18, 0.5, streak);
    gl_FragColor = vec4(vColor, softEdge * vAlpha);
  }
`;

const nebulaVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const nebulaFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    vec2 centered = (vUv - 0.5) * vec2(1.0, 1.5);
    float distanceFromCenter = length(centered);
    float clouds = 0.72 + 0.18 * sin(vUv.x * 17.0 + uSeed) * cos(vUv.y * 12.0 - uSeed * 0.7);
    float haze = pow(max(0.0, 1.0 - smoothstep(0.05, 0.72, distanceFromCenter)), 2.0) * clouds;
    gl_FragColor = vec4(uColor, haze * uOpacity);
  }
`;

function randomValue(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function NebulaSprite({
  position,
  scale,
  color,
  seed,
}: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  seed: number;
}) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 0 },
      uSeed: { value: seed },
    },
    vertexShader: nebulaVertexShader,
    fragmentShader: nebulaFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }), [color, seed]);

  useFrame(() => {
    material.uniforms.uOpacity.value = introMotion.nebulaOpacity;
  });

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh position={position} scale={scale} material={material} renderOrder={-1}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

export function IntroParticles() {
  const width = useThree((state) => state.size.width);
  const pixelRatio = useThree((state) => state.gl.getPixelRatio());
  const count = width < 700 ? 3000 : 8000;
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
    uTension: { value: 0 },
    uBurst: { value: 0 },
    uSettle: { value: 0 },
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
    toneMapped: false,
  }), [uniforms]);

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uTension.value = introMotion.tension;
    uniforms.uBurst.value = introMotion.burst;
    uniforms.uSettle.value = introMotion.settle;
    uniforms.uOpacity.value = introMotion.particleOpacity;
  });

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  return (
    <group>
      <NebulaSprite position={[-4.5, 1.6, -18]} scale={[17, 9, 1]} color="#7c3aed" seed={1.4} />
      <NebulaSprite position={[4.4, -1.2, -21]} scale={[15, 8, 1]} color="#0891b2" seed={3.8} />
      <NebulaSprite position={[0.1, 3.8, -25]} scale={[20, 10, 1]} color="#6d28d9" seed={5.2} />
      <points geometry={geometry} material={material} frustumCulled={false} renderOrder={1} />
    </group>
  );
}
