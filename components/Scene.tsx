import React, { useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { Stars, Sparkles, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { TreeParticles } from './TreeParticles';
import { FloatingPhotos } from './FloatingPhotos';
import { useStore } from '../store';
import { AppMode, GestureType } from '../types';

const CameraController: React.FC = () => {
  const { camera } = useThree();
  // REMOVED: const { mode, handPosition } = useStore();
  // We now access state imperatively in useFrame to prevent re-rendering this component every frame.
  
  useFrame((state, delta) => {
    // Imperative state access
    const { mode, handPosition } = useStore.getState();

    let targetPos = new THREE.Vector3();
    let lookAtPos = new THREE.Vector3(0, 0, 0);
    
    if (mode === AppMode.TREE) {
       const t = state.clock.getElapsedTime() * 0.1;
       // Increased Z distance from 14 to 22 to fit the full tree height (13 units + star)
       targetPos.set(Math.sin(t) * 22, 0, Math.cos(t) * 22);
       
    } else if (mode === AppMode.SCATTERED) {
       const maxAzimuth = Math.PI / 2;
       const azimuth = -handPosition.x * maxAzimuth; 
       const elevation = handPosition.y * 6; 
       const radius = 22; // Keep consistent radius
       
       targetPos.x = Math.sin(azimuth) * radius;
       targetPos.y = elevation;
       targetPos.z = Math.cos(azimuth) * radius;

    } else if (mode === AppMode.ZOOM) {
        // Move back to Z=20 to give the photo space to float in front
        // while still seeing the tree in the background.
        targetPos.set(0, 0, 20); 
        lookAtPos.set(0, 0, 0);
    }

    camera.position.lerp(targetPos, 0.05);
    camera.lookAt(lookAtPos);
  });

  return null;
};

const HandCursor = () => {
    // REMOVED: const { handPosition, mode } = useStore();
    const cursorRef = useRef<THREE.Mesh>(null);
    const { viewport } = useThree();

    useFrame(() => {
        // Imperative state access
        const { mode, handPosition } = useStore.getState();

        if (cursorRef.current) {
            if (mode !== AppMode.TREE) {
                cursorRef.current.visible = true;
                const x = (handPosition.x * viewport.width) / 2;
                const y = (handPosition.y * viewport.height) / 2;
                cursorRef.current.position.set(x, y, 8); 
            } else {
                cursorRef.current.visible = false;
            }
        }
    });

    return (
        <mesh ref={cursorRef}>
            <ringGeometry args={[0.1, 0.12, 32]} />
            <meshBasicMaterial color="#E6C98A" transparent opacity={0.8} depthTest={false} />
        </mesh>
    );
};

export const Scene: React.FC = () => {
  return (
    <div className="absolute inset-0 z-0 bg-[#020100]">
      <Canvas 
        dpr={[1, 2]} 
        gl={{ 
            antialias: true, 
            toneMapping: THREE.ACESFilmicToneMapping, 
            toneMappingExposure: 0.8
        }}
        // Initial camera position moved back to 22 to ensure tree fits vertically
        camera={{ position: [0, 0, 22], fov: 45 }}
      >
        <CameraController />
        
        <Environment preset="city" />
        
        {/* Ambient Light: Warm but dim to let emissions pop */}
        <ambientLight intensity={0.5} color="#4A3B2A" />
        
        {/* Key Lights: Warm Daylight (Sunlight-ish) */}
        <pointLight position={[0, 10, 10]} intensity={1.5} color="#FFC085" />
        <pointLight position={[0, -10, 10]} intensity={1.0} color="#FFDAB9" />
        <pointLight position={[10, 0, -10]} intensity={1.0} color="#FFB347" />
        
        {/* Rim light for the green boxes */}
        <spotLight position={[0, 20, 0]} angle={0.5} penumbra={0.5} intensity={1.5} color="#FFF5E1" />

        <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
        <Sparkles count={80} scale={20} size={3} speed={0.2} opacity={0.3} color="#FFC085" />

        <group position={[0, -1, 0]}>
           {/* Shifted entire group down slightly to give more headroom for the Star */}
           <TreeParticles />
           <FloatingPhotos />
        </group>

        <HandCursor />

        <EffectComposer enableNormalPass={false}>
           {/* Bloom tuned for Warm Daylight glow - Softer radius for "Soft Edges" */}
           <Bloom 
             luminanceThreshold={1.0} 
             mipmapBlur 
             intensity={1.5} 
             radius={0.8} 
           />
           <Vignette eskil={false} offset={0.1} darkness={1.1} />
        </EffectComposer>
      </Canvas>
    </div>
  );
};