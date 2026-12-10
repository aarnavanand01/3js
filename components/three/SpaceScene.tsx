'use client';

import { Component, Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Stars, useAnimations, useGLTF } from '@react-three/drei';
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing';
import { MathUtils, type Group, type InstancedMesh, type Mesh, type PerspectiveCamera } from 'three';
import * as THREE from 'three';
import type { BloomEffect, ChromaticAberrationEffect } from 'postprocessing';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { introMotion } from '@/components/intro/introMotion';
import { IntroParticles } from '@/components/IntroParticles';
import {
  chapterScrollState,
  chapterToTimelineProgress,
  chapters,
  getChapterScrollSnapshot,
  subscribeToChapterScroll,
} from '@/lib/chapters';

gsap.registerPlugin(ScrollTrigger);

const power3InOut = gsap.parseEase('power3.inOut');
const heroChapterIndex = chapters.findIndex(({ id }) => id === 'hero');
if (heroChapterIndex < 0) throw new Error('The hero chapter is missing from the chapter registry.');

const CAMERA_STOPS = [
  { position: new THREE.Vector3(0, 0, 10), target: new THREE.Vector3(0, 0, 0) },
  { position: new THREE.Vector3(-0.35, -1.45, 11.2), target: new THREE.Vector3(0, -1.45, 0) },
  { position: new THREE.Vector3(-0.9, -2.9, 10.7), target: new THREE.Vector3(0, -2.9, 0) },
  { position: new THREE.Vector3(0.7, -4.35, 10.2), target: new THREE.Vector3(0, -4.35, 0) },
  { position: new THREE.Vector3(-0.65, -5.8, 10.8), target: new THREE.Vector3(0, -5.8, 0) },
  { position: new THREE.Vector3(0, -7.35, 8.8), target: new THREE.Vector3(0, -7.35, 0) },
];

function useSceneProgress() {
  const progress = useRef(0);
  const heroEndProgress = useRef(chapterToTimelineProgress(heroChapterIndex, 1));

  useEffect(() => {
    const masterTimeline = gsap.timeline({ paused: true });
    masterTimeline.to(progress, { current: 1, duration: 1, ease: 'none' });

    let progressTween: gsap.core.Tween | null = null;
    const syncProgress = () => {
      const { chapterIndex, chapterProgress } = getChapterScrollSnapshot();
      progressTween?.kill();
      progressTween = gsap.to(masterTimeline, {
        progress: chapterToTimelineProgress(chapterIndex, chapterProgress),
        duration: 0.6,
        ease: 'power3.out',
        overwrite: true,
      });
    };
    const unsubscribe = subscribeToChapterScroll(syncProgress);
    syncProgress();

    return () => {
      unsubscribe();
      progressTween?.kill();
      masterTimeline.kill();
    };
  }, []);

  return { progress, heroEndProgress };
}

function CameraPath({
  progress,
  heroEndProgress,
  reducedMotion,
}: {
  progress: MutableRefObject<number>;
  heroEndProgress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const { size } = useThree();
  const isMobile = size.width < 700;
  const cameraPosition = useMemo(() => new THREE.Vector3(), []);
  const cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const lookAtTarget = useMemo(() => new THREE.Vector3(), []);
  const orbitCenter = useMemo(() => new THREE.Vector3(), []);
  const orbitOffset = useMemo(() => new THREE.Vector3(), []);
  const orbitPosition = useMemo(() => new THREE.Vector3(), []);
  const orbitTarget = useMemo(() => new THREE.Vector3(), []);
  const orbitStartOffset = useMemo(() => new THREE.Vector3(), []);
  const orbitOffsetCaptured = useRef(false);
  const skillsCameraOffset = useRef(0);
  const contactCameraApproach = useRef(0);
  const moonPosition = useMemo(
    () => new THREE.Vector3(isMobile ? 1.7 : 4.2, -2.35, -3.4),
    [isMobile],
  );
  const contactCameraPosition = useMemo(
    () => new THREE.Vector3(isMobile ? 0.3 : 0.8, -7, 6.6),
    [isMobile],
  );
  const contactCameraTarget = useMemo(
    () => new THREE.Vector3(isMobile ? 1.1 : 2.8, -6.8, -1),
    [isMobile],
  );

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;

    const scaled = progress.current * (CAMERA_STOPS.length - 1);
    const index = Math.min(Math.floor(scaled), CAMERA_STOPS.length - 2);
    const rawProgress = scaled - index;
    const easedProgress = rawProgress * rawProgress * (3 - 2 * rawProgress);
    cameraPosition.lerpVectors(CAMERA_STOPS[index].position, CAMERA_STOPS[index + 1].position, easedProgress);
    cameraTarget.lerpVectors(CAMERA_STOPS[index].target, CAMERA_STOPS[index + 1].target, easedProgress);

    const heroTransition = MathUtils.clamp(progress.current / heroEndProgress.current, 0, 1);
    const pullback = Math.min(power3InOut(heroTransition * 2), power3InOut((1 - heroTransition) * 2));
    cameraPosition.z += pullback * 2.2;
    const skillsProgress = chapterScrollState.skills.active && !reducedMotion
      ? MathUtils.clamp((chapterScrollState.skills.progress - 0.66) / 0.34, 0, 1) * 0.9
      : 0;
    skillsCameraOffset.current = MathUtils.damp(skillsCameraOffset.current, skillsProgress, 1.8, delta);
    cameraPosition.z -= skillsCameraOffset.current;
    cameraPosition.z -= introMotion.cameraPush * 6.8;

    if (chapterScrollState.about.active) {
      const aboutProgress = MathUtils.clamp(chapterScrollState.about.progress, 0, 1);
      if (!orbitOffsetCaptured.current) {
        orbitStartOffset.copy(cameraPosition).sub(moonPosition);
        orbitOffsetCaptured.current = true;
      }
      const orbitProgress = power3InOut(aboutProgress);
      const orbitAngle = orbitProgress * (isMobile ? Math.PI / 3 : (Math.PI * 2) / 3);
      const cosine = Math.cos(orbitAngle);
      const sine = Math.sin(orbitAngle);
      orbitOffset.set(
        orbitStartOffset.x * cosine + orbitStartOffset.z * sine,
        orbitStartOffset.y,
        -orbitStartOffset.x * sine + orbitStartOffset.z * cosine,
      );
      orbitCenter.copy(moonPosition);
      orbitPosition.copy(orbitCenter).add(orbitOffset);
      const orbitStrength = 1 - power3InOut(MathUtils.clamp((aboutProgress - 0.9) / 0.1, 0, 1));
      cameraPosition.lerp(orbitPosition, orbitStrength);
      orbitTarget.copy(cameraTarget).lerp(orbitCenter, orbitProgress);
      cameraTarget.lerp(orbitTarget, orbitStrength);
    } else {
      orbitOffsetCaptured.current = false;
    }

    const contactProgress = power3InOut(MathUtils.clamp(chapterScrollState.contact.progress, 0, 1));
    contactCameraApproach.current = MathUtils.damp(contactCameraApproach.current, contactProgress, 2.4, delta);
    if (contactCameraApproach.current > 0) {
      cameraPosition.lerp(contactCameraPosition, contactCameraApproach.current);
      cameraTarget.lerp(contactCameraTarget, contactCameraApproach.current);
    }

    const damping = 1 - Math.exp(-delta * 3.2);
    camera.position.lerp(cameraPosition, damping);
    lookAtTarget.lerp(cameraTarget, damping);
    const shake = introMotion.cameraShake;
    camera.position.x += Math.sin(clock.elapsedTime * 77) * shake * 0.065;
    camera.position.y += Math.cos(clock.elapsedTime * 61) * shake * 0.065;
    camera.lookAt(lookAtTarget);
  });

  return null;
}

const CONSTELLATION_POSITIONS: [number, number, number][] = [
  [-1.95, 1.3, 0.25],
  [-0.3, 2.4, 0.1],
  [1.35, 1.5, 0.35],
];

function ConstellationStar({
  index,
  visibility,
  pulse,
}: {
  index: number;
  visibility: Float32Array;
  pulse: Float32Array;
}) {
  const root = useRef<Group>(null);
  const core = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const visible = visibility[index];
    const flare = pulse[index];
    root.current?.scale.setScalar(0.18 + visible * 0.82 + flare * 0.45);
    if (core.current) core.current.opacity = visible;
    if (glow.current) glow.current.opacity = visible * 0.24 + flare * 0.45;
  });

  return (
    <group ref={root} position={CONSTELLATION_POSITIONS[index]}>
      <mesh>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshBasicMaterial ref={core} color="#ffffff" transparent opacity={0} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.17, 12, 12]} />
        <meshBasicMaterial
          ref={glow}
          color="#7c5cff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function AboutConstellation({
  isMobile,
  reducedMotion,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
}) {
  const visibility = useMemo(() => new Float32Array(CONSTELLATION_POSITIONS.length), []);
  const pulse = useMemo(() => new Float32Array(CONSTELLATION_POSITIONS.length), []);
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      CONSTELLATION_POSITIONS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    );
    const material = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    return new THREE.Line(geometry, material);
  }, []);

  useEffect(() => () => {
    line.geometry.dispose();
    line.material.dispose();
  }, [line]);

  useFrame(() => {
    const aboutProgress = MathUtils.clamp(chapterScrollState.about.progress, 0, 1);
    const inAbout = chapterScrollState.about.active;
    const skillsProgress = MathUtils.clamp(chapterScrollState.skills.progress, 0, 1);
    const inSkills = chapterScrollState.skills.active;
    const skillsVisibility = inSkills
      ? 1 - power3InOut(MathUtils.clamp(skillsProgress / 0.33, 0, 1))
      : 0;

    for (let index = 0; index < visibility.length; index += 1) {
      const beatProgress = aboutProgress * visibility.length - index;
      const aboutVisibility = inAbout
        ? power3InOut(MathUtils.clamp(beatProgress / 0.22, 0, 1))
        : 0;
      visibility[index] = Math.max(aboutVisibility, skillsVisibility);
      pulse[index] = !reducedMotion && inAbout && beatProgress >= 0
        ? 1 - power3InOut(MathUtils.clamp(beatProgress / 0.46, 0, 1))
        : 0;
    }
    line.material.opacity = Math.min(visibility[0], visibility[1], visibility[2]) * 0.7;
  });

  return (
    <group position={[isMobile ? 1.7 : 4.2, -2.35, -3.4]}>
      <primitive object={line} />
      {CONSTELLATION_POSITIONS.map((_, index) => (
        <ConstellationStar
          key={index}
          index={index}
          visibility={visibility}
          pulse={pulse}
        />
      ))}
    </group>
  );
}

const SKILL_DUST_CENTERS: [number, number, number][] = [
  [-2.2, 1.15, 0],
  [2.05, 1.35, -0.2],
  [2.25, -1.15, 0.15],
  [-2.05, -1.3, -0.15],
];
const SKILL_DUST_COLORS = ['#67e8f9', '#a78bfa', '#38bdf8', '#c4b5fd'];

function SkillsGalaxyDust({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<Group>(null);
  const mesh = useRef<InstancedMesh>(null);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const { size } = useThree();
  const count = size.width < 700 ? 88 : 176;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const dust = useMemo(() => Array.from({ length: count }, (_, index) => {
    const arm = index % SKILL_DUST_CENTERS.length;
    const armIndex = Math.floor(index / SKILL_DUST_CENTERS.length);
    const armCount = Math.ceil(count / SKILL_DUST_CENTERS.length);
    const progress = armIndex / armCount;
    const radius = 0.12 + Math.sqrt(progress) * 0.88;
    const angle = progress * Math.PI * 4 + arm * (Math.PI / 2);
    const center = SKILL_DUST_CENTERS[arm];
    return {
      position: [
        center[0] + Math.cos(angle) * radius,
        center[1] + Math.sin(angle) * radius * 0.6,
        center[2] - ((index * 29) % 100) / 100 * 1.2,
      ] as [number, number, number],
      scale: 0.14 + ((index * 17) % 10) / 10 * 0.44,
      color: SKILL_DUST_COLORS[arm],
    };
  }), [count]);

  useEffect(() => {
    if (!mesh.current) return;
    dust.forEach(({ position, scale, color }, index) => {
      dummy.position.set(...position);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
      mesh.current?.setColorAt(index, tint.set(color));
    });
    mesh.current.count = dust.length;
    mesh.current.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [dust, dummy, tint]);

  useFrame((_, delta) => {
    if (!root.current || !mesh.current || !material.current) return;
    const active = chapterScrollState.skills.active;
    root.current.visible = active;
    if (!active) return;

    const progress = MathUtils.clamp(chapterScrollState.skills.progress, 0, 1);
    if (!reducedMotion) {
      root.current.rotation.z += delta * 0.012;
      root.current.rotation.y += delta * 0.005;
    }
    material.current.opacity = reducedMotion ? 0.14 : 0.055 + MathUtils.clamp(progress / 0.33, 0, 1) * 0.09;
  });

  return (
    <group ref={root} position={[0, -3.15, -3.8]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.08, 5, 4]} />
        <meshBasicMaterial
          ref={material}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}

function createDetailMaps(colorMap: THREE.DataTexture) {
  const { data, width, height } = colorMap.image as {
    data: Uint8Array;
    width: number;
    height: number;
  };
  const bumpPixels = new Uint8Array(width * height * 4);
  const normalPixels = new Uint8Array(width * height * 4);
  const roughnessPixels = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const left = (y * width + (x + width - 1) % width) * 4;
      const right = (y * width + (x + 1) % width) * 4;
      const above = (Math.max(0, y - 1) * width + x) * 4;
      const below = (Math.min(height - 1, y + 1) * width + x) * 4;
      const dx = (data[right] - data[left]) / 255;
      const dy = (data[below] - data[above]) / 255;
      const normalLength = Math.hypot(dx * 2.2, dy * 2.2, 1);
      const heightValue = (data[offset] + data[offset + 1] + data[offset + 2]) / 3;
      bumpPixels[offset] = heightValue;
      bumpPixels[offset + 1] = heightValue;
      bumpPixels[offset + 2] = heightValue;
      bumpPixels[offset + 3] = 255;
      normalPixels[offset] = ((-dx * 2.2) / normalLength * 0.5 + 0.5) * 255;
      normalPixels[offset + 1] = ((-dy * 2.2) / normalLength * 0.5 + 0.5) * 255;
      normalPixels[offset + 2] = (1 / normalLength * 0.5 + 0.5) * 255;
      normalPixels[offset + 3] = 255;
      const roughness = Math.min(250, Math.max(150, 216 + (data[offset] - 128) * 0.22));
      roughnessPixels[offset] = roughness;
      roughnessPixels[offset + 1] = roughness;
      roughnessPixels[offset + 2] = roughness;
      roughnessPixels[offset + 3] = 255;
    }
  }

  const bump = new THREE.DataTexture(bumpPixels, width, height, THREE.RGBAFormat);
  const normal = new THREE.DataTexture(normalPixels, width, height, THREE.RGBAFormat);
  const roughness = new THREE.DataTexture(roughnessPixels, width, height, THREE.RGBAFormat);
  bump.needsUpdate = true;
  normal.needsUpdate = true;
  roughness.needsUpdate = true;
  return { bump, normal, roughness };
}

const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDirection = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const atmosphereFragmentShader = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  void main() {
    float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDirection)), 0.0), 2.6);
    gl_FragColor = vec4(uColor, rim * uOpacity);
  }
`;

function Moon({ reducedMotion }: { reducedMotion: boolean }) {
  const moon = useRef<Group>(null);
  const { size } = useThree();
  const isMobile = size.width < 700;
  const [lunarColor, lunarHeight] = useLoader(THREE.TextureLoader, [
    '/textures/lroc_color_2k.webp',
    '/textures/ldem_3_8bit.webp',
  ]);
  useEffect(() => {
    lunarColor.colorSpace = THREE.SRGBColorSpace;
    lunarColor.anisotropy = 8;
    lunarHeight.colorSpace = THREE.NoColorSpace;
    lunarHeight.anisotropy = 8;
  }, [lunarColor, lunarHeight]);
  const maps = useMemo(() => {
    const width = isMobile ? 256 : 512;
    const height = width / 2;
    const pixels = new Uint8Array(width * height * 4);
    const random = (seed: number) => {
      const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return value - Math.floor(value);
    };
    const craters = Array.from({ length: 42 }, (_, index) => ({
      u: random(index + 1),
      v: 0.08 + random(index + 61) * 0.84,
      radius: 0.006 + random(index + 121) * 0.019,
    }));
    const maria = Array.from({ length: 5 }, (_, index) => ({
      u: random(index + 221),
      v: 0.2 + random(index + 241) * 0.6,
      radius: 0.09 + random(index + 261) * 0.08,
    }));

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const u = x / width;
        const v = y / height;
        let shade =
          135 +
          Math.sin(x * 0.035 + y * 0.021) * 5 +
          Math.sin(x * 0.11 - y * 0.074) * 2.5 +
          Math.sin(x * 0.47 + y * 0.39) * 1.2;

        for (const crater of craters) {
          const dx = Math.min(Math.abs(u - crater.u), 1 - Math.abs(u - crater.u)) * Math.cos((v - 0.5) * Math.PI);
          const distance = Math.hypot(dx, v - crater.v) / crater.radius;
          if (distance < 0.68) shade -= 24 * (1 - distance / 0.68);
          else if (distance < 1.08) shade += 12 * (1 - Math.abs(distance - 0.88) / 0.2);
        }

        for (const region of maria) {
          const dx = Math.min(Math.abs(u - region.u), 1 - Math.abs(u - region.u)) * Math.cos((v - 0.5) * Math.PI);
          const distance = Math.hypot(dx, v - region.v) / region.radius;
          if (distance < 1) shade -= 12 * (1 - distance * distance);
        }

        const value = Math.max(70, Math.min(185, Math.round(shade)));
        const offset = (y * width + x) * 4;
        pixels[offset] = value;
        pixels[offset + 1] = value;
        pixels[offset + 2] = value + 5;
        pixels[offset + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return { color: texture, ...createDetailMaps(texture) };
  }, [isMobile]);

  useFrame((_, delta) => {
    if (moon.current && !reducedMotion) moon.current.rotation.y += delta * 0.035;
  });

  useEffect(() => () => {
    maps.color.dispose();
    maps.bump.dispose();
    maps.normal.dispose();
    maps.roughness.dispose();
  }, [maps]);

  return (
    <group position={[size.width < 700 ? 1.7 : 4.2, -2.35, -3.4]}>
      <group ref={moon}>
        <mesh>
          <sphereGeometry args={[1.42, 64, 48]} />
          <meshStandardMaterial
            map={lunarColor}
            normalMap={maps.normal}
            bumpMap={lunarHeight}
            bumpScale={0.06}
            roughnessMap={maps.roughness}
            color="#d5d4dc"
            roughness={0.96}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2.2, 0.2, 0]}>
          <torusGeometry args={[1.9, 0.008, 4, 96]} />
          <meshBasicMaterial color="#7c5cff" transparent opacity={0.28} />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.46, 48, 36]} />
          <shaderMaterial
            vertexShader={atmosphereVertexShader}
            fragmentShader={atmosphereFragmentShader}
            uniforms={{ uColor: { value: new THREE.Color('#a5a2ff') }, uOpacity: { value: 0.48 } }}
            transparent
            depthWrite={false}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}

function ProceduralAstronaut({
  pointer,
  progress,
  reducedMotion,
}: {
  pointer: MutableRefObject<THREE.Vector2>;
  progress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const root = useRef<Group>(null);
  const visor = useRef<Mesh>(null);
  const isMobile = useThree((state) => state.size.width < 700);

  useFrame((state) => {
    if (!root.current || reducedMotion) return;
    root.current.position.set(
      (state.size.width < 700 ? 1.2 : 2.8) + pointer.current.x * 0.08,
      -0.55 - progress.current * 7.5 + Math.sin(state.clock.elapsedTime * 0.55) * 0.12,
      0,
    );
    root.current.rotation.y = MathUtils.lerp(root.current.rotation.y, pointer.current.x * 0.16 + progress.current * 0.8, 0.025);
    root.current.rotation.x = MathUtils.lerp(root.current.rotation.x, pointer.current.y * 0.1, 0.025);
  });

  return (
    <group ref={root} position={[isMobile ? 1.2 : 2.8, 0.2, 0]}>
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.42, 14, 12]} />
        <meshStandardMaterial color="#dce8f4" roughness={0.44} />
      </mesh>
      <mesh position={[0, 0.62, 0.32]} scale={[0.3, 0.23, 0.12]} ref={visor}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshPhysicalMaterial color="#192b4a" metalness={0.8} roughness={0.2} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <capsuleGeometry args={[0.3, 0.72, 4, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.1, -0.34]}>
        <boxGeometry args={[0.35, 0.46, 0.2]} />
        <meshStandardMaterial color="#7c5cff" roughness={0.55} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.38, -0.08, 0]}>
          <mesh rotation={[0, 0, side * -0.18]}>
            <capsuleGeometry args={[0.1, 0.5, 3, 6]} />
            <meshStandardMaterial color="#dce8f4" roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.61, 0]}>
            <capsuleGeometry args={[0.12, 0.42, 3, 6]} />
            <meshStandardMaterial color="#cad4e1" roughness={0.6} />
          </mesh>
        </group>
      ))}
      <pointLight color="#38bdf8" intensity={2} distance={3} position={[0.8, 0.6, 1]} />
    </group>
  );
}

function Astronaut({
  pointer,
  progress,
  heroEndProgress,
  reducedMotion,
}: {
  pointer: MutableRefObject<THREE.Vector2>;
  progress: MutableRefObject<number>;
  heroEndProgress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const root = useRef<Group>(null);
  const astronautBody = useRef<Group>(null);
  const orientation = useRef(new THREE.Vector2());
  const hasOrientation = useRef(false);
  const wavePlayed = useRef(false);
  const gltf = useGLTF('/models/astronaut-quaternius.glb', '/draco/');
  const { actions } = useAnimations(gltf.animations, astronautBody);
  const isMobile = useThree((state) => state.size.width < 700);

  useEffect(() => {
    if (!isMobile || reducedMotion) return;
    const onDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      orientation.current.set(
        MathUtils.clamp(event.gamma / 45, -1, 1),
        MathUtils.clamp(event.beta / 45, -1, 1),
      );
      hasOrientation.current = true;
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);
    return () => window.removeEventListener('deviceorientation', onDeviceOrientation);
  }, [isMobile, reducedMotion]);

  useFrame((state) => {
    if (!root.current || reducedMotion) return;
    const heroTransition = MathUtils.clamp(progress.current / heroEndProgress.current, 0, 1);
    const contactProgress = MathUtils.clamp(chapterScrollState.contact.progress, 0, 1);
    if (chapterScrollState.contact.active && !wavePlayed.current) {
      const waveAction = actions['CharacterArmature|Wave'];
      if (waveAction) {
        waveAction.reset();
        waveAction.setLoop(THREE.LoopOnce, 1);
        waveAction.fadeIn(0.2).play();
        wavePlayed.current = true;
      }
    }
    const contactReturn = power3InOut(contactProgress);
    const rotationLimit = 12 * Math.PI / 180;
    const mobileSway = Math.sin(state.clock.elapsedTime * 0.32) * 0.035;
    const targetYaw = isMobile
      ? (hasOrientation.current ? orientation.current.x * rotationLimit : mobileSway)
      : pointer.current.x * rotationLimit;
    const targetPitch = isMobile
      ? (hasOrientation.current ? orientation.current.y * rotationLimit : Math.sin(state.clock.elapsedTime * 0.24) * 0.025)
      : -pointer.current.y * rotationLimit;

    root.current.position.set(
      (isMobile ? 1.2 : 2.8) + (isMobile ? 0 : pointer.current.x * 0.08) + heroTransition * 1.35 - contactReturn * (isMobile ? 0.35 : 0.65),
      0.2 - progress.current * 7.5 + Math.sin(state.clock.elapsedTime * 0.55) * 0.12 + heroTransition * 2.3 - contactReturn * (isMobile ? 1.2 : 1.6),
      -heroTransition * 2.2 + contactReturn * 0.6,
    );
    root.current.scale.setScalar(1 - heroTransition * 0.24);
    root.current.rotation.y = MathUtils.lerp(root.current.rotation.y, MathUtils.clamp(targetYaw, -rotationLimit, rotationLimit), 0.025);
    root.current.rotation.x = MathUtils.lerp(root.current.rotation.x, MathUtils.clamp(targetPitch, -rotationLimit, rotationLimit), 0.025);
    if (astronautBody.current) {
      astronautBody.current.rotation.y = MathUtils.lerp(
        astronautBody.current.rotation.y,
        heroTransition * 0.55,
        0.025,
      );
    }
  });

  return (
    <group ref={root} position={[isMobile ? 1.2 : 2.8, -0.55, 0]}>
      <group ref={astronautBody} position={[0, -0.93, 0]} scale={0.78}>
        <primitive object={gltf.scene} />
      </group>
      <mesh rotation={[Math.PI / 2.35, 0.18, 0]} position={[0, 0.05, -0.1]}>
        <torusGeometry args={[1.27, 0.009, 5, 96]} />
        <meshBasicMaterial color="#8c7aff" transparent opacity={0.42} />
      </mesh>
      <mesh position={[0.89, 0.55, 0.18]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color="#75d9ff" />
      </mesh>
      <pointLight color="#7c5cff" intensity={2.2} distance={5} position={[-1.2, 0.25, -1.3]} />
      <pointLight color="#38bdf8" intensity={2} distance={4.5} position={[1.1, 0.8, -1.5]} />
    </group>
  );
}

class ModelErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function StarInstancing({
  velocity,
  progress,
  heroEndProgress,
  reducedMotion,
}: {
  velocity: MutableRefObject<number>;
  progress: MutableRefObject<number>;
  heroEndProgress: MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const { size } = useThree();
  const count = size.width < 700 ? 360 : 900;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const positions = useMemo(
    () =>
      Array.from({ length: 900 }, (_, index) => ({
        x: Math.sin(index * 127.1) * 18,
        y: Math.cos(index * 311.7) * 12,
        z: -4 - ((index * 47) % 48),
        scale: 0.012 + ((index * 13) % 6) * 0.004,
      })),
    [],
  );

  useEffect(() => {
    if (!mesh.current) return;
    positions.slice(0, count).forEach(({ x, y, z, scale }, index) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.count = count;
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [count, dummy, positions]);

  useFrame(() => {
    if (!mesh.current) return;
    const heroTransition = MathUtils.clamp(progress.current / heroEndProgress.current, 0, 1);
    const warp = reducedMotion ? 0 : Math.min(power3InOut(heroTransition * 2), power3InOut((1 - heroTransition) * 2));
    const contactExpansion = reducedMotion
      ? 0
      : power3InOut(MathUtils.clamp(chapterScrollState.contact.progress, 0, 1)) * 0.12;
    mesh.current.scale.x = 1 + contactExpansion;
    mesh.current.scale.y = 1 + contactExpansion;
    mesh.current.scale.z = 1 + velocity.current * 2.4 + warp * 2.5;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 900]}>
      <sphereGeometry args={[1, 4, 4]} />
      <meshBasicMaterial color="#d9e7ff" />
    </instancedMesh>
  );
}

function Planet({
  position,
  color,
  size,
  textureUrl,
  normalUrl,
  roughnessUrl,
  ring = false,
  clouds = false,
  reducedMotion,
}: {
  position: [number, number, number];
  color: string;
  size: number;
  textureUrl: string;
  normalUrl?: string;
  roughnessUrl?: string;
  ring?: boolean;
  clouds?: boolean;
  reducedMotion: boolean;
}) {
  const planet = useRef<Mesh>(null);
  const cloudLayer = useRef<Mesh>(null);
  const isMobile = useThree((state) => state.size.width < 700);
  const colorTexture = useLoader(THREE.TextureLoader, textureUrl);
  useEffect(() => {
    colorTexture.colorSpace = THREE.SRGBColorSpace;
    colorTexture.anisotropy = 8;
  }, [colorTexture]);
  const maps = useMemo(() => {
    const width = isMobile ? 256 : 512;
    const height = width / 2;
    const pixels = new Uint8Array(width * height * 4);
    const base = new THREE.Color(color).convertLinearToSRGB();

    for (let y = 0; y < height; y += 1) {
      const latitude = y / height;
      const bands = Math.sin(latitude * Math.PI * 24 + Math.sin(latitude * 31) * 1.8);

      for (let x = 0; x < width; x += 1) {
        const longitude = x / width;
        const variation =
          0.82 +
          bands * 0.1 +
          Math.sin(longitude * 51 + latitude * 24) * 0.045 +
          Math.sin(longitude * 117 - latitude * 79) * 0.025 +
          Math.sin(longitude * 263 + latitude * 191) * 0.012;
        const offset = (y * width + x) * 4;
        pixels[offset] = Math.max(0, Math.min(255, base.r * variation * 255));
        pixels[offset + 1] = Math.max(0, Math.min(255, base.g * variation * 255));
        pixels[offset + 2] = Math.max(0, Math.min(255, base.b * variation * 255));
        pixels[offset + 3] = 255;
      }
    }

    const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return { color: texture, ...createDetailMaps(texture) };
  }, [color, isMobile]);
  useFrame((_, delta) => {
    if (planet.current && !reducedMotion) planet.current.rotation.y += delta * 0.025;
    if (cloudLayer.current && !reducedMotion) cloudLayer.current.rotation.y += delta * 0.033;
  });

  useEffect(() => () => {
    maps.color.dispose();
    maps.bump.dispose();
    maps.normal.dispose();
    maps.roughness.dispose();
  }, [maps]);

  return (
    <group position={position}>
      <mesh ref={planet}>
        <sphereGeometry args={[size, 40, 28]} />
        {normalUrl && roughnessUrl ? (
          <LoadedPlanetMaterial
            colorTexture={colorTexture}
            bumpTexture={maps.bump}
            normalUrl={normalUrl}
            roughnessUrl={roughnessUrl}
          />
        ) : (
          <meshStandardMaterial
            map={colorTexture}
            normalMap={maps.normal}
            bumpMap={maps.bump}
            bumpScale={0.025}
            roughnessMap={maps.roughness}
            roughness={0.78}
            metalness={0.04}
          />
        )}
      </mesh>
      {clouds && (
        <mesh ref={cloudLayer} scale={1.012} rotation={[0.02, 0.06, 0]}>
          <CloudLayer size={size} />
        </mesh>
      )}
      <mesh scale={1.055}>
        <sphereGeometry args={[size, 40, 28]} />
        <shaderMaterial
          vertexShader={atmosphereVertexShader}
          fragmentShader={atmosphereFragmentShader}
          uniforms={{ uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0.62 } }}
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {ring && (
        <PlanetRing size={size} />
      )}
    </group>
  );
}

function LoadedPlanetMaterial({
  colorTexture,
  bumpTexture,
  normalUrl,
  roughnessUrl,
}: {
  colorTexture: THREE.Texture;
  bumpTexture: THREE.Texture;
  normalUrl: string;
  roughnessUrl: string;
}) {
  const [normalTexture, roughnessTexture] = useLoader(THREE.TextureLoader, [normalUrl, roughnessUrl]);
  useEffect(() => {
    normalTexture.colorSpace = THREE.NoColorSpace;
    roughnessTexture.colorSpace = THREE.NoColorSpace;
    normalTexture.anisotropy = 8;
    roughnessTexture.anisotropy = 8;
  }, [normalTexture, roughnessTexture]);

  return (
    <meshStandardMaterial
      map={colorTexture}
      normalMap={normalTexture}
      bumpMap={bumpTexture}
      bumpScale={0.015}
      roughnessMap={roughnessTexture}
      roughness={0.76}
      metalness={0.035}
    />
  );
}

function CloudLayer({ size }: { size: number }) {
  const texture = useLoader(THREE.TextureLoader, '/textures/2k_earth_clouds.webp');
  useEffect(() => {
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 8;
  }, [texture]);

  return (
    <>
      <sphereGeometry args={[size, 40, 28]} />
      <meshBasicMaterial color="#f0f4ff" alphaMap={texture} transparent opacity={0.36} depthWrite={false} />
    </>
  );
}

function PlanetRing({ size }: { size: number }) {
  const texture = useLoader(THREE.TextureLoader, '/textures/2k_saturn_ring_alpha.png');
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
  }, [texture]);

  return (
    <mesh rotation={[-Math.PI / 2.35, 0.3, 0]}>
      <ringGeometry args={[size * 1.3, size * 2.1, 96]} />
      <meshBasicMaterial
        map={texture}
        color="#c5eaff"
        transparent
        opacity={0.7}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function Scene({ reducedMotion }: { reducedMotion: boolean }) {
  const { progress, heroEndProgress } = useSceneProgress();
  const [loadedAssets, setLoadedAssets] = useState({
    hero: false,
    about: false,
    skills: false,
    projects: false,
    experience: false,
  });
  const [introParticlesEnabled, setIntroParticlesEnabled] = useState(false);
  const pointer = useRef(new THREE.Vector2());
  const scrollVelocity = useRef(0);
  const targetVelocity = useRef(0);
  const aberration = useRef<ChromaticAberrationEffect>(null);
  const bloom = useRef<BloomEffect>(null);
  const aberrationOffset = useMemo(() => new THREE.Vector2(), []);
  const { size } = useThree();
  const isMobile = size.width < 700;

  useEffect(() => {
    const startIntro = () => setIntroParticlesEnabled(introMotion.active);
    const finishIntro = () => setIntroParticlesEnabled(false);
    window.addEventListener('aarnav-intro-start', startIntro);
    window.addEventListener('aarnav-intro-end', finishIntro);
    startIntro();
    return () => {
      window.removeEventListener('aarnav-intro-start', startIntro);
      window.removeEventListener('aarnav-intro-end', finishIntro);
    };
  }, []);

  useEffect(() => {
    const chapterAssets = [
      ['home', 'hero'],
      ['about', 'about'],
      ['skills', 'skills'],
      ['projects', 'projects'],
      ['experience', 'experience'],
    ] as const;
    const triggers: ScrollTrigger[] = [];

    chapterAssets.forEach(([sectionId, asset]) => {
      const section = document.getElementById(sectionId);
      if (!section) return;

      const loadAsset = () => {
        setLoadedAssets((current) => current[asset] ? current : { ...current, [asset]: true });
      };
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      if (sectionTop <= window.scrollY + window.innerHeight) {
        loadAsset();
        return;
      }

      triggers.push(ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        once: true,
        onEnter: loadAsset,
      }));
    });

    return () => triggers.forEach((trigger) => trigger.kill());
  }, []);

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    let previousY = window.scrollY;
    let previousTime = performance.now();
    const onScroll = () => {
      const currentTime = performance.now();
      const currentY = window.scrollY;
      const elapsed = Math.max(16, currentTime - previousTime);
      targetVelocity.current = Math.min(1, Math.abs(currentY - previousY) / elapsed / 1.4);
      previousY = currentY;
      previousTime = currentTime;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useFrame((_, delta) => {
    if (reducedMotion || isMobile) {
      targetVelocity.current = 0;
      scrollVelocity.current = 0;
    } else {
      targetVelocity.current = MathUtils.damp(targetVelocity.current, 0, 2.4, delta);
      scrollVelocity.current = MathUtils.damp(scrollVelocity.current, targetVelocity.current, 6, delta);
    }

    const finalWarp = reducedMotion
      ? 0
      : power3InOut(MathUtils.clamp((chapterScrollState.contact.progress - 0.9) / 0.1, 0, 1));
    aberrationOffset.set(
      scrollVelocity.current * 0.0011 + introMotion.chromatic * 0.006 + finalWarp * 0.00055,
      -scrollVelocity.current * 0.0007 - introMotion.chromatic * 0.004 - finalWarp * 0.00035,
    );
    aberration.current?.offset.copy(aberrationOffset);
    if (bloom.current) bloom.current.intensity = 0.22 + introMotion.bloom * 2 + finalWarp * 0.08;
  });

  return (
    <>
      <CameraPath progress={progress} heroEndProgress={heroEndProgress} reducedMotion={reducedMotion} />
      <ambientLight intensity={0.34} />
      <hemisphereLight args={['#becdff', '#111126', 0.3]} />
      <directionalLight position={[5, 7, 9]} intensity={3.1} color="#e2e8ff" />
      <StarInstancing
        velocity={scrollVelocity}
        progress={progress}
        heroEndProgress={heroEndProgress}
        reducedMotion={reducedMotion}
      />
      <Stars radius={80} depth={45} count={reducedMotion || isMobile ? 250 : 700} factor={2.2} saturation={0.25} fade speed={reducedMotion ? 0 : 0.12} />
      {!reducedMotion && introParticlesEnabled && <IntroParticles />}
      <AboutConstellation isMobile={isMobile} reducedMotion={reducedMotion} />
      <SkillsGalaxyDust reducedMotion={reducedMotion} />
      <Suspense fallback={null}>
        {loadedAssets.about && <Moon reducedMotion={reducedMotion} />}
        {loadedAssets.skills && (
          <Planet position={isMobile ? [-1.4, -4.65, -4.8] : [-4.2, -4.65, -4.8]} color="#653e91" textureUrl="/textures/2k_jupiter.webp" size={0.82} reducedMotion={reducedMotion} />
        )}
        {loadedAssets.experience && (
          <Planet
            position={isMobile ? [1.5, -6.55, -5.2] : [4.5, -6.55, -5.2]}
            color="#236d8c"
            textureUrl="/textures/2k_earth_daymap.webp"
            normalUrl="/textures/earth-normal.webp"
            roughnessUrl="/textures/earth-roughness.webp"
            size={0.64}
            ring
            clouds
            reducedMotion={reducedMotion}
          />
        )}
        {loadedAssets.projects && !isMobile && (
          <Planet position={[5.6, -8.65, -22]} color="#b76b55" textureUrl="/textures/2k_jupiter.webp" size={0.48} reducedMotion={reducedMotion} />
        )}
      </Suspense>
      {loadedAssets.hero ? (
        <ModelErrorBoundary fallback={<ProceduralAstronaut pointer={pointer} progress={progress} reducedMotion={reducedMotion} />}>
          <Suspense fallback={<ProceduralAstronaut pointer={pointer} progress={progress} reducedMotion={reducedMotion} />}>
            <Astronaut pointer={pointer} progress={progress} heroEndProgress={heroEndProgress} reducedMotion={reducedMotion} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        <ProceduralAstronaut pointer={pointer} progress={progress} reducedMotion={reducedMotion} />
      )}
      {!reducedMotion && !isMobile && (
        <EffectComposer multisampling={0}>
          <ChromaticAberration ref={aberration} offset={[0, 0]} />
          <Bloom ref={bloom} luminanceThreshold={1.2} intensity={0.22} mipmapBlur />
          <Vignette eskil={false} offset={0.18} darkness={0.72} />
        </EffectComposer>
      )}
    </>
  );
}

export default function SpaceScene() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 700px)');
    const update = () => setReducedMotion(media.matches);
    const updateMobile = () => setIsMobile(mobile.matches);
    update();
    updateMobile();
    media.addEventListener('change', update);
    mobile.addEventListener('change', updateMobile);

    try {
      const canvas = document.createElement('canvas');
      setWebglAvailable(Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch {
      setWebglAvailable(false);
    }

    return () => {
      media.removeEventListener('change', update);
      mobile.removeEventListener('change', updateMobile);
    };
  }, []);

  if (!webglAvailable) return null;

  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 48 }}
      dpr={isMobile ? [1, 1.25] : [1, 1.65]}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
      fallback={<div className="space-fallback" />}
      onCreated={({ gl }) => gl.setClearColor('#0b0b1a', 0)}
    >
      <Scene reducedMotion={reducedMotion} />
    </Canvas>
  );
}
