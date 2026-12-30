import React, { Component, Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

function FloatingSmartphone({ position = [-2.2, 0.4, 0.4], rotation = [0.25, 0.5, -0.18] }) {
  return (
    <Float speed={1.6} rotationIntensity={0.35} floatIntensity={0.55}>
      <group position={position} rotation={rotation}>
        {/* Chassis */}
        <RoundedBox args={[0.92, 1.85, 0.1]} radius={0.1} smoothness={4}>
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.22} />
        </RoundedBox>
        {/* Glass Display */}
        <RoundedBox args={[0.82, 1.72, 0.02]} radius={0.07} smoothness={3} position={[0, 0, 0.05]}>
          <meshStandardMaterial
            color="#07130E"
            metalness={0.3}
            roughness={0.1}
            emissive="#10291D"
            emissiveIntensity={0.6}
          />
        </RoundedBox>
        {/* Glowing Lime UI Accent Bar */}
        <mesh position={[0, 0.35, 0.064]}>
          <planeGeometry args={[0.56, 0.12]} />
          <meshBasicMaterial color="#B6F36B" transparent opacity={0.9} />
        </mesh>
        <mesh position={[-0.1, 0.1, 0.064]}>
          <planeGeometry args={[0.36, 0.06]} />
          <meshBasicMaterial color="#16A34A" transparent opacity={0.8} />
        </mesh>
        <mesh position={[0, -0.35, 0.064]}>
          <ringGeometry args={[0.14, 0.19, 32]} />
          <meshBasicMaterial color="#B6F36B" />
        </mesh>
      </group>
    </Float>
  );
}

function FloatingLaptop({ position = [1.85, -0.25, 0.2], rotation = [0.2, -0.55, 0.12] }) {
  return (
    <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.5}>
      <group position={position} rotation={rotation}>
        {/* Base */}
        <RoundedBox args={[2.1, 0.09, 1.45]} radius={0.04} smoothness={3} position={[0, -0.35, 0.35]}>
          <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.25} />
        </RoundedBox>
        {/* Keyboard Recess */}
        <mesh position={[0, -0.3, 0.25]}>
          <boxGeometry args={[1.75, 0.02, 0.72]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        {/* Trackpad */}
        <mesh position={[0, -0.3, 0.78]}>
          <boxGeometry args={[0.62, 0.02, 0.38]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Screen Lid */}
        <group position={[0, 0.32, -0.32]} rotation={[-0.22, 0, 0]}>
          <RoundedBox args={[2.1, 1.32, 0.07]} radius={0.04} smoothness={3}>
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0, 0.038]}>
            <planeGeometry args={[1.94, 1.16]} />
            <meshStandardMaterial
              color="#07130E"
              emissive="#10291D"
              emissiveIntensity={0.9}
              roughness={0.15}
            />
          </mesh>
          <mesh position={[0, 0, 0.042]}>
            <ringGeometry args={[0.26, 0.32, 48]} />
            <meshBasicMaterial color="#B6F36B" />
          </mesh>
        </group>
      </group>
    </Float>
  );
}

function FloatingCircuitBoard({ position = [0.2, 1.35, -0.6], rotation = [0.45, 0.25, 0.3] }) {
  return (
    <Float speed={1.8} rotationIntensity={0.45} floatIntensity={0.6}>
      <group position={position} rotation={rotation}>
        {/* Fiberglass PCB */}
        <RoundedBox args={[1.7, 1.15, 0.07]} radius={0.03} smoothness={2}>
          <meshStandardMaterial color="#10291D" metalness={0.3} roughness={0.45} />
        </RoundedBox>
        {/* Central Silicon Processor */}
        <RoundedBox args={[0.46, 0.46, 0.08]} radius={0.02} smoothness={2} position={[0, 0, 0.05]}>
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.15} />
        </RoundedBox>
        {/* Gold PCB Traces */}
        <mesh position={[-0.45, 0.25, 0.04]}>
          <boxGeometry args={[0.45, 0.04, 0.015]} />
          <meshStandardMaterial color="#B6F36B" emissive="#B6F36B" emissiveIntensity={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0.45, -0.25, 0.04]}>
          <boxGeometry args={[0.45, 0.04, 0.015]} />
          <meshStandardMaterial color="#B6F36B" emissive="#B6F36B" emissiveIntensity={0.35} metalness={0.8} />
        </mesh>
        {/* Capacitors */}
        <mesh position={[-0.55, -0.3, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.14, 16]} />
          <meshStandardMaterial color="#16A34A" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0.55, 0.28, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.14, 16]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </Float>
  );
}

function RecyclingHalo({ position = [0, 0.05, -1.35] }) {
  const ringRef = useRef(null);
  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.28;
    }
  });

  return (
    <group position={position}>
      <group ref={ringRef}>
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle, idx) => (
          <group key={idx} rotation={[0, 0, angle]}>
            <mesh position={[0, 1.55, 0]}>
              <boxGeometry args={[1.15, 0.18, 0.14]} />
              <meshStandardMaterial
                color={idx === 0 ? '#B6F36B' : '#16A34A'}
                emissive={idx === 0 ? '#B6F36B' : '#16A34A'}
                emissiveIntensity={0.4}
                metalness={0.5}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0.68, 1.55, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.2, 0.34, 4]} />
              <meshStandardMaterial
                color="#B6F36B"
                emissive="#B6F36B"
                emissiveIntensity={0.5}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function ElectronicComponents() {
  return (
    <>
      {/* Lithium Battery Cell */}
      <Float speed={2.1} rotationIntensity={0.5} floatIntensity={0.7}>
        <group position={[-1.05, -1.25, 0.7]} rotation={[0.4, 0.2, 0.8]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.16, 0.62, 24]} />
            <meshStandardMaterial color="#16A34A" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.33, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
            <meshStandardMaterial color="#B6F36B" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </Float>

      {/* Copper Recovery Torus */}
      <Float speed={1.5} rotationIntensity={0.6} floatIntensity={0.5}>
        <mesh position={[2.4, 1.15, -0.4]} rotation={[0.6, 0.4, 0]}>
          <torusGeometry args={[0.26, 0.08, 16, 36]} />
          <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
        </mesh>
      </Float>
    </>
  );
}

function AmbientParticles({ count = 90 }) {
  const pointsRef = useRef(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 11;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.03;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color="#B6F36B" size={0.045} transparent opacity={0.65} sizeAttenuation />
    </points>
  );
}

function SceneRig({ scrollProgressRef }) {
  const groupRef = useRef(null);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const progress = scrollProgressRef?.current || 0;
    const targetRotY = state.pointer.x * 0.25 + progress * 0.65;
    const targetRotX = -state.pointer.y * 0.16 + progress * 0.2;
    const targetY = -progress * 1.4;
    const targetScale = Math.max(0.72, 1 - progress * 0.28);

    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, delta * 3);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, delta * 3);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 4);
    groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, delta * 4));
  });

  return (
    <group ref={groupRef} position={[1.1, 0, 0]}>
      <RecyclingHalo />
      <FloatingSmartphone />
      <FloatingLaptop />
      <FloatingCircuitBoard />
      <ElectronicComponents />
      <AmbientParticles />
    </group>
  );
}

export default function HeroScene({ scrollProgressRef }) {
  return (
    <WebGLErrorBoundary
      fallback={
        <div className="absolute inset-0 bg-gradient-to-br from-[#07130E] via-[#10291D] to-[#07130E]" />
      }
    >
      <div className="pointer-events-none absolute inset-0 h-full w-full">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.2, 6.2], fov: 44 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.55} />
          <directionalLight position={[5, 6, 5]} intensity={1.4} color="#F1F5EB" />
          <pointLight position={[-4, 2, 3]} intensity={1.6} color="#B6F36B" distance={14} />
          <pointLight position={[3, -3, 2]} intensity={1.2} color="#16A34A" distance={12} />

          <Suspense fallback={null}>
            <Environment resolution={128}>
              <Lightformer
                form="rect"
                intensity={2.2}
                color="#B6F36B"
                position={[0, 5, -3]}
                scale={[8, 2, 1]}
                rotation={[Math.PI / 2, 0, 0]}
              />
              <Lightformer
                form="circle"
                intensity={1.5}
                color="#F1F5EB"
                position={[-5, 2, 2]}
                scale={3}
              />
            </Environment>
            <SceneRig scrollProgressRef={scrollProgressRef} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
