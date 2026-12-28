import React, { useRef, useMemo, useState, useCallback, useEffect, Suspense, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, ScrollControls, Scroll, useScroll, OrbitControls, Html, PerspectiveCamera, useGLTF } from "@react-three/drei";
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing'
import * as THREE from "three";
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Header from "./Header.jsx";
import Cta from "./Cta.jsx";
import { SHOW_PODCASTS } from "../config/features";
import { CONTACT_EMAIL, GITHUB_URL, PROJECTS_URL } from "../config/links";
import { ThemeContext } from "../App.jsx";
import { FiMoon, FiSun } from "react-icons/fi";

export const enableLoader = false;

/* Disc Components */

function UniformDisc() {
  const { isDarkMode } = useContext(ThemeContext);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 8, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 5.1, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return s;
  }, []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.65, 0]}>
      <extrudeGeometry args={[shape, { depth: 0.05, bevelEnabled: false, curveSegments: 48 }]} />
      <meshStandardMaterial color={isDarkMode ? "#000000" : "#aaaaaa"} metalness={0} roughness={1} />
    </mesh>
  );
}

export function Disc() {
  return (
    <div className="w-screen h-screen">
      <Canvas camera={{ position: [0, 4, 8], fov: 50 }} dpr={[1, 1.2]}>
        <UniformDisc />
        <OrbitControls enablePan={false} />
      </Canvas>
    </div>
  );
}

/* Effects Components */

function FaceCamera({ children, lockY = true }) {
  const ref = useRef();
  const { camera } = useThree();
  useFrame(() => {
    if (!ref.current) return;
    // Align the group's forward to face the camera. If lockY, keep rotation only around Y axis.
    const worldPos = new THREE.Vector3();
    ref.current.getWorldPosition(worldPos);
    if (lockY) {
      const camPos = camera.position.clone();
      camPos.y = worldPos.y; // constrain to horizontal plane
      ref.current.lookAt(camPos);
    } else {
      ref.current.lookAt(camera.position);
    }
  });
  return <group ref={ref}>{children}</group>;
}

export function AnimatedBlock({ visible, popped = false, children }) {
  const groupRef = useRef();
  const innerRef = useRef();
  const currentScale = useRef(0);
  useFrame((state, delta) => {
    const target = visible ? (popped ? 2.05 : 1.8) : 0;
    currentScale.current = THREE.MathUtils.lerp(currentScale.current, target, 1 - Math.exp(-4 * delta));
    if (groupRef.current) {
      groupRef.current.scale.setScalar(currentScale.current);

      const worldPos = new THREE.Vector3();
      groupRef.current.getWorldPosition(worldPos);

      const targetAngle = Math.atan2(
        state.camera.position.x - worldPos.x,
        state.camera.position.z - worldPos.z
      );

      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetAngle,
        5 * delta
      );
    }
    if (innerRef.current) {
      innerRef.current.rotation.x = THREE.MathUtils.lerp(
        innerRef.current.rotation.x,
        0,
        5 * delta
      );
    }
  });
  return (
    <group ref={groupRef} scale={0}>
      <group ref={innerRef}>
        <FaceCamera lockY>{children}</FaceCamera>
      </group>
    </group>
  );
}

export function FloatingDisc({ position, color, scale = 1, isFocused, isLightOn = true, allowHoverScale = true, onClick, onHoverChange, softness = 2.0 }) {
  const meshRef = useRef(), caseMatRef = useRef();
  const { isDarkMode } = useContext(ThemeContext);

  useFrame((_, delta) => {
    const tCaseOp = isLightOn ? 0.4 : 0;
    if (caseMatRef.current) {
      caseMatRef.current.uniforms.uGlobalOpacity.value = THREE.MathUtils.lerp(caseMatRef.current.uniforms.uGlobalOpacity.value, tCaseOp, 1 - Math.exp(-4 * delta));
      caseMatRef.current.uniforms.uTime.value += delta;
    }
  });

  const discUniforms = useMemo(() => ({
    uTime: { value: 0 },
    uColorInner: { value: new THREE.Color(isDarkMode ? '#eeeeee' : '#000000') },
    uColorOuter: { value: new THREE.Color('#000000') },
    uGlobalOpacity: { value: 1.2 }
  }), []);

  useEffect(() => {
    if (!caseMatRef.current) return;
    caseMatRef.current.uniforms.uColorInner.value.set(isDarkMode ? '#eeeeee' : '#000000');
  }, [isDarkMode]);

  const dotsCount = 16;
  const dots = useMemo(() => {
    return Array.from({ length: dotsCount }).map((_, i) => {
      const angle = (i / dotsCount) * Math.PI * 2;
      return [Math.cos(angle) * 1.3, 0.21, Math.sin(angle) * 1.3];
    });
  }, []);

  return (
    <group ref={meshRef} position={position} scale={scale} onClick={(e) => { if (e.intersections.length > 0 && e.intersections[0].eventObject !== e.eventObject) return; onClick(e); }} onPointerOver={() => { if (onHoverChange) onHoverChange(true); document.body.style.cursor = "pointer"; }} onPointerOut={() => { if (onHoverChange) onHoverChange(false); document.body.style.cursor = "default"; }}>
      <pointLight color={color || (isDarkMode ? "#00D2FF" : "#9CA3AF")} distance={10} intensity={isLightOn ? 8 : 0} position={[0, 2, 0]} />

      <mesh><cylinderGeometry args={[1.45, 1.5, 0.4, 32]} /><meshStandardMaterial color={isDarkMode ? "#000000" : "#aaaaaa"} roughness={0.6} metalness={0.4} /></mesh>

      <>
        <mesh position={[0, 0.201, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.1, 1.15, 36]} />
          <meshBasicMaterial
            color={isDarkMode ? "#cfd2f7" : "#636d94"}
            opacity={0.4}
          />
        </mesh>
        <mesh position={[0, 0.201, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 0.92, 36]} />
          <meshBasicMaterial
            color={isDarkMode ? "#eeeeee" : "#000000"}
            transparent
            opacity={0.2}
          />
        </mesh>

        {dots.map((pos, i) => (
          <mesh key={i} position={pos} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 16]} />
            <meshBasicMaterial
              color={isDarkMode ? "#eeeeee" : "#98b0ff"}
              opacity={0.4}
            />
          </mesh>
        ))}

        <mesh position={[0, 4.0, 0]}>
          <cylinderGeometry args={[0.2, 1.15, 8.0, 32, 1, true]} />
          <shaderMaterial
            ref={caseMatRef}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            uniforms={discUniforms}
            vertexShader={`
              varying vec2 vUv;
              varying vec3 vNormal;
              varying vec3 vViewPosition;
              void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = -mvPosition.xyz;
                gl_Position = projectionMatrix * mvPosition;
              }
            `}
            fragmentShader={`
              precision mediump float;
              varying vec2 vUv;
              varying vec3 vNormal;
              varying vec3 vViewPosition;
              uniform float uTime;
              uniform vec3 uColorInner;
              uniform vec3 uColorOuter;
              uniform float uGlobalOpacity;
              
              void main() {
                vec3 normal = normalize(vNormal);
                vec3 viewDir = normalize(vViewPosition);
                float viewDot = abs(dot(normal, viewDir));
                float viewDist = length(vViewPosition);
                float coreGlow = pow(viewDot, 1.8); 
                float hotCore = pow(viewDot, 2.0); 
                float verticalFade = pow(1.0 - vUv.y, 3.0); 
                float bottomFade = smoothstep(0.0, 0.02, vUv.y);
                float intensity = (coreGlow * 0.1 + hotCore * 0.9) * verticalFade * bottomFade * uGlobalOpacity;
                float pulse = sin(uTime * 2.0 - vUv.y * 10.0) * 0.05 + 0.95;
                intensity *= pulse;
                vec3 finalColor = mix(uColorOuter, uColorInner, hotCore * 0.8);
                gl_FragColor = vec4(finalColor * intensity * 2.0, intensity);
              }
            `}
          />
        </mesh>
      </>
    </group>
  );
}

export function FloatingBlocks({ count = 30, showFloor = true }) {
  if (!showFloor) return null;

  const { isDarkMode } = useContext(ThemeContext);
  const meshRef = useRef();
  const scroll = useScroll();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      temp.push({
        factor: 10 + Math.random() * 40,
        speed: 0.05 + Math.random() * 0.3,
        x: (Math.random() - 0.5) * 40,
        z: (Math.random() - 0.5) * 40,
        yStart: -10 - Math.random() * 10,
        yEnd: 15 + Math.random() * 15,
        scale: Math.random() * 0.6 + 0.3,
        timeOffset: Math.random() * 100
      });
    }
    return temp;
  }, [count]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const r1 = scroll ? scroll.offset : 0;
    const time = state.clock.getElapsedTime();

    particles.forEach((p, i) => {
      const pTime = time + p.timeOffset;
      const curY = p.yStart + (p.yEnd - p.yStart) * r1 * 1.5;

      if (curY > 35 || curY < -20) {
        dummy.position.set(0, -999, 0);
      } else {
        const xOff = Math.sin(pTime * p.speed) * (p.factor * 0.05) * (1 + r1);
        const zOff = Math.cos(pTime * p.speed) * (p.factor * 0.05) * (1 + r1);
        const yOff = Math.sin(pTime * p.speed * 1.5) * (p.factor * 0.05);
        const spread = 1 + r1 * 0.5;

        dummy.position.set(p.x * spread + xOff, curY + yOff, p.z * spread + zOff);
        dummy.rotation.set(pTime * p.speed, pTime * p.speed * 0.5, pTime * p.speed * 0.2);
        dummy.scale.setScalar(p.scale);
      }
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={isDarkMode ? "#ffffff" : "#9CA3AF"} roughness={0.2} metalness={0.1} transparent opacity={1} envMapIntensity={1.5} />
    </instancedMesh>
  );
}

export function CameraAnimator({ focusedIndex, isTransitioning, cameraReturnLockRef }) {
  const { camera, scene } = useThree();
  const targetPos = useRef(new THREE.Vector3());
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const targetLookAt = useRef(new THREE.Vector3());
  const outDir = useRef(new THREE.Vector3());
  const savedPos = useRef(new THREE.Vector3(0, 0.2, 0.5));
  const savedLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const isAnimatingBack = useRef(false);
  const prevFocused = useRef(null);
  const worldTarget = useRef(new THREE.Vector3());
  const damping = 1.5;

  useFrame((_, delta) => {
    if (isTransitioning) return;
    const previousFocused = prevFocused.current;
    const targetSet = focusedIndex !== null;

    if (targetSet && previousFocused === null) {
      savedPos.current.copy(camera.position);
      savedLookAt.current.copy(currentLookAt.current);
      isAnimatingBack.current = false;
    }

    if (targetSet && previousFocused !== null && focusedIndex !== previousFocused) {
      savedPos.current.copy(camera.position);
      savedLookAt.current.copy(currentLookAt.current);
      isAnimatingBack.current = false;
    }

    if (!targetSet && previousFocused !== null) {
      isAnimatingBack.current = true;
      if (cameraReturnLockRef) cameraReturnLockRef.current = true;
    }
    prevFocused.current = focusedIndex;

    const lerpFactor = 1 - Math.exp(-damping * delta);
    if (targetSet) {
      const discObj = scene.getObjectByName(`disc-${focusedIndex}`);
      if (discObj) {
        discObj.getWorldPosition(worldTarget.current);
        outDir.current.set(worldTarget.current.x, 0, worldTarget.current.z).normalize();

        if (isNaN(outDir.current.x)) outDir.current.set(0, 0, 1);

        const hDist = 5, vDist = hDist * Math.tan(THREE.MathUtils.degToRad(25));
        targetPos.current.set(worldTarget.current.x + outDir.current.x * hDist, worldTarget.current.y + vDist, worldTarget.current.z + outDir.current.z * hDist);
        targetLookAt.current.set(worldTarget.current.x, worldTarget.current.y + 0.4, worldTarget.current.z);

        camera.position.lerp(targetPos.current, lerpFactor);
        currentLookAt.current.lerp(targetLookAt.current, lerpFactor);
        camera.lookAt(currentLookAt.current);
      }
    } else if (isAnimatingBack.current) {
      camera.position.lerp(savedPos.current, lerpFactor);
      currentLookAt.current.lerp(savedLookAt.current, lerpFactor);
      camera.lookAt(currentLookAt.current);
      if (camera.position.distanceTo(savedPos.current) < 0.05) {
        isAnimatingBack.current = false;
        if (cameraReturnLockRef) cameraReturnLockRef.current = false;
      }
    }
  });

  return null;
}

export function ParallaxRig({ children, enabled }) {
  const groupRef = useRef();
  const { pointer } = useThree();
  useFrame(() => {
    if (groupRef.current && enabled) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, 0.05);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, 0.05);
    }
  });
  return <group ref={groupRef}>{children}</group>;
}

export function FlowingGrid({ showHologram, showFloor = true }) {
  const { isDarkMode } = useContext(ThemeContext);
  const meshRef = useRef();
  const scroll = useScroll();
  const count = 16, size = 65 / count;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  const baseColor = useMemo(() => new THREE.Color(isDarkMode ? "#000000" : "#eeeeee"), [isDarkMode]);
  const accentColor = useMemo(() => new THREE.Color("#eeeeee"), []);
  const hoveredIdRef = useRef(null);
  const prevHoveredIdRef = useRef(null);
  const prevActivationRef = useRef(0);
  const prevThemeRef = useRef(isDarkMode);
  const staticPoseAppliedRef = useRef(false);
  const holoAnim = useRef(0);
  const waveTime = useRef(0);

  const gridData = useMemo(() => {
    const data = [];
    for (let x = 0; x < count; x++) {
      for (let z = 0; z < count; z++) {
        const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
        const posX = (x - count / 2) * size + size / 2;
        const posZ = (z - count / 2) * size + size / 2;
        const distFromCenter = Math.sqrt(posX * posX + posZ * posZ);
        const edgeFade = Math.max(0, 1.0 - distFromCenter / 30.0);
        data.push({ h, posX, posZ, edgeFade });
      }
    }
    return data;
  }, [count, size]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const offset = scroll ? scroll.offset : 0;
    if (offset > 0.35) {
      waveTime.current += delta;
    }
    const time = waveTime.current;

    const scrollActivation = THREE.MathUtils.smoothstep(offset, 0.15, 0.5);

    holoAnim.current = THREE.MathUtils.lerp(holoAnim.current, showHologram ? 1 : 0, 1 - Math.exp(-3 * delta));
    const activation = scrollActivation * (1 - holoAnim.current);
    const hoveredChanged = hoveredIdRef.current !== prevHoveredIdRef.current;
    const activationChanged = Math.abs(activation - prevActivationRef.current) > 0.001;
    const themeChanged = prevThemeRef.current !== isDarkMode;
    const isStatic = activation < 0.001;

    if (isStatic && staticPoseAppliedRef.current && !hoveredChanged && !themeChanged) return;

    let matrixChanged = false;
    let colorChanged = false;

    gridData.forEach((p, i) => {
      if (!isStatic || !staticPoseAppliedRef.current || activationChanged) {
        const heightAnim = Math.sin(time * (1.0 + p.h * 2.0) + p.h * 10.0) * 0.5 + 0.5;
        const blockHeight = 0.03 + (heightAnim * p.h * 20.0 * activation * p.edgeFade);
        dummy.position.set(p.posX, blockHeight / 2, p.posZ);
        dummy.scale.set(size * 0.9, blockHeight, size * 0.9);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
        matrixChanged = true;
      }

      if (hoveredChanged || !staticPoseAppliedRef.current || themeChanged) {
        if (hoveredIdRef.current === i) {
          color.lerpColors(baseColor, accentColor, 1.2);
          meshRef.current.setColorAt(i, color);
        } else {
          meshRef.current.setColorAt(i, baseColor);
        }
        colorChanged = true;
      }
    });

    if (matrixChanged) meshRef.current.instanceMatrix.needsUpdate = true;
    if (colorChanged && meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;

    prevHoveredIdRef.current = hoveredIdRef.current;
    prevActivationRef.current = activation;
    prevThemeRef.current = isDarkMode;
    staticPoseAppliedRef.current = isStatic;
  });

  if (!showFloor) return null;

  return (
    <group>
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[65, 65]} />
        <meshBasicMaterial color={isDarkMode ? "#ffffff" : "#D1D5DB"} opacity={0.15} />
      </mesh>
      <instancedMesh
        ref={meshRef}
        args={[null, null, count * count]}
        position={[0, -0.1, 0]}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (scroll && scroll.offset < 0 && hoveredIdRef.current !== e.instanceId) hoveredIdRef.current = e.instanceId;
        }}
        onPointerOut={() => { hoveredIdRef.current = null; }}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={isDarkMode ? "#000000" : "#9CA3AF"} metalness={0} roughness={1} />
      </instancedMesh>
    </group>
  );
}

const HoloCard = ({ position, rotation, title, opacity, isMain }) => {
  const { isDarkMode } = useContext(ThemeContext);
  const mainColor = isDarkMode ? "#00E5FF" : "#D1D5DB";
  const otherColor = isDarkMode ? "#0044FF" : "#9CA3AF";
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[isMain ? 4 : 3, isMain ? 6 : 4.5]} />
      <meshBasicMaterial color={isMain ? mainColor : otherColor} transparent opacity={opacity * 0.5} wireframe />
    </mesh>
  );
};


export function WormholeTransition({ active }) {
  const transitionUniforms = useMemo(() => ({
    time: { value: 0 },
    color1: { value: new THREE.Color('#000000') },
    color2: { value: new THREE.Color('#00FFFF') },
    color3: { value: new THREE.Color('#FFFFFF') }
  }), []);

  const randomRange = useCallback((min, max) => THREE.MathUtils.randFloat(min, max), []);
  const createRandomCurve = useCallback((startPos) => {
    const points = [
      startPos.clone(),
      new THREE.Vector3(randomRange(-3, 3), randomRange(8, 13), startPos.z - randomRange(8, 14)),
      new THREE.Vector3(randomRange(-8, 8), randomRange(14, 20), startPos.z - randomRange(24, 34)),
      new THREE.Vector3(randomRange(-11, 11), randomRange(8, 14), startPos.z - randomRange(45, 60)),
      new THREE.Vector3(randomRange(-7, 7), randomRange(1, 6), startPos.z - randomRange(72, 92)),
      new THREE.Vector3(randomRange(-3, 3), randomRange(-1, 2), startPos.z - randomRange(100, 120)),
    ];
    return new THREE.CatmullRomCurve3(points, false, "chordal", 0.25);
  }, [randomRange]);

  const [curve, setCurve] = useState(() => createRandomCurve(new THREE.Vector3(0, 6, 18)));

  const tubeRef = useRef();
  const matRef = useRef();
  const progress = useRef(0);
  const { camera } = useThree();
  const startLookAt = useRef(new THREE.Vector3(0, 4, 10));

  useEffect(() => {
    if (!active) return;
    progress.current = 0;
    startLookAt.current.set(0, 4, 10);
    setCurve(createRandomCurve(camera.position.clone()));
  }, [active, camera, createRandomCurve]);

  useEffect(() => {
    return () => {
      const overlay = document.getElementById('whiteout-overlay');
      if (overlay) overlay.remove();
    };
  }, []);

  useFrame((state, delta) => {
    if (!active || !curve) return;
    if (matRef.current) matRef.current.uniforms.time.value += delta;

    progress.current += delta * 0.34;
    const rawT = Math.min(progress.current, 1);
    const easedT = Math.pow(rawT, 3.2);
    const pos = curve.getPointAt(easedT);

    camera.position.lerp(pos, 0.2);

    if (easedT < 0.98) {
      const nextPos = curve.getPointAt(Math.min(easedT + 0.03, 1));
      const targetLook = new THREE.Vector3().copy(startLookAt.current).lerp(nextPos, Math.min(rawT * 4, 1));
      camera.lookAt(targetLook);
    }

    const rollSpeed = Math.pow(rawT, 2) * 15;
    camera.rotation.z += delta * rollSpeed;

    camera.fov = THREE.MathUtils.lerp(55, 155, Math.pow(rawT, 4));
    camera.updateProjectionMatrix();

    if (rawT > 0.85 && !document.getElementById('whiteout-overlay')) {
      const div = document.createElement('div');
      div.id = 'whiteout-overlay';
      div.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:white;opacity:0;transition:opacity 0.6s ease-in-out;z-index:99999;pointer-events:none;';
      div.classList.add('page-transition-overlay');
      document.body.appendChild(div);
      requestAnimationFrame(() => div.style.opacity = '1');
    }
  });

  if (!active) return null;

  return (
    <mesh ref={tubeRef}>
      <tubeGeometry args={[curve, 120, 4, 32, false]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        transparent
        blending={THREE.AdditiveBlending}
        uniforms={transitionUniforms}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform float time;
          uniform vec3 color1;
          uniform vec3 color2;
          uniform vec3 color3;
          varying vec2 vUv;
          
          vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
          vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
          vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
          float snoise(vec2 v) {
            const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
            vec2 i  = floor(v + dot(v, C.yy) );
            vec2 x0 = v -   i + dot(i, C.xx);
            vec2 i1; i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
            vec4 x12 = x0.xyxy + C.xxzz;
            x12.xy -= i1;
            i = mod289(i);
            vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
            vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
            m = m*m; m = m*m;
            vec3 x = 2.0 * fract(p * C.www) - 1.0;
            vec3 h = abs(x) - 0.5;
            vec3 ox = floor(x + 0.5);
            vec3 a0 = x - ox;
            m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
            vec3 g;
            g.x  = a0.x  * x0.x  + h.x  * x0.y;
            g.yz = a0.yz * x12.xz + h.yz * x12.yw;
            return 130.0 * dot(m, g);
          }

          void main() {
            float bgNoise = snoise(vec2(vUv.x * 2.0 - time * 3.0, vUv.y * 6.0)) * 0.5 + 0.5;
            vec3 bgColor = mix(color1, vec3(0.0, 0.05, 0.2), bgNoise);
            vec2 uvLayer1 = vec2(vUv.x * 3.0 - time * 25.0, vUv.y * 40.0);
            float n1 = snoise(uvLayer1);
            float streak1 = smoothstep(0.85, 0.98, n1); 
            vec2 uvLayer2 = vec2(vUv.x * 5.0 - time * 40.0, vUv.y * 80.0);
            float n2 = snoise(uvLayer2);
            float streak2 = smoothstep(0.92, 0.99, n2); 
            float combinedStreaks = streak1 + streak2;
            vec3 finalColor = mix(bgColor, color2, combinedStreaks);
            finalColor = mix(finalColor, color3, pow(streak1 * streak2, 2.0) * 2.5);
            float fade = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
            gl_FragColor = vec4(finalColor, fade * (combinedStreaks + bgNoise * 0.6));
          }
        `}
      />
    </mesh>
  );
}

/* ==================== MODELS COMPONENTS ==================== */

export function HomeModel() {
  const { scene } = useGLTF("/model_logo_tinted.glb");
  return <primitive object={scene} scale={0.9} position={[0, 0.55, 0.2]} rotation={[Math.PI / 2, 0, 0]} />;
}

export function MicModel() {
  const { scene } = useGLTF("/model_podcasts.glb");
  const { isDarkMode } = useContext(ThemeContext);
  const clone = useMemo(() => (scene ? scene.clone(true) : null), [scene]);

  useEffect(() => {
    if (!clone) return;
    const color = new THREE.Color(isDarkMode ? "#969696" : "#949494");

    clone.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
        n.frustumCulled = false;
        if (n.material) {
          n.material.side = THREE.DoubleSide;
          n.material.metalness = 1;
          if (n.material.color) n.material.color.set(color);
        }
      }
    });
  }, [clone, isDarkMode]);

  if (!clone) return null;
  return (
    <primitive
      object={clone}
      scale={0.00125}
      position={[0.05, 0.2, -0.1]}
      rotation={[0, -Math.PI / 3, 0]}
    />
  );
}

export function VideoButtonModel() {
  const { scene } = useGLTF("/model_videos.glb");
  const { isDarkMode } = useContext(ThemeContext);
  const clone = useMemo(() => (scene ? scene.clone(true) : null), [scene]);

  useEffect(() => {
    if (!clone) return;
    const color = new THREE.Color(isDarkMode ? "#eeeeee" : "#9b9b9b");

    clone.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
        n.frustumCulled = false;
        if (n.material) {
          n.material.side = THREE.DoubleSide;
          n.material.metalness = 0.2;
          if (n.material.color) n.material.color.set(color);
        }
      }
    });
  }, [clone, isDarkMode]);

  if (!clone) return null;
  return (
    <primitive object={clone} position={[-0.35, -0.7, -0.9]} rotation={[Math.PI / 2, 0, Math.PI / 3]} scale={0.011} />
  );
}

export function TimelineModel() {
  const { scene } = useGLTF("/model_timeline.glb");
  const clone = useMemo(() => (scene ? scene.clone(true) : null), [scene]);

  useEffect(() => {
    if (!clone) return;
    clone.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
        n.frustumCulled = false;
        if (n.material) n.material.side = THREE.DoubleSide;
      }
    });
  }, [clone]);

  if (!clone) return null;

  return (
    <group position={[0, 0.45, 0]} rotation={[0, -Math.PI / 2, -Math.PI / 4]} scale={0.15}>
      <primitive object={clone} />
    </group>
  );
}

export function DocumentModel() {
  const { scene } = useGLTF("/model_blogs.glb");
  const clones = useMemo(() => {
    if (!scene) return [];
    return Array.from({ length: 3 }, () => scene.clone());
  }, [scene]);

  if (!clones.length) return null;

  return (
    <group>
      <primitive object={clones[0]} scale={2.15} position={[0.2, 0.2, 0]} rotation={[0, 2 * Math.PI, 0]} />
      <primitive object={clones[1]} scale={2.15} position={[0, 0.2, -0.1]} rotation={[0, 2 * Math.PI, 0]} />
      <primitive object={clones[2]} scale={2.15} position={[-0.2, 0.2, -0.2]} rotation={[0, 2 * Math.PI, 0]} />
    </group>
  );
}

export function StickmanModel() {
  const { scene } = useGLTF("/model_team.glb");
  const { isDarkMode } = useContext(ThemeContext);
  const groupRef = useRef();
  const NUM_CLONES = 16;
  const RADIUS = 0;
  const HEIGHT = 0.12;
  const CENTER_X = 0.001;
  const CENTER_Z = 0.02;
  const clones = useMemo(() => {
    if (!scene) return [];
    return Array.from({ length: NUM_CLONES }, () => scene.clone(true));
  }, [scene]);

  useEffect(() => {
    if (!clones.length) return;
    const color = new THREE.Color(isDarkMode ? "#eeeeee" : "#929292");

    clones.forEach((c) =>
      c.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          n.frustumCulled = false;
          if (n.material) {
            n.material.side = THREE.DoubleSide;
            if (n.material.color) n.material.color.set(color);
          }
        }
      })
    );
  }, [clones, isDarkMode]);

  const positionsAndRotations = useMemo(() => {
    const data = [];
    for (let i = 0; i < NUM_CLONES; i++) {
      const angle = (i / NUM_CLONES) * Math.PI * 2;
      const x = CENTER_X + Math.cos(angle) * RADIUS;
      const z = CENTER_Z + Math.sin(angle) * RADIUS;
      const rotation = angle;
      data.push({ pos: [x, HEIGHT, z], rot: rotation });
    }
    return data;
  }, []);

  return (
    <group ref={groupRef}>
      {positionsAndRotations.map((data, idx) => (
        <group key={idx} position={data.pos} rotation={[0, data.rot, 0]}>
          <primitive object={clones[idx]} scale={0.1} />
        </group>
      ))}
    </group>
  );
}

const BLOCK_CONFIGS = [
  { render: () => <HomeModel /> },
  { render: () => <TimelineModel /> },
  { render: () => <VideoButtonModel /> },
  { render: () => <MicModel /> },
  { render: () => <DocumentModel /> },
  { render: () => <StickmanModel /> },
];

useGLTF.preload("/model_logo_tinted.glb");
useGLTF.preload("/model_team.glb");
useGLTF.preload("/model_podcasts.glb");
useGLTF.preload("/model_videos.glb");
useGLTF.preload("/model_timeline.glb");
useGLTF.preload("/model_blogs.glb");

/* ==================== LOADER COMPONENTS ==================== */

function LoaderModel() {
  const { scene } = useGLTF('/model_logo_tinted.glb');
  const groupRef = useRef();
  const coloredScene = useMemo(() => {
    if (!scene) return null;
    const clonedScene = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clonedScene);
    const center = new THREE.Vector3();
    box.getCenter(center);
    clonedScene.position.sub(center);
    return clonedScene;
  }, [scene]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    // Rotate the model slowly while visible
    groupRef.current.rotation.y += 0.8 * delta;
  });

  if (!coloredScene) return null;
  return (
    <group ref={groupRef} position={[0, -0.2, 0]}>
      <primitive object={coloredScene} scale={1.05} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

function LoaderScene({ animate = false }) {
  const { camera } = useThree();
  const progress = useRef(0);

  useFrame((_, delta) => {
    if (animate) {
      progress.current = Math.min(1, progress.current + delta * 0.6);
      // move camera back and widen fov for zoom-out effect
      const targetPos = new THREE.Vector3(0, 0, 8);
      camera.position.lerp(targetPos, 1 - Math.exp(-5 * delta));
      camera.fov = THREE.MathUtils.lerp(camera.fov, 60, 1 - Math.exp(-4 * delta));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <directionalLight position={[3, 4, 3]} intensity={1.25} color="#ffffff" />
      <pointLight position={[-2, 1.5, 3]} intensity={0.7} color="#82ddff" />
      <pointLight position={[2, 1.5, 3]} intensity={0.75} color="#ff7d85" />
      <LoaderModel />
    </>
  );
}

useGLTF.preload('/model_logo_tinted.glb');

export const Loader = ({ onComplete, startAnimation = false }) => {
  const [text, setText] = useState('');
  const [showCursor, setShowCursor] = useState(true);
  const [cursorFading, setCursorFading] = useState(false);
  const [fading, setFading] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const [morphPath, setMorphPath] = useState(false);
  // Cursor blink pre-sequence: runs immediately and keeps cursor visible/fading
  useEffect(() => {
    const blinkCycleMs = 650;
    const blinkCycles = 3;
    const blinkDuration = blinkCycleMs * blinkCycles;

    setText('');
    setShowModel(false);
    setMorphPath(false);
    setFading(false);
    setShowCursor(true);
    setCursorFading(false);

    const startCursorFadeTimer = setTimeout(() => setCursorFading(true), blinkDuration);
    return () => clearTimeout(startCursorFadeTimer);
  }, []);

  // When `startAnimation` flips true, run the typing -> morph -> model -> fade sequence
  useEffect(() => {
    if (!startAnimation) return undefined;

    const pathPrefix = './';
    let typedIndex = 0;
    let typingTimer = null;
    let modelPauseTimer = null;

    const cursorFadeMs = 200;
    const pathPauseAfterSlash = 1000;
    const typeCharDelayMs = 320;
    const morphDurationMs = 1200;
    const modelShowDuration = 2600;

    setShowCursor(false);

    const hideCursorAndTypeTimer = setTimeout(() => {
      const typeNext = () => {
        typedIndex += 1;
        setText(pathPrefix.slice(0, typedIndex));

        if (typedIndex < pathPrefix.length) {
          typingTimer = setTimeout(typeNext, typeCharDelayMs);
        } else {
          typingTimer = setTimeout(() => {
            setMorphPath(true);
            setShowModel(true);
            modelPauseTimer = setTimeout(() => setFading(true), morphDurationMs + modelShowDuration);
          }, pathPauseAfterSlash);
        }
      };

      typeNext();
    }, cursorFadeMs);

    const fadeOutMs = 1500;
    const completeTimer = setTimeout(() => { if (onComplete) onComplete(); }, morphDurationMs + modelShowDuration + pathPauseAfterSlash + 500 + fadeOutMs);

    return () => {
      clearTimeout(hideCursorAndTypeTimer);
      clearTimeout(typingTimer);
      clearTimeout(modelPauseTimer);
      clearTimeout(completeTimer);
    };
  }, [startAnimation, onComplete]);

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-white transition-opacity duration-1000 pointer-events-none ${fading ? 'opacity-0' : 'opacity-100'}`}>
        <div className={`absolute inset-0 ${showModel ? 'loader-model-enter loader-model-rotate' : 'opacity-0'}`}>
          <Canvas camera={{ position: [0, 0, 4], fov: 25 }}>
            <LoaderScene animate={showModel} />
          </Canvas>
        </div>

        <div className={`absolute inset-0 flex items-center justify-center text-black text-[19rem] loader-path-base ${morphPath ? 'loader-path-morph' : ''}`}>
            <span className="loader-path-symbols loader-brand-text">
              {text.includes('.') && (
                <span className={`loader-path-dot ${morphPath && text === './' ? 'loader-dot-orbit' : ''}`}>.</span>
              )}
              {text.includes('/') && <span className={`loader-path-slash ${morphPath && text === './' ? 'loader-slash-orbit' : ''}`}>/</span>}
            </span>
            {showCursor && (
              <span className={`loader-text-cursor ml-1 ${cursorFading ? 'loader-cursor-fade' : 'loader-cursor-blink'}`}>
                |
              </span>
            )}
        </div>
    </div>
  );
};

/* ==================== SCIFI HUD COMPONENTS ==================== */

const HUDStyles = () => (
  <>
    <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap" rel="stylesheet" />
  </>
);

/* ==================== LANDING PAGE / HOME COMPONENTS ==================== */

const SECTIONS = [
  { name: "Home", label: "Welcome", route: null, tagline: "Welcome to DevlUp Labs", description: "Step into the central hub of DevlUp Labs where innovation meets creativity. Discover everything we build, explore our projects, and stay updated with our latest work. This is your starting point to navigate through our ecosystem. Designed to give you a complete overview of who we are and what we do." },
  { name: "Timeline", label: "Timeline", route: "/timeline", tagline: "Chronicle Your Journey", description: "Track your growth and visualize your journey through meaningful milestones. From small achievements to major breakthroughs, everything is captured here. The timeline helps you reflect on progress and stay motivated. It’s a dynamic view of how far you've come and where you're headed." },
  { name: "Videos", label: "Videos", route: "/video", tagline: "Visual Learning for Developers", description: "Experience visually engaging content crafted to inspire and educate. Our videos showcase projects, tutorials, and creative explorations. Each frame is designed to deliver impact and clarity. Dive into a cinematic journey of learning and innovation." },
  { name: "Podcast", label: "Podcast", route: "/podcast", comingSoon: !SHOW_PODCASTS, tagline: "Voices That Resonate", description: "Listen to insightful conversations with creators, developers, and thinkers. Our podcasts dive deep into ideas, experiences, and industry trends. Each episode is designed to spark curiosity and broaden perspectives. Tune in and connect with voices that truly matter." },
  { name: "Blogs", label: "Blogs", route: "/blog", tagline: "Words That Inspire", description: "Explore thoughtfully written articles covering technology, ideas, and innovation. Our blogs aim to educate, inspire, and provoke meaningful thinking. Whether you're a beginner or an expert, there's something valuable for everyone. Learn, grow, and stay ahead with our insights." },
  { name: "Team", label: "Team", route: "/team", tagline: "The Minds Behind the Vision", description: "Meet the passionate individuals who bring DevlUp Labs to life. Our team is a blend of creativity, skill, and dedication. Each member contributes uniquely to building impactful projects. Together, we strive to innovate, collaborate, and shape the future." },
];

const X_RADIUS = 6.5, Z_RADIUS = 6.5;

const DISC_DATA = [0, 1, 2, 3, 4, 5].map(i => {
  const angle = (i * Math.PI * 2) / 6;
  return {
    position: [Math.sin(angle) * X_RADIUS, 0.2, Math.cos(angle) * Z_RADIUS],
    speed: [0.8, 1.1, 0.6, 0.9, 1.3, 0.7][i],
    rotSpeed: [1.2, 0.8, 1.5, 1.0, 0.7, 1.3][i],
    scale: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0][i],
  };
});

// On tall, narrow screens the ring is pulled in and viewed from further back so more of it fits
const PORTRAIT_ASPECT = 0.8;
const PORTRAIT_RING_SCALE = 0.72;
const PORTRAIT_RING_FORWARD = 2.5;

// <Scroll html> moves its content with a transform. When an off-screen link in it gets focus, the browser
// scrolls the clipped wrapper instead of the scroller, which shifts the whole layout. Undo that and scroll properly.
function FollowFocus() {
  const scroll = useScroll();

  useEffect(() => {
    const { el, fixed } = scroll;
    let frame;
    const resetWrapper = () => { if (fixed.scrollTop !== 0) fixed.scrollTop = 0; };
    const onFocusIn = (e) => {
      if (!fixed.contains(e.target)) return;
      const target = e.target;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        resetWrapper();
        const view = el.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        const headerHeight = 88;
        if (rect.top >= view.top + headerHeight && rect.bottom <= view.bottom) return;
        const moved = view.height * (scroll.pages - 1) * scroll.offset;
        el.scrollTop = moved + rect.top - view.top - (view.height - rect.height) / 2;
      });
    };
    fixed.addEventListener("scroll", resetWrapper);
    el.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(frame);
      fixed.removeEventListener("scroll", resetWrapper);
      el.removeEventListener("focusin", onFocusIn);
    };
  }, [scroll]);

  return null;
}

function DiscLabel({ index, position, visible, onSelect, onActiveChange, buttonRef }) {
  const { isDarkMode } = useContext(ThemeContext);
  const scroll = useScroll();
  const portal = useMemo(() => ({ current: scroll.el }), [scroll.el]);
  const { label, comingSoon } = SECTIONS[index];

  return (
    <Html center position={position} portal={portal} zIndexRange={[4, 0]} style={{ visibility: visible ? "visible" : "hidden" }}>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => { e.stopPropagation(); onSelect(index); }}
        onPointerEnter={() => onActiveChange(index)}
        onPointerLeave={() => onActiveChange(null)}
        onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onActiveChange(index); }}
        onBlur={() => onActiveChange(null)}
        className="group flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full"
      >
        <span className={`rounded-full border px-3 py-1 text-sm font-semibold whitespace-nowrap backdrop-blur-md transition group-hover:scale-110 ${isDarkMode ? 'border-white/25 bg-[#050814]/80 text-white' : 'border-slate-400 bg-white/90 text-slate-900'}`}>
          {label}{comingSoon && <span className="font-normal"> (soon)</span>}
        </span>
      </button>
    </Html>
  );
}

function Scene({ focusedIndex, setFocusedIndex, showHologram, setShowHologram, isTransitioning, discClickedRef, cameraReturnLockRef, onNavigate, reduceMotion, isAtTop, setIsAtTop, welcomeButtonRef }) {
  const { isDarkMode } = useContext(ThemeContext);
  const floorUniforms = useMemo(() => ({ color: { value: new THREE.Color("#eeeeee") } }), []);
  const ringGroupRef = useRef();
  const [showFloor, setShowFloor] = useState(true);
  const { gl, size } = useThree();
  const isPortrait = size.width / size.height < PORTRAIT_ASPECT;
  const [hoveredModelIndex, setHoveredModelIndex] = useState(null);
  const labelRefs = useRef([]);
  const lastFocusedRef = useRef(null);
  const isDragging = useRef(false);
  const previousX = useRef(0);
  const targetRotationY = useRef(0);
  // passive rotation timing and ramp
  const passiveElapsed = useRef(0);
  const passiveDelay = enableLoader ? 5.0 : 1.5; // seconds to wait before starting
  const passiveAccelTime = 2.0; // seconds to ramp to full speed
  const passiveBaseSpeed = -0.1; // radians/sec base speed (negative for direction)
  const scroll = useScroll();
  const lastOffset = useRef(0);

  useEffect(() => {
    if (isTransitioning) {
      setShowFloor(false);
      return;
    }

    const restoreFloor = requestAnimationFrame(() => {
      setShowFloor(true);
    });

    return () => cancelAnimationFrame(restoreFloor);
  }, [isTransitioning]);

  useFrame((_, delta) => {
    const offset = scroll ? scroll.offset : 0;

    // Hold still while something is pointed at, so visitors never chase a moving target
    if (focusedIndex === null && !isTransitioning && !isDragging.current && !reduceMotion && hoveredModelIndex === null) {
      passiveElapsed.current += delta;
      const sinceDelay = Math.max(0, passiveElapsed.current - passiveDelay);
      if (sinceDelay > 0) {
        const t = Math.min(1, sinceDelay / passiveAccelTime);
        const ramp = t * t * (3 - 2 * t);
        targetRotationY.current += passiveBaseSpeed * ramp * delta;
      }
    } else {
      passiveElapsed.current = 0;
    }

    if ((offset < 0.04) !== isAtTop) setIsAtTop(offset < 0.04);

    if (offset < 0.8 && showHologram) {
      setShowHologram(false);
    }

    if (ringGroupRef.current) {
      ringGroupRef.current.rotation.y = THREE.MathUtils.lerp(ringGroupRef.current.rotation.y, targetRotationY.current, 1 - Math.exp(-8 * delta));
      const riseHeight = offset * 30;
      const ringVisibility = 1 - THREE.MathUtils.smoothstep(offset, 0, 0.4);
      ringGroupRef.current.scale.setScalar(ringVisibility * (isPortrait ? PORTRAIT_RING_SCALE : 1));
      ringGroupRef.current.position.set(0, riseHeight, (isPortrait ? PORTRAIT_RING_FORWARD : 0) - (offset * 10));
    }

    if (focusedIndex === null && !isTransitioning && !cameraReturnLockRef?.current) {
      const targetZ = showHologram || isPortrait ? 18 : 15;
      const targetY = showHologram ? 6 : 5;
      _.camera.position.lerp(new THREE.Vector3(0, targetY, targetZ), 1 - Math.exp(-3 * delta));
      if (showHologram) _.camera.lookAt(0, 4, 10);
    }
  });

  const cardOffsetFactor = scroll ? THREE.MathUtils.smoothstep(scroll.offset, 1, 0) : 0;

  const handleSmoothScrollDown = () => {
    if (!scroll || !scroll.el) return;
    const start = scroll.el.scrollTop;
    const target = scroll.el.scrollHeight - scroll.el.clientHeight;
    const change = target - start;
    if (change <= 0) return;
    if (reduceMotion) {
      scroll.el.scrollTop = target;
      return;
    }

    const duration = 2500;
    const startTime = performance.now();

    const animateScroll = (time) => {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const ease = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      scroll.el.scrollTop = start + change * ease;

      if (progress < 1) {
        requestAnimationFrame(animateScroll);
      } else {
        welcomeButtonRef.current?.focus({ preventScroll: true });
      }
    };

    requestAnimationFrame(animateScroll);
  };

  const activateDisc = (i) => {
    if (i === 0) {
      handleSmoothScrollDown();
    } else if (focusedIndex !== i) {
      setFocusedIndex(i);
    } else if (!SECTIONS[i].comingSoon) {
      onNavigate(SECTIONS[i].route);
      setFocusedIndex(null);
    }
  };

  const handleDiscClick = (e, i) => {
    e.stopPropagation();
    if (discClickedRef) discClickedRef.current = true;
    activateDisc(i);
  };

  // When a card closes, hand keyboard focus back to the label that opened it
  useEffect(() => {
    if (focusedIndex !== null) {
      lastFocusedRef.current = focusedIndex;
      return undefined;
    }
    if (lastFocusedRef.current === null) return undefined;
    const label = labelRefs.current[lastFocusedRef.current];
    lastFocusedRef.current = null;
    const timer = setTimeout(() => {
      // The card is still mounted while it animates out, so focus is either on it or already lost
      const active = document.activeElement;
      if (active === document.body || active?.closest("[role=dialog]")) label?.focus({ preventScroll: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [focusedIndex]);

  useEffect(() => {
    const canvas = gl.domElement;
    const onPointerDown = (e) => { if (e.button !== 2 || focusedIndex !== null) return; isDragging.current = true; previousX.current = e.clientX; };
    const onPointerMove = (e) => { if (isDragging.current && focusedIndex === null) { const deltaX = e.clientX - previousX.current; targetRotationY.current += deltaX * 0.005; previousX.current = e.clientX; } };
    const onPointerUp = (e) => { if (e.button === 2) isDragging.current = false; };
    const onContextMenu = (e) => { e.preventDefault(); };
    const onWheel = (e) => {
      if (focusedIndex !== null || Math.abs(e.deltaX) <= 0) return;
      const direction = e.deltaX < 0 ? 1 : -1;
      targetRotationY.current += direction * Math.abs(e.deltaX) * 0.01;
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('wheel', onWheel, { capture: true, passive: true });
    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('wheel', onWheel, { capture: true });
    };
  }, [gl, focusedIndex]);

  return (
    <>
      <color attach="background" args={[isDarkMode ? '#050814' : '#cfd5e7']} />
      <fog attach="fog" args={[isDarkMode ? '#050814' : '#CED5E8', 8, 30]} />
      {/* <ambientLight intensity={1} /> */}
      {/* <spotLight position={[0, 15, 0]} angle={0.6} penumbra={1} intensity={1.5} castShadow={false} />
      <spotLight position={[5, 12, 5]} angle={0.4} penumbra={0.8} intensity={3.0} color="#00E5FF" castShadow={false} />
      <spotLight position={[-5, 12, -5]} angle={0.4} penumbra={0.8} intensity={3.0} color="#0044FF" castShadow={false} /> */}
      {/* <pointLight position={[0, 3, 0]} intensity={1.5} distance={15} castShadow={false} /> */}
      <Environment preset="dawn" background={false} frames={1} />

      <CameraAnimator focusedIndex={focusedIndex} isTransitioning={isTransitioning} cameraReturnLockRef={cameraReturnLockRef} />
      <WormholeTransition active={isTransitioning} />

      <FlowingGrid showHologram={showHologram} showFloor={showFloor} />

      <group ref={ringGroupRef} visible={!isTransitioning}>
        <ParallaxRig enabled={focusedIndex === null}>
          <group position={[0, 0.55, 0]}>
            <UniformDisc />
          </group>
          {DISC_DATA.map((disc, i) => (
            <group key={i}>
              <FloatingDisc
                {...disc}
                isFocused={focusedIndex === i}
                isLightOn={focusedIndex === null || focusedIndex === i}
                allowHoverScale={focusedIndex === null}
                onHoverChange={(hovered) => setHoveredModelIndex(hovered ? i : null)}
                onClick={(e) => handleDiscClick(e, i)}
              />
              <DiscLabel
                index={i}
                position={[disc.position[0], disc.position[1] - 0.75, disc.position[2]]}
                visible={isAtTop && focusedIndex === null && !isTransitioning}
                onSelect={activateDisc}
                onActiveChange={setHoveredModelIndex}
                buttonRef={(el) => { labelRefs.current[i] = el; }}
              />
              <group
                position={disc.position}
                name={`disc-${i}`}
                onPointerOver={() => { setHoveredModelIndex(i); document.body.style.cursor = "pointer"; }}
                onPointerOut={() => { setHoveredModelIndex(null); document.body.style.cursor = "default"; }}
                onClick={(e) => handleDiscClick(e, i)}
              >
                <AnimatedBlock visible={true} popped={hoveredModelIndex === i}>
                  {BLOCK_CONFIGS[i].render()}
                </AnimatedBlock>
              </group>
            </group>
          ))}
        </ParallaxRig>
      </group>

      {showFloor && (
        <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[60, 60]} />
          <shaderMaterial
            depthWrite={false}
            uniforms={floorUniforms}
            vertexShader={`
              varying vec3 vWorldPos;
              void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPos = worldPosition.xyz;
                gl_Position = projectionMatrix * viewMatrix * worldPosition;
              }
            `}
            fragmentShader={`
              varying vec3 vWorldPos;
              uniform vec3 color;

              void main() {
                float coreX = smoothstep(0.8, 0.0, lineDistX);
                float coreZ = smoothstep(0.8, 0.0, lineDistZ);
                float core = max(coreX, coreZ);
                float glowX = 0.015 / max(lineDistX, 0.005) - 0.03;
                float glowZ = 0.015 / max(lineDistZ, 0.005) - 0.03;
                float glow = max(glowX, glowZ);
                float alpha = max(core, glow);
                float dist = length(vWorldPos.xz);
                float fade = smoothstep(30.0, 5.0, dist);
                gl_FragColor = vec4(color, clamp(alpha * fade, 0.0, 1.0));
              }
            `}
          />
        </mesh>
      )}
    </>
  );
}

function FloatingCard({ focusedIndex, setFocusedIndex, sidebarRef }) {
  const navigate = useNavigate();
  const { isDarkMode } = useContext(ThemeContext);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const closeRef = useRef(null);

  useEffect(() => {
    if (focusedIndex === null) return undefined;
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e) => { if (e.key === "Escape") setFocusedIndex(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusedIndex, setFocusedIndex]);

  const handleNavigate = () => {
    if (focusedIndex !== null && focusedIndex !== 0) {
      navigate(SECTIONS[focusedIndex].route);
      setFocusedIndex(null);
    }
  };

  return (
    <AnimatePresence>
      {focusedIndex !== null && (
        <motion.div
          ref={sidebarRef}
          role="dialog"
          aria-labelledby="section-card-title"
          initial={isMobile ? { y: 300, opacity: 0 } : { x: 140, opacity: 0 }}
          animate={isMobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
          exit={isMobile ? { y: 300, opacity: 0 } : { x: 140, opacity: 0 }}
          transition={{
            duration: 0.7,
            ease: "easeInOut",
          }}
          className={`fixed ${isMobile ? 'left-1/2 bottom-4 -translate-x-1/2' : 'right-10 md:right-10 top-1/2 -translate-y-1/2'} w-[calc(100vw-3rem)] sm:w-[360px] md:w-[420px] max-h-[calc(100vh-2rem)] rounded-[1.75rem] backdrop-blur-xl z-50 flex flex-col overflow-hidden pointer-events-auto transition-all border shadow-lg ${isDarkMode ? 'bg-black/70 border-white/15 text-white' : 'bg-white/80 border-gray-300 text-slate-900'} [will-change:transform]`}
        >
          <div className="flex-1 p-6 md:p-8 flex flex-col gap-4 overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="section-card-title" className={`text-3xl md:text-4xl font-black text-transparent bg-clip-text tracking-tight ${isDarkMode ? 'bg-gradient-to-br from-white to-[#00E5FF]' : 'bg-gradient-to-br from-slate-950 to-slate-600'}`}>
                  {SECTIONS[focusedIndex].name}
                </h2>
                <h3 className={`text-sm md:text-lg font-bold uppercase tracking-[0.25em] mt-2 ${isDarkMode ? 'text-cyan-300' : 'text-slate-600'}`}>
                  {SECTIONS[focusedIndex].tagline}
                </h3>
              </div>

              <button
                ref={closeRef}
                type="button"
                aria-label="Close card"
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedIndex(null);
                }}
                className={`shrink-0 w-11 h-11 rounded-full text-xl cursor-pointer transition flex items-center justify-center ${isDarkMode ? 'border border-white/10 bg-white/5 text-white/70 hover:text-white hover:bg-white/10' : 'border border-slate-300 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}
              >
                ×
              </button>
            </div>

            <p className={`text-base leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
              {SECTIONS[focusedIndex].description}
            </p>

            {SECTIONS[focusedIndex].comingSoon && (
              <p className={`mt-auto rounded-xl border border-dashed px-5 py-3 text-center text-base font-semibold ${isDarkMode ? 'border-cyan-300/60 text-cyan-200' : 'border-slate-500 text-slate-800'}`}>Coming soon</p>
            )}

            {focusedIndex !== 0 && !SECTIONS[focusedIndex].comingSoon && (
              <button type="button" className={`mt-auto px-5 py-3 rounded-xl transition-all text-base cursor-pointer border ${isDarkMode ? 'bg-cyan-500/20 hover:bg-cyan-500/40 border-cyan-400 text-cyan-300' : 'bg-slate-900/5 hover:bg-slate-900/10 border-slate-400 text-slate-800'}`} onClick={handleNavigate}>
                Go to {SECTIONS[focusedIndex].name}
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useContext(ThemeContext);
  const rootRef = useRef(null);
  const sidebarRef = useRef(null);
  const aboutUsRef = useRef(null);
  const [focusedIndex, setFocusedIndex] = useState(null);
  const [showHologram, setShowHologram] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true); // the pedestals are showing, not the welcome panel
  const welcomeButtonRef = useRef(null);
  // The about page lives at /#about, so refresh, sharing and the Back button all work
  const showAbout = useLocation().hash === "#about";
  const reduceMotion = useReducedMotion();
  const aboutTimerRef = useRef(null);
  const discClickedRef = useRef(false);
  const cameraReturnLockRef = useRef(false);
  const secretClickStateRef = useRef({ startTime: 0, count: 0, required: 0 });
  const secretResetTimerRef = useRef(null);
  const [loaderStartAnimation, setLoaderStartAnimation] = useState(false);

  useEffect(() => {
    if (!enableLoader) {
      // Loader disabled — do not start any loader logic or network requests
      return;
    }

    let mounted = true;
    const urls = ['/model_logo_tinted.glb', '/model_team.glb', '/model_podcasts.glb', '/model_videos.glb', '/model_timeline.glb', '/model_blogs.glb'];
    const loader = new GLTFLoader();

    Promise.all(urls.map((u) => loader.loadAsync(u))).then(() => {
      if (!mounted) return;
      setLoaderStartAnimation(true);
    }).catch(() => {
      if (!mounted) return;
      setLoaderStartAnimation(true);
    });

    return () => { mounted = false; };
  }, []);

  const getRequiredClicks = () => {
    const minuteMod = new Date().getMinutes() % 5;
    return minuteMod === 0 ? 5 : minuteMod;
  };

  const resetSecretWindow = () => {
    if (secretResetTimerRef.current) {
      clearTimeout(secretResetTimerRef.current);
      secretResetTimerRef.current = null;
    }
    secretClickStateRef.current = { startTime: 0, count: 0, required: 0 };
  };

  const handleSecretCornerClick = () => {
    const now = Date.now();
    const current = secretClickStateRef.current;

    const windowExpired = !current.startTime || now - current.startTime > 5000;

    if (windowExpired) {
      const required = getRequiredClicks();
      secretClickStateRef.current = { startTime: now, count: 1, required };

      if (secretResetTimerRef.current) clearTimeout(secretResetTimerRef.current);
      secretResetTimerRef.current = setTimeout(() => {
        resetSecretWindow();
      }, 5000);

      if (required <= 1) {
        resetSecretWindow();
        navigate('/login');
      }
      return;
    }

    const nextCount = current.count + 1;
    secretClickStateRef.current = { ...current, count: nextCount };

    if (nextCount >= current.required) {
      resetSecretWindow();
      navigate('/login');
    }
  };

  const openAbout = () => {
    if (isTransitioning) return;
    if (reduceMotion) {
      navigate("/#about");
      return;
    }
    setFocusedIndex(null);
    setIsTransitioning(true);
    aboutTimerRef.current = setTimeout(() => {
      navigate("/#about");
      setIsTransitioning(false);
    }, 3200);
  };

  useEffect(() => () => clearTimeout(aboutTimerRef.current), []);

  const handleLoaderComplete = () => {
    sessionStorage.setItem('loader_shown_this_session', 'true');
    setShowLoader(false);
  };

  useEffect(() => {
    if (focusedIndex === null) return;
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const onPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (sidebarRef.current && sidebarRef.current.contains(target)) return;

      const canvasEl = rootEl.querySelector("canvas");
      if (canvasEl && canvasEl.contains(target)) return;

      setFocusedIndex(null);
    };

    rootEl.addEventListener("pointerdown", onPointerDown);
    return () => rootEl.removeEventListener("pointerdown", onPointerDown);
  }, [focusedIndex]);

  useEffect(() => {
    if (focusedIndex === null) return;

    const onWheel = (event) => {
      if (event.deltaY > 0) {
        event.preventDefault();
        setFocusedIndex(null);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [focusedIndex]);

  useEffect(() => {
    return () => {
      if (secretResetTimerRef.current) clearTimeout(secretResetTimerRef.current);
    };
  }, []);

  return (
    <>
      {showAbout ? (
        <SciFiHUD onClose={() => navigate("/")} />
      ) : (
        <>
          {enableLoader && <Loader startAnimation={loaderStartAnimation} />}
          <div
            ref={rootRef}
            className={`relative w-screen h-dvh overflow-hidden transition-transform duration-[1200ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] scale-100 pointer-events-auto`}
          >
            <button
              type="button"
              aria-label={isDarkMode ? "Dark theme on, switch to light" : "Light theme on, switch to dark"}
              onClick={toggleTheme}
              className={`absolute top-5 right-5 z-30 flex items-center gap-3 rounded-full px-4 py-3 shadow-lg backdrop-blur-xl transition-all hover:scale-105 ${isDarkMode ? 'bg-black/55 border border-white/15 text-white' : 'bg-white/85 border border-gray-300 text-gray-900'}`}
            >
              <span>
                {isDarkMode ? <FiMoon className="h-4 w-4" /> : <FiSun className="h-4 w-4" />}
              </span>
              <span className="text-sm font-semibold">{isDarkMode ? 'Dark' : 'Light'}</span>
            </button>

            <div className={`absolute top-5 left-5 z-30 flex items-center gap-3 rounded-full px-4 py-3 shadow-lg backdrop-blur-xl pointer-events-auto ${isDarkMode ? 'bg-black/55 border border-white/15 text-white' : 'bg-white/85 border border-gray-300 text-gray-900'}`}
            >
              <h1 className="text-sm font-semibold whitespace-nowrap">
                DevlUp Labs
              </h1>
            </div>

            <div className="absolute inset-0 z-[1]">
              <Canvas
                dpr={[1, 1.1]}
                camera={{ position: [0, 0.2, 0.5], fov: 45 }}
                onPointerMissed={() => {
                  if (discClickedRef.current) {
                    discClickedRef.current = false;
                    return;
                  }
                  setFocusedIndex(null);
                }}
                gl={{
                  antialias: false,
                  alpha: false,
                  powerPreference: "high-performance",
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: 1.2
                }}
                performance={{ min: 0.35 }}
              >
                <ScrollControls pages={2} damping={0.1}>
                  <FollowFocus />
                  <Suspense fallback={null}>
                    <Scene focusedIndex={focusedIndex} setFocusedIndex={setFocusedIndex} showHologram={showHologram} setShowHologram={setShowHologram} isTransitioning={isTransitioning} discClickedRef={discClickedRef} cameraReturnLockRef={cameraReturnLockRef} onNavigate={navigate} reduceMotion={reduceMotion} isAtTop={isAtTop} setIsAtTop={setIsAtTop} welcomeButtonRef={welcomeButtonRef} />
                  </Suspense>
                  <Scroll html className="w-screen">
                    <div className={`absolute top-0 left-0 flex h-dvh w-screen items-end pointer-events-none transition-opacity duration-500 ${isTransitioning || focusedIndex !== null ? 'invisible opacity-0' : 'opacity-100'}`}>
                      <div className={`w-full px-5 pt-24 pb-6 md:px-10 md:pb-9 bg-gradient-to-t to-transparent ${isDarkMode ? 'from-[#050814] via-[#050814]/75 text-white' : 'from-[#cfd5e7] via-[#cfd5e7]/80 text-slate-900'}`}>
                        <p className="max-w-sm text-xl md:text-2xl font-medium leading-snug">IIT Jodhpur’s student-led <span className="whitespace-nowrap">open-source</span> community.</p>
                        <p className={`mt-1 text-base ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Pick an object to look around, or start here:</p>
                        <div className="mt-4 flex flex-wrap gap-3 pointer-events-auto w-fit">
                          <Cta href={PROJECTS_URL} onClick={(e) => e.stopPropagation()}>Explore projects</Cta>
                          <Cta variant="secondary" onClick={(e) => { e.stopPropagation(); openAbout(); }}>About us</Cta>
                        </div>
                      </div>
                    </div>

                    <div className={`w-screen h-dvh flex flex-col items-center justify-center transition-all duration-1000 ${isTransitioning ? 'pointer-events-none opacity-0 scale-150 duration-500' : showHologram ? 'pointer-events-none opacity-0 scale-110' : 'pointer-events-auto opacity-100 scale-100'} absolute top-[100dvh]`}>
                      <div className={`w-full h-full flex flex-col items-center justify-center px-6 py-20 md:p-20 text-center overflow-visible ${isDarkMode ? 'bg-gradient-to-t from-black/80 to-transparent' : 'bg-gradient-to-t from-gray-300/60 to-transparent'}`}>
                        <h2 className={isDarkMode ? `text-[clamp(3.5rem,12vw,6rem)] font-black leading-tight text-transparent bg-clip-text max-w-5xl mb-8 bg-gradient-to-r from-blue-400 via-cyan-300 to-[#00E5FF]` : `text-[clamp(3.5rem,12vw,6rem)] font-black leading-tight text-transparent bg-clip-text max-w-5xl mb-8 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-500`}>
                          DevlUp Labs
                        </h2>
                        <p className={`text-xl md:text-2xl max-w-3xl leading-relaxed text-balance ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                          Welcome to DevlUp Labs, the Open Source Enthusiast Community of IIT Jodhpur.
                        </p>
                        <button ref={welcomeButtonRef} type="button" tabIndex={isAtTop ? -1 : 0} onClick={(e) => { e.stopPropagation(); openAbout(); }} className={`mt-14 px-8 md:px-12 py-5 cursor-pointer whitespace-nowrap rounded-full font-bold tracking-[0.2em] uppercase transition-all backdrop-blur-md ${isDarkMode ? 'bg-white/10 text-white border border-white/30 hover:bg-white/20 hover:shadow-[0_0_40px_rgba(0,229,255,0.3)]' : 'bg-slate-900/5 text-slate-900 border border-slate-300 hover:bg-slate-900/10'} hover:scale-[1.03]`}>
                          Explore Further
                        </button>

                      </div>
                    </div>

                  </Scroll>
                </ScrollControls>
              </Canvas>
            </div>
            <div className="absolute inset-0 pointer-events-none z-[10] overflow-hidden">
              <FloatingCard focusedIndex={focusedIndex} setFocusedIndex={setFocusedIndex} sidebarRef={sidebarRef} />
            </div>

            <div className="absolute inset-0 z-[20] pointer-events-none">
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={handleSecretCornerClick}
                className="absolute top-2 left-2 w-9 h-9 pointer-events-auto opacity-0"
              />
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={handleSecretCornerClick}
                className="absolute top-2 right-2 w-9 h-9 pointer-events-auto opacity-0"
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}



useGLTF.preload('/model_penguin.glb')

/** Map a scroll offset range [start, end] â†’ [0, 1] */
function scrollRange(offset, start, end) {
  return THREE.MathUtils.clamp((offset - start) / (end - start), 0, 1)
}

/** Smooth cubic ease-in-out */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function GlowRing({ scrollRef, isDarkMode }) {
  const ringRef = useRef()

  useFrame((state) => {
    if (!ringRef.current) return
    const t = state.clock.getElapsedTime()
    const offset = scrollRef.current

    ringRef.current.material.emissiveIntensity = 1.5 + Math.sin(t * 0.8) * 0.3

    const hinge = easeInOutCubic(scrollRange(offset, 0.05, 0.35))

    ringRef.current.position.x = THREE.MathUtils.lerp(-1.10, -1.10 - 2, hinge)
  })

  return (
    <mesh ref={ringRef} position={[-1.10, -0.2, -2.3]} scale={[1, 1, 1]}>
      <torusGeometry args={[3.2, 0.06, 32, 128]} />
      <meshStandardMaterial
        color={isDarkMode ? "#ffffff" : "#ffffff"}
        emissive={isDarkMode ? "#ffffff" : "#ffffff"}
        emissiveIntensity={1.8}
        blending={isDarkMode ? THREE.SubtractiveBlending : THREE.SubtractiveBlending}
      />
    </mesh>
  )
}

function SceneLighting({ isDarkMode }) {
  return (
    <>
      <ambientLight intensity={isDarkMode ? 0.15 : 0.8} color={isDarkMode ? "#b0c4de" : "#ffffff"} />
      <directionalLight
        position={[1.5, 4, 6]}
        intensity={isDarkMode ? 2.0 : 2.6}
        color={isDarkMode ? "#ffeedd" : "#ffffff"}
        castShadow
      />
      <directionalLight
        position={[-2.5, 2.5, 5.5]}
        intensity={isDarkMode ? 1.2 : 1.6}
        color={isDarkMode ? "#4488ff" : "#88aaff"}
      />
      <directionalLight
        position={[0, 1.5, 4.5]}
        intensity={isDarkMode ? 0.8 : 1.0}
        color="#aabbcc"
      />
      <spotLight
        position={[0, 6, 7]}
        angle={0.35}
        penumbra={0.8}
        intensity={isDarkMode ? 2.2 : 3.0}
        color="#ffffff"
        castShadow
      />
      {/* Extra fill lights in positive Z towards the penguin */}
      <pointLight position={[0, 1, 8]} intensity={isDarkMode ? 1.2 : 1.2} color="#ffffff" distance={20} />
      <pointLight position={[2.2, 1.2, 7]} intensity={isDarkMode ? 0.8 : 0.8} color="#ffeedd" distance={18} />
      <pointLight position={[-2.2, 1.2, 7]} intensity={isDarkMode ? 0.8 : 0.8} color="#ffeedd" distance={18} />
    </>
  )
}


function PenguinModel({ scrollRef }) {
  const { scene } = useGLTF('/model_penguin.glb')

  // 1) Center the geometry internally once so it rotates around its own spine
  useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const center = new THREE.Vector3()
    box.getCenter(center)
    // Offset the scene by the negative of its bounding box center
    scene.position.sub(center)
  }, [scene])

  const groupRef = useRef()
  const targetPosition = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const offset = scrollRef.current

    // Calculate the overall scroll progress
    const move = easeInOutCubic(scrollRange(offset, 0.05, 0.35))

    // Set exactly where the penguin SHOULD be right now based on scroll
    // Aligned to match the GlowRing center
    const targetX = THREE.MathUtils.lerp(-1, -4.2, move)
    const targetScale = THREE.MathUtils.lerp(0.2, 0.1, move)

    targetPosition.set(targetX, -0.2, -3)

    groupRef.current.position.lerp(targetPosition, 1 - Math.exp(-8 * delta))

    const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 8 * delta)
    groupRef.current.scale.set(s, s, s)

    // 2) Rotate slightly toward the cursor on the local Y-axis
    // Find where the penguin is essentially on the screen (-1 to 1)
    const projected = targetPosition.clone().project(state.camera)

    // dx is the difference between mouse cursor (state.pointer.x) and the penguin's screen X
    const dx = state.pointer.x - projected.x
    // dy for looking up/down if you want, or just stick to dx for Y-rotation
    const dy = state.pointer.y - projected.y

    // Calculate angle: standard rotation is -Math.PI / 2
    // We add an angle based on the cursor distance. 
    // Math.atan2 scales perfectly and smoothly without breaking 360 degrees.
    const targetRotationY = -Math.PI / 2 + Math.atan2(dx, 1.5)

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotationY,
      1 - Math.exp(-10 * delta)
    )
  })

  return (
    <group
      ref={groupRef}
      position={[-10.8, 0, -3]}
      scale={[0.50, 0.5, 0.5]}
      rotation={[0, -Math.PI / 2, 0]}
    >
      <primitive object={scene} />
    </group>
  )
}


function FloatingParticles({ isDarkMode }) {
  const particlesRef = useRef()
  const count = 60

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16
      pos[i * 3 + 1] = (Math.random() - 0.5) * 10
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2
    }
    return pos
  }, [])

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.getElapsedTime() * 0.015
    }
  })

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03}
        color={isDarkMode ? "#ffffff" : "#000000"}
        transparent
        opacity={isDarkMode ? 0.4 : 0.6}
        sizeAttenuation
      />
    </points>
  )
}

/** Progress from the hero (0) to the detail section (1), whatever the page height */
function heroProgress(scroll) {
  return Math.min(1, scroll.offset * (scroll.pages - 1))
}

function CameraRig({ scrollRef }) {
  const { camera } = useThree()
  const lookTarget = useMemo(() => new THREE.Vector3(-1, 0, 0), [])
  const targetPos = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const offset = scrollRef.current
    const progress = easeInOutCubic(scrollRange(offset, 0.0, 0.35))

    targetPos.set(
      THREE.MathUtils.lerp(-0.5, -3.5, progress),
      THREE.MathUtils.lerp(0.5, 0.8, progress),
      THREE.MathUtils.lerp(7, 4.5, progress)
    )

    camera.position.lerp(targetPos, 0.08)

    lookTarget.x += (THREE.MathUtils.lerp(-1, -6.5, progress) - lookTarget.x) * 0.08
    lookTarget.y = 0
    lookTarget.z = 0
    camera.lookAt(lookTarget)
  })

  return null
}

function SceneContent({ isDarkMode }) {
  const scroll = useScroll()
  const scrollRef = useRef(0)

  useFrame(() => {
    scrollRef.current = heroProgress(scroll)
  })

  return (
    <>
      <CameraRig scrollRef={scrollRef} />
      <SceneLighting isDarkMode={isDarkMode} />

      <Suspense fallback={null}>
        <GlowRing scrollRef={scrollRef} isDarkMode={isDarkMode} />
        <PenguinModel scrollRef={scrollRef} />
        <FloatingParticles isDarkMode={isDarkMode} />
      </Suspense>

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
          intensity={1.6}
          mipmapBlur
          blendFunction={isDarkMode ? BlendFunction.ADD : BlendFunction.SUBTRACT}
        />
      </EffectComposer>
    </>
  )
}

function ScrollHTML({ isDarkMode, onMeasure, reduceMotion }) {
  const scroll = useScroll()

  const heroRef = useRef()
  const leftTextRef = useRef()
  const rightTextRef = useRef()
  const detailRef = useRef()
  const [detailEl, setDetailEl] = useState(null)
  const attachDetail = useCallback((el) => {
    detailRef.current = el
    setDetailEl(el)
  }, [])
  const block1Ref = useRef()
  const block2Ref = useRef()
  const block3Ref = useRef()
  const autoScrolledRef = useRef(false)
  const autoBackedRef = useRef(false)
  const prevOffsetRef = useRef(0)

  // Report how many viewports the content needs, so nothing is cut off on short screens
  useEffect(() => {
    if (!detailEl) return undefined
    const measure = () => onMeasure((detailEl.offsetTop + detailEl.offsetHeight + 40) / window.innerHeight)
    const observer = new ResizeObserver(measure)
    observer.observe(detailEl)
    window.addEventListener('resize', measure)
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [detailEl, onMeasure])

  useFrame(() => {
    const offset = heroProgress(scroll)
    // The snap between hero and details is skipped for visitors who prefer less motion
    const canSnap = !reduceMotion

    // Auto full-scroll when crossing threshold (downward only)
    const THRESHOLD = 0.1
    const BACK_THRESHOLD = 0.9

    // Back-scroll: when user scrolls up past BACK_THRESHOLD, snap back to top
    if (canSnap && !autoBackedRef.current && prevOffsetRef.current > BACK_THRESHOLD && offset <= BACK_THRESHOLD) {
      if (typeof scroll.scrollTo === 'function') {
        scroll.scrollTo(0)
        autoBackedRef.current = true
        // eslint-disable-next-line no-console
        console.log('[ScrollHTML] auto back-scroll: used scroll.scrollTo')
      } else if (scroll && scroll.el && typeof scroll.el.scrollTo === 'function') {
        try {
          scroll.el.scrollTo({ top: 0, behavior: 'smooth' })
          autoBackedRef.current = true
          // eslint-disable-next-line no-console
          console.log('[ScrollHTML] auto back-scroll: used scroll.el.scrollTo fallback')
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('[ScrollHTML] auto back-scroll fallback failed', e)
        }
      } else {
        try {
          window.scrollTo({ top: 0, behavior: 'smooth' })
          autoBackedRef.current = true
          // eslint-disable-next-line no-console
          console.log('[ScrollHTML] auto back-scroll: used window.scrollTo fallback')
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('[ScrollHTML] no scrollTo available for back-scroll', scroll)
        }
      }
    }

    // reset back-scroll allow if user scrolls down above a small hysteresis
    if (autoBackedRef.current && offset > BACK_THRESHOLD + 0.05) {
      autoBackedRef.current = false
    }

    // Someone who jumped further down (End key, focus, scrollbar) is already past the snap point
    const isShortOfDetails = scroll.el.scrollTop < scroll.el.clientHeight
    if (canSnap && isShortOfDetails && !autoScrolledRef.current && prevOffsetRef.current < THRESHOLD && offset >= THRESHOLD) {
      // Primary API (react-three/drei)
      if (typeof scroll.scrollTo === 'function') {
        scroll.scrollTo(1)
        autoScrolledRef.current = true
        // debug
        // eslint-disable-next-line no-console
        console.log('[ScrollHTML] auto scroll: used scroll.scrollTo')
      } else if (scroll && scroll.el && typeof scroll.el.scrollTo === 'function') {
        // fallback: attempt to scroll the element directly
        try {
          scroll.el.scrollTo({ top: scroll.el.clientHeight, behavior: 'smooth' })
          autoScrolledRef.current = true
          // eslint-disable-next-line no-console
          console.log('[ScrollHTML] auto scroll: used scroll.el.scrollTo fallback')
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('[ScrollHTML] auto scroll fallback failed', e)
        }
      } else {
        // final fallback: window scroll
        try {
          window.scrollTo({ top: window.innerHeight, behavior: 'smooth' })
          autoScrolledRef.current = true
          // eslint-disable-next-line no-console
          console.log('[ScrollHTML] auto scroll: used window.scrollTo fallback')
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('[ScrollHTML] no scrollTo available', scroll)
        }
      }
    }
    // Allow re-trigger if user scrolls back up past hysteresis
    if (autoScrolledRef.current && offset < THRESHOLD - 0.05) {
      autoScrolledRef.current = false
    }
    prevOffsetRef.current = offset

    if (heroRef.current && leftTextRef.current && rightTextRef.current) {
      heroRef.current.style.perspective = '1200px'

      const openProgress = easeInOutCubic(scrollRange(offset, 0.02, 0.15));
      const opacity = 1 - openProgress;

      const scrollY = offset * window.innerHeight;
      const stopThreshold = 60; // How many pixels it can move up before stopping
      const counterScroll = Math.max(0, scrollY - stopThreshold);

      leftTextRef.current.style.opacity = opacity;
      leftTextRef.current.style.transformOrigin = 'center center';
      leftTextRef.current.style.transform = `translateY(${counterScroll}px) translateZ(${-500 * openProgress}px) rotateY(${-45 * openProgress}deg)`;

      rightTextRef.current.style.opacity = opacity;
      rightTextRef.current.style.transformOrigin = 'right center';
      rightTextRef.current.style.transform = `translateY(${counterScroll}px) translateZ(${500 * openProgress}px) rotateY(${-45 * openProgress}deg)`;
    }

    if (detailRef.current) {
      const fadeIn = easeInOutCubic(scrollRange(offset, 0.16, 0.30))
      detailRef.current.style.opacity = fadeIn
      detailRef.current.style.transform = `translateY(${(1 - fadeIn) * 50}px)`
    }

    if (block1Ref.current) {
      const o = easeInOutCubic(scrollRange(offset, 0.16, 0.30))
      block1Ref.current.style.opacity = o
      block1Ref.current.style.transform = `translateY(${(1 - o) * 20}px)`
    }
    if (block2Ref.current) {
      const o = easeInOutCubic(scrollRange(offset, 0.16, 0.30))
      block2Ref.current.style.opacity = o
      block2Ref.current.style.transform = `translateY(${(1 - o) * 20}px)`
    }
    if (block3Ref.current) {
      const o = easeInOutCubic(scrollRange(offset, 0.16, 0.30))
      block3Ref.current.style.opacity = o
      block3Ref.current.style.transform = `translateY(${(1 - o) * 20}px)`
    }
  })

  return (
    <Scroll html className="w-screen flex flex-col">
      <div ref={heroRef} className="w-screen h-dvh flex flex-col xl:flex-row items-center justify-end pb-4 md:pb-10 xl:pb-0 gap-12 xl:justify-between px-4 xl:px-12">
        <div className={`w-full max-w-[560px] xl:max-w-none flex flex-col xl:flex-row items-center justify-center xl:justify-between gap-3 px-5 py-6 rounded-2xl border backdrop-blur-md ${isDarkMode ? 'bg-slate-900/75 border-white/10' : 'bg-white/80 border-white/60 shadow-xl shadow-black/5'} xl:contents`}>
          <div ref={leftTextRef} className="max-w-[600px] text-center">
            <h1 className={`${isDarkMode ? 'text-slate-300' : 'text-slate-900'} font-sans text-[clamp(2.5rem,7vw,6.5rem)] xl:text-[min(5.6vw,6.5rem)] leading-[1.05] flex flex-row xl:flex-col items-center justify-center gap-4 xl:gap-0`}>
              <span>DevlUp</span>
              <span>Labs</span>
            </h1>
          </div>
          {/* On laptop-sized screens the glowing ring passes behind this text, so it keeps its own backing */}
          <div ref={rightTextRef} className={`${isDarkMode ? 'text-slate-200 xl:max-[1600px]:bg-slate-900/80 xl:max-[1600px]:border-white/10' : 'text-slate-900 xl:max-[1600px]:bg-white/85 xl:max-[1600px]:border-white/60'} max-w-[480px] xl:max-w-[340px] self-center text-center xl:max-[1600px]:max-w-[372px] xl:max-[1600px]:rounded-2xl xl:max-[1600px]:border xl:max-[1600px]:p-4`}>
            <p className={`font-inter text-base leading-[1.75]`}>
              DevlUp Labs is a thriving student-led open source community at IIT Jodhpur. We believe in sharing of ideas and upskilling by collaboration through meaningful projects. Our focus is to deliver results with the
              highest of standards. With the aim to build an open source community through proper guidance and by encouraging self learning, the development of technology and innovation through various sessions, workshops and webinars.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3 pointer-events-auto">
              <Cta href={PROJECTS_URL}>Explore projects</Cta>
              <Cta href={GITHUB_URL} variant="secondary">GitHub</Cta>
            </div>
          </div>
        </div>
      </div>

      <div ref={attachDetail} className={`flex flex-col items-start gap-5 md:gap-6 mt-[max(6.5rem,7.5vw)] mx-3 p-4 md:mx-5 md:p-0 md:ml-[max(1.5rem,2.5vw)] max-w-[34rem] md:max-w-[min(55vw,40rem)] xl:max-w-[40vw] max-md:rounded-2xl ${isDarkMode ? 'max-md:bg-slate-900/70' : 'max-md:bg-white/75'}`}>
        <section ref={block1Ref}>
          <h2 className={`${isDarkMode ? 'text-white' : 'text-slate-900'} text-[clamp(1.8rem,3.5vw,2.8rem)] font-light leading-[1] md:leading-[1.15] m-0`}>Learning Driven Endeavour</h2>
          <p className={`${isDarkMode ? 'text-white/90' : 'text-slate-800'} font-inter text-base leading-[1.5] md:leading-[1.75] mt-1 md:mt-2`}>
            A Learning Driven Endeavour is a conscious, continuous effort to pursue knowledge, skills, or personal growth
            as the primary objective. Rather than focusing solely on a final result, it prioritizes the process of
            improvement, curiosity, and adaptation.
          </p>
        </section>

        <div className={`w-full h-px bg-gradient-to-r ${isDarkMode ? 'from-white/12 via-white/4' : 'from-black/10 via-black/5'} to-transparent`} />

        <section ref={block2Ref}>
          <h2 className={`${isDarkMode ? 'text-white' : 'text-slate-900'} text-[clamp(1.8rem,3.5vw,2.8rem)] font-light leading-[1] md:leading-[1.15] m-0`}>Projects that matter to the community</h2>
          <p className={`${isDarkMode ? 'text-white/90' : 'text-slate-800'} font-inter text-base leading-[1.5] md:leading-[1.75] mt-1 md:mt-2`}>
            We at devlup labs are committed to products and projects that matter,
            projects that serve a real purpose for the community.
          </p>
        </section>

        <div className={`w-full h-px bg-gradient-to-r ${isDarkMode ? 'from-white/12 via-white/4' : 'from-black/10 via-black/5'} to-transparent`} />

        <section ref={block3Ref}>
          <h2 className={`${isDarkMode ? 'text-white' : 'text-slate-900'} text-[clamp(1.8rem,3.5vw,2.8rem)] font-light leading-[1.15] m-0`}>Self Learning</h2>

          <p className={`${isDarkMode ? 'text-white/90' : 'text-slate-800'} font-inter text-base leading-[1.5] md:leading-[1.75] mt-1 md:mt-2`}>
            At DevlUp Labs, self-learning is the core philosophy, fostering a culture where individuals take initiative to master new technologies.
            We maximize efficiency by ensuring the optimal utilization of available resources, enabling members to learn by building real-world projects.
          </p>

        </section>

        <div className={`w-full h-px bg-gradient-to-r ${isDarkMode ? 'from-white/12 via-white/4' : 'from-black/10 via-black/5'} to-transparent`} />

        <section>
          <h2 className={`${isDarkMode ? 'text-white' : 'text-slate-900'} text-[clamp(1.8rem,3.5vw,2.8rem)] font-light leading-[1.15] m-0`}>Want to build with us?</h2>
          <p className={`${isDarkMode ? 'text-white/90' : 'text-slate-800'} font-inter text-base leading-[1.5] md:leading-[1.75] mt-1 md:mt-2`}>
            Find a project that interests you, read its code on GitHub, or write to us at <a href={`mailto:${CONTACT_EMAIL}`} className="inline-block py-1 underline underline-offset-4">{CONTACT_EMAIL}</a>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Cta href={PROJECTS_URL}>Explore projects</Cta>
            <Cta href={GITHUB_URL} variant="secondary">GitHub</Cta>
          </div>
        </section>
      </div>
    </Scroll>
  )
}

function FixedOverlay({ onClose }) {
  const { isDarkMode } = useContext(ThemeContext);
  return (
    <div className="fixed inset-0 z-[100] pointer-events-none">
      {/* Faint vertical grid lines */}
      <div className="absolute inset-0 flex justify-evenly pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div key={i} className={`w-px h-full bg-gradient-to-b from-transparent ${isDarkMode ? 'via-white/4' : 'via-black/3'} to-transparent`} />
        ))}
      </div>
    </div>
  )
}

export function SciFiHUD({ onClose }) {
  const { isDarkMode } = useContext(ThemeContext);
  const reduceMotion = useReducedMotion();
  const [pages, setPages] = useState(2);
  const handleMeasure = useCallback((viewports) => {
    setPages(Math.max(2, Math.ceil(viewports * 20) / 20));
  }, []);
  return (
    <>
      <div
        className={`w-screen h-dvh overflow-hidden relative bg-cover bg-fixed bg-center`}
        style={{ backgroundImage: `url('${isDarkMode ? '/bg_dark.jpeg' : '/bg_light.jpeg'}')` }}
      >
        <Header onClose={onClose} />
        <div className="relative w-screen h-dvh overflow-hidden bg-transparent">
          <Canvas
            className="absolute inset-0 w-full h-full z-[1]"
            camera={{ position: [0, 0, 0], fov: 45 }}
            gl={{
              antialias: true,
              alpha: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.0,
            }}
          >
            {isDarkMode ? (
              <>
                <fog attach="fog" args={['#000000', 10, 22]} />
              </>
            ) : (
              <fog attach="fog" args={['#cfdcf2', 10, 22]} />
            )}

            <ScrollControls pages={pages} damping={0.1}>
              <FollowFocus />
              <SceneContent isDarkMode={isDarkMode} />
              <ScrollHTML isDarkMode={isDarkMode} onMeasure={handleMeasure} reduceMotion={reduceMotion} />
            </ScrollControls>
          </Canvas>

          <FixedOverlay onClose={onClose} />
        </div>
      </div>
    </>
  )
}