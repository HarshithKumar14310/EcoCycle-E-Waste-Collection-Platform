import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

/**
 * 3D Storytelling Rig controlled smoothly by `progressRef.current` (0 -> 1 across 4 stages):
 * 0.00 - 0.25 : Stage 1 — Discarded Electronics (tilted damaged smartphone floating)
 * 0.25 - 0.50 : Stage 2 — Collection (device centers into intake collector ring)
 * 0.50 - 0.75 : Stage 3 — Dismantling & Recycling (3D exploded view of glass, chassis, battery, PCB, copper)
 * 0.75 - 1.00 : Stage 4 — A Greener Future (materials converge into green recycling emblem & clean core)
 */
function JourneyDeviceRig({ progressRef }) {
  const rootRef = useRef(null);
  const screenRef = useRef(null);
  const chassisRef = useRef(null);
  const batteryRef = useRef(null);
  const pcbRef = useRef(null);
  const copperRef = useRef(null);
  const collectorRingRef = useRef(null);
  const futureEmblemRef = useRef(null);

  useFrame((state, delta) => {
    const p = THREE.MathUtils.clamp(progressRef.current || 0, 0, 1);

    // Explosion factor peaks in Stage 3 (around p = 0.62)
    const explode =
      p < 0.35
        ? 0
        : p < 0.65
        ? THREE.MathUtils.smoothstep(p, 0.35, 0.62)
        : 1 - THREE.MathUtils.smoothstep(p, 0.68, 0.9);

    // Collection ring visibility in Stage 2
    const ringScale =
      p > 0.18 && p < 0.58
        ? Math.sin(THREE.MathUtils.clamp((p - 0.18) / 0.4, 0, 1) * Math.PI) * 1.15
        : 0.001;

    // Future emblem scale in Stage 4
    const emblemScale = THREE.MathUtils.smoothstep(p, 0.72, 0.92);
    const deviceOpacityScale = 1 - THREE.MathUtils.smoothstep(p, 0.78, 0.95) * 0.85;

    if (rootRef.current) {
      const targetRotY = p * Math.PI * 1.6 + Math.sin(state.clock.elapsedTime * 0.5) * 0.12;
      const targetRotX = (1 - p) * 0.35 - explode * 0.2;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, delta * 5);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, delta * 5);
      rootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(rootRef.current.scale.x, deviceOpacityScale, delta * 6)
      );
    }

    // Exploded view offsets
    if (screenRef.current) {
      screenRef.current.position.z = THREE.MathUtils.lerp(screenRef.current.position.z, 0.08 + explode * 1.2, delta * 6);
      screenRef.current.position.y = THREE.MathUtils.lerp(screenRef.current.position.y, explode * 0.25, delta * 6);
    }
    if (pcbRef.current) {
      pcbRef.current.position.z = THREE.MathUtils.lerp(pcbRef.current.position.z, 0.01 + explode * 0.35, delta * 6);
      pcbRef.current.position.x = THREE.MathUtils.lerp(pcbRef.current.position.x, -explode * 0.65, delta * 6);
    }
    if (batteryRef.current) {
      batteryRef.current.position.z = THREE.MathUtils.lerp(batteryRef.current.position.z, -0.01 - explode * 0.3, delta * 6);
      batteryRef.current.position.x = THREE.MathUtils.lerp(batteryRef.current.position.x, explode * 0.7, delta * 6);
    }
    if (copperRef.current) {
      copperRef.current.position.y = THREE.MathUtils.lerp(copperRef.current.position.y, -0.35 - explode * 0.6, delta * 6);
      copperRef.current.position.z = THREE.MathUtils.lerp(copperRef.current.position.z, explode * 0.5, delta * 6);
    }
    if (chassisRef.current) {
      chassisRef.current.position.z = THREE.MathUtils.lerp(chassisRef.current.position.z, -0.07 - explode * 1.1, delta * 6);
    }

    if (collectorRingRef.current) {
      collectorRingRef.current.scale.setScalar(
        THREE.MathUtils.lerp(collectorRingRef.current.scale.x, ringScale, delta * 6)
      );
      collectorRingRef.current.rotation.z += delta * 0.7;
    }

    if (futureEmblemRef.current) {
      futureEmblemRef.current.scale.setScalar(
        THREE.MathUtils.lerp(futureEmblemRef.current.scale.x, Math.max(0.001, emblemScale), delta * 5)
      );
      futureEmblemRef.current.rotation.y += delta * 0.6;
    }
  });

  return (
    <group>
      <group ref={rootRef}>
        {/* Back Aluminum Chassis */}
        <group ref={chassisRef}>
          <RoundedBox args={[1.28, 2.5, 0.12]} radius={0.14} smoothness={4}>
            <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.25} />
          </RoundedBox>
        </group>

        {/* Internal Lithium Battery Cell */}
        <group ref={batteryRef}>
          <RoundedBox args={[0.52, 1.25, 0.08]} radius={0.04} smoothness={2}>
            <meshStandardMaterial
              color="#16A34A"
              emissive="#16A34A"
              emissiveIntensity={0.25}
              metalness={0.65}
              roughness={0.28}
            />
          </RoundedBox>
        </group>

        {/* Internal Printed Circuit Board */}
        <group ref={pcbRef}>
          <RoundedBox args={[0.48, 1.55, 0.06]} radius={0.03} smoothness={2}>
            <meshStandardMaterial color="#10291D" metalness={0.4} roughness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.2, 0.04]}>
            <boxGeometry args={[0.24, 0.24, 0.03]} />
            <meshStandardMaterial color="#B6F36B" emissive="#B6F36B" emissiveIntensity={0.35} metalness={0.8} />
          </mesh>
        </group>

        {/* Copper Induction Coil */}
        <group ref={copperRef} position={[0, -0.35, 0]}>
          <mesh>
            <torusGeometry args={[0.28, 0.055, 16, 36]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>

        {/* Front Glass Screen */}
        <group ref={screenRef}>
          <RoundedBox args={[1.18, 2.38, 0.04]} radius={0.1} smoothness={3}>
            <meshStandardMaterial
              color="#07130E"
              metalness={0.3}
              roughness={0.1}
              transparent
              opacity={0.92}
            />
          </RoundedBox>
          {/* Subtle crack/diagnostic line */}
          <mesh position={[0.1, 0.2, 0.025]} rotation={[0, 0, 0.4]}>
            <planeGeometry args={[0.75, 0.02]} />
            <meshBasicMaterial color="#B6F36B" />
          </mesh>
        </group>
      </group>

      {/* Stage 2 Intake Collection Ring */}
      <group ref={collectorRingRef} scale={0.001}>
        <mesh>
          <torusGeometry args={[2.1, 0.05, 16, 64]} />
          <meshStandardMaterial color="#B6F36B" emissive="#B6F36B" emissiveIntensity={0.8} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.85, 0.03, 12, 48]} />
          <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* Stage 4 Green Future Recycling Emblem */}
      <group ref={futureEmblemRef} scale={0.001}>
        <mesh>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial
            color="#B6F36B"
            emissive="#16A34A"
            emissiveIntensity={0.7}
            wireframe
          />
        </mesh>
        <mesh>
          <torusGeometry args={[1.45, 0.09, 20, 64]} />
          <meshStandardMaterial
            color="#B6F36B"
            emissive="#B6F36B"
            emissiveIntensity={0.55}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function JourneyScene({ progressRef }) {
  return (
    <div className="h-full w-full">
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 5.4], fov: 42 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[4, 5, 5]} intensity={1.5} color="#F1F5EB" />
        <pointLight position={[-3, 2, 4]} intensity={1.5} color="#B6F36B" />
        <pointLight position={[3, -3, 2]} intensity={1.1} color="#16A34A" />
        <Suspense fallback={null}>
          <Environment resolution={128}>
            <Lightformer
              form="rect"
              intensity={2}
              color="#B6F36B"
              position={[0, 4, -2]}
              scale={[6, 2, 1]}
              rotation={[Math.PI / 2, 0, 0]}
            />
          </Environment>
          <JourneyDeviceRig progressRef={progressRef} />
        </Suspense>
      </Canvas>
    </div>
  );
}
