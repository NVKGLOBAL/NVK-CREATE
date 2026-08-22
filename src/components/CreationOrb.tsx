import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

interface CreationOrbProps {
  isGenerating: boolean;
  progress: number;
}

export default function CreationOrb({ isGenerating, progress }: CreationOrbProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<any>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
    }

    if (materialRef.current) {
      if (isGenerating) {
        materialRef.current.distort = THREE.MathUtils.lerp(materialRef.current.distort, 0.6 + (progress / 100) * 0.4, 0.05);
        materialRef.current.speed = THREE.MathUtils.lerp(materialRef.current.speed, 5, 0.05);
        
        // Pulse color intensity based on progress
        const intensity = 1 + Math.sin(state.clock.getElapsedTime() * 10) * 0.5;
        materialRef.current.color.setHSL(0.6, 1, 0.5 * intensity);
      } else {
        materialRef.current.distort = THREE.MathUtils.lerp(materialRef.current.distort, 0.3, 0.05);
        materialRef.current.speed = THREE.MathUtils.lerp(materialRef.current.speed, 1, 0.05);
        materialRef.current.color.setHSL(0.6, 0.8, 0.2); // Idle dark blue/purple
      }
    }
  });

  return (
    <group>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 10]} intensity={1} color="#4fc3f7" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#000000" />
      
      <Sphere ref={meshRef} args={[1.5, 64, 64]}>
        <MeshDistortMaterial
          ref={materialRef}
          color="#1a1a2e"
          envMapIntensity={1}
          clearcoat={1}
          clearcoatRoughness={0.1}
          metalness={0.9}
          roughness={0.1}
          distort={0.3}
          speed={1}
        />
      </Sphere>
      
      {/* Outer subtle glow ring */}
      {isGenerating && (
         <mesh rotation={[Math.PI / 2, 0, 0]}>
           <torusGeometry args={[2, 0.02, 16, 100]} />
           <meshBasicMaterial color="#4fc3f7" transparent opacity={0.5} />
         </mesh>
      )}
    </group>
  );
}
