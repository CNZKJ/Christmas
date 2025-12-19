import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { AppMode } from '../types';

const TOTAL_COUNT = 2400; 
const SPHERE_COUNT = TOTAL_COUNT / 2;
const BOX_COUNT = TOTAL_COUNT / 2;

// Scale multiplier for all particles
const PARTICLE_SCALE_MULTIPLIER = 1.1;

const TEMP_OBJECT = new THREE.Object3D();
const TEMP_COLOR = new THREE.Color();

// --- High-End Palettes ---

// Lighting Colors (unchanged)
const COLOR_WARM_GOLD = '#FFD180';   
const COLOR_SOFT_ORANGE = '#FFCCBC'; 
const COLOR_CREAM = '#FFF3E0';       

// Palette: Luxury Christmas (Deep, rich, royal tones)
const GIFT_PALETTE = [
  '#8B0000', // Deep Dark Red (Velvet)
  '#1B4D3E', // Deep Emerald Green
  '#191970', // Midnight Blue
  '#4B0082', // Indigo/Purple
  '#800020', // Burgundy
  '#B8860B', // Dark Goldenrod
  '#2F4F4F', // Dark Slate Gray
];

// Palette: Premium Foils & Silks for Ribbons
const RIBBON_PALETTE = [
  '#FFD700', // Pure Gold
  '#C0C0C0', // Silver
  '#F5DEB3', // Champagne / Wheat
  '#E6C98A', // Muted Gold
];

// --- Star Component ---
const TreeStar: React.FC = () => {
    const meshRef = useRef<THREE.Mesh>(null);
    // OPTIMIZATION: Select specific state
    const mode = useStore(state => state.mode);

    // Star Geometry
    const starGeometry = useMemo(() => {
        const shape = new THREE.Shape();
        const outerRadius = 0.8;
        const innerRadius = 0.35;
        const points = 5;

        for (let i = 0; i < points * 2; i++) {
            const r = (i % 2 === 0) ? outerRadius : innerRadius;
            const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2; 
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();

        const extrudeSettings = {
            steps: 1,
            depth: 0.2,
            bevelEnabled: true,
            bevelThickness: 0.1,
            bevelSize: 0.05,
            bevelSegments: 2
        };

        return new THREE.ExtrudeGeometry(shape, extrudeSettings);
    }, []);

    const treePos = new THREE.Vector3(0, 7.2, 0); 
    const scatterPos = useMemo(() => new THREE.Vector3(
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 15 + 5,
        (Math.random() - 0.5) * 10
    ), []);

    useFrame((state) => {
        if (!meshRef.current) return;

        const time = state.clock.getElapsedTime();
        const target = mode === AppMode.TREE ? treePos : scatterPos;
        
        meshRef.current.position.lerp(target, 0.1);

        if (mode === AppMode.TREE) {
            meshRef.current.rotation.y = time * 0.5;
            meshRef.current.rotation.z = 0;
            meshRef.current.rotation.x = 0;
        } else {
            meshRef.current.rotation.x = time * 0.2;
            meshRef.current.rotation.y = time * 0.3;
        }
    });

    return (
        <mesh ref={meshRef} geometry={starGeometry}>
            {/* Bright Warm Star */}
            <meshStandardMaterial 
                color="#FFCA28" 
                emissive="#FFAB00"
                emissiveIntensity={3.0}
                toneMapped={false}
                roughness={0.2}
                metalness={0.5}
            />
        </mesh>
    );
};

// --- Particles Component ---
export const TreeParticles: React.FC = () => {
  const sphereRef = useRef<THREE.InstancedMesh>(null);
  
  // Gift Box Refs
  const giftBodyRef = useRef<THREE.InstancedMesh>(null);
  const ribbon1Ref = useRef<THREE.InstancedMesh>(null); // Vertical wrap
  const ribbon2Ref = useRef<THREE.InstancedMesh>(null); // Horizontal wrap
  const bowKnotRef = useRef<THREE.InstancedMesh>(null); // The knot/bow on top

  // OPTIMIZATION: Select specific state
  const mode = useStore(state => state.mode);

  const { meta, colors, ribbonColors } = useMemo(() => {
    const metaData = [];
    const colorArray = new Float32Array(TOTAL_COUNT * 3); // Covers both spheres and boxes
    const ribbonColorArray = new Float32Array(BOX_COUNT * 3); // Specific for ribbons

    for (let i = 0; i < TOTAL_COUNT; i++) {
      // 1. Geometry Calculation
      const t = Math.random();
      const height = t * 13 - 6.5; 
      const normH = (height + 6.5) / 13;
      
      const maxR = 4.8 * (1 - normH) + 0.1; 
      
      // Use sqrt(random) to fill volume evenly
      const distRatio = Math.sqrt(Math.random()); 
      const r = maxR * distRatio;

      const angle = Math.random() * Math.PI * 2;
      const tx = Math.cos(angle) * r;
      const ty = height;
      const tz = Math.sin(angle) * r;

      // Scatter Position: Random spherical explosion
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const scatterRadius = 10 + Math.random() * 25; 
      const sx = scatterRadius * Math.sin(phi) * Math.cos(theta);
      const sy = scatterRadius * Math.sin(phi) * Math.sin(theta);
      const sz = scatterRadius * Math.cos(phi);

      const baseScale = Math.random() * 0.4 + 0.3;

      metaData.push({
        tree: new THREE.Vector3(tx, ty, tz),
        scatter: new THREE.Vector3(sx, sy, sz),
        current: new THREE.Vector3(sx, sy, sz),
        speed: Math.random() * 0.4 + 0.2, 
        phase: Math.random() * Math.PI * 2,
        baseScale,
        rotationSpeed: {
            x: (Math.random() - 0.5) * 2,
            y: (Math.random() - 0.5) * 2
        }
      });

      // 2. Color Allocation logic
      if (i < SPHERE_COUNT) {
          // Sphere Colors
          const rand = Math.random();
          if (rand < 0.60) {
              TEMP_COLOR.set(COLOR_WARM_GOLD);
          } else if (rand < 0.90) {
              TEMP_COLOR.set(COLOR_CREAM);
          } else {
              TEMP_COLOR.set(COLOR_SOFT_ORANGE);
          }
          colorArray[i * 3] = TEMP_COLOR.r;
          colorArray[i * 3 + 1] = TEMP_COLOR.g;
          colorArray[i * 3 + 2] = TEMP_COLOR.b;
      } else {
          // Box (Gift) Colors
          const giftHex = GIFT_PALETTE[Math.floor(Math.random() * GIFT_PALETTE.length)];
          TEMP_COLOR.set(giftHex);
          colorArray[i * 3] = TEMP_COLOR.r;
          colorArray[i * 3 + 1] = TEMP_COLOR.g;
          colorArray[i * 3 + 2] = TEMP_COLOR.b;

          // Ribbon Colors
          const ribbonIdx = i - SPHERE_COUNT;
          const ribbonHex = RIBBON_PALETTE[Math.floor(Math.random() * RIBBON_PALETTE.length)];
          TEMP_COLOR.set(ribbonHex);
          ribbonColorArray[ribbonIdx * 3] = TEMP_COLOR.r;
          ribbonColorArray[ribbonIdx * 3 + 1] = TEMP_COLOR.g;
          ribbonColorArray[ribbonIdx * 3 + 2] = TEMP_COLOR.b;
      }
    }

    return { meta: metaData, colors: colorArray, ribbonColors: ribbonColorArray };
  }, []);

  // Pre-calculate Bow Geometry with Offset
  // By translating the geometry itself, we can use the same matrix as the box body
  // without needing expensive matrix multiplications in the loop.
  const bowGeometry = useMemo(() => {
      const geo = new THREE.DodecahedronGeometry(0.08); // Looks like a crumpled knot
      geo.translate(0, 0.16, 0); // Sit exactly on top of the box (0.25 height / 2 + radius)
      return geo;
  }, []);

  useEffect(() => {
    if (sphereRef.current && giftBodyRef.current && ribbon1Ref.current && ribbon2Ref.current && bowKnotRef.current) {
        // Set Sphere Colors
        for (let i = 0; i < SPHERE_COUNT; i++) {
            TEMP_COLOR.setRGB(colors[i*3], colors[i*3+1], colors[i*3+2]);
            sphereRef.current.setColorAt(i, TEMP_COLOR);
        }
        sphereRef.current.instanceColor!.needsUpdate = true;

        // Set Box (Gift) Colors
        for (let i = 0; i < BOX_COUNT; i++) {
            const globalIdx = i + SPHERE_COUNT;
            
            // Set Body Color
            TEMP_COLOR.setRGB(colors[globalIdx*3], colors[globalIdx*3+1], colors[globalIdx*3+2]);
            giftBodyRef.current.setColorAt(i, TEMP_COLOR);

            // Set Ribbon & Bow Color
            TEMP_COLOR.setRGB(ribbonColors[i*3], ribbonColors[i*3+1], ribbonColors[i*3+2]);
            ribbon1Ref.current.setColorAt(i, TEMP_COLOR);
            ribbon2Ref.current.setColorAt(i, TEMP_COLOR);
            bowKnotRef.current.setColorAt(i, TEMP_COLOR);
        }
        giftBodyRef.current.instanceColor!.needsUpdate = true;
        ribbon1Ref.current.instanceColor!.needsUpdate = true;
        ribbon2Ref.current.instanceColor!.needsUpdate = true;
        bowKnotRef.current.instanceColor!.needsUpdate = true;
    }
  }, [colors, ribbonColors]);

  useFrame((state) => {
    if (!sphereRef.current || !giftBodyRef.current) return;
    
    const time = state.clock.getElapsedTime();
    const lerpSpeed = 0.15; 

    for (let i = 0; i < TOTAL_COUNT; i++) {
      const p = meta[i];
      const target = mode === AppMode.TREE ? p.tree : p.scatter;

      const noiseAmp = mode === AppMode.TREE ? 0.05 : 0.25;
      const nx = Math.sin(time * p.speed + p.phase) * noiseAmp;
      const ny = Math.cos(time * p.speed * 0.8 + p.phase) * noiseAmp;
      const nz = Math.sin(time * p.speed * 1.2 + p.phase) * noiseAmp;

      p.current.lerp(target, lerpSpeed);

      TEMP_OBJECT.position.set(
          p.current.x + nx, 
          p.current.y + ny, 
          p.current.z + nz
      );

      // Spheres pulse slowly
      const isSphere = i < SPHERE_COUNT;
      const pulseSpeed = isSphere ? 2 : 1;
      const pulseAmp = isSphere ? 0.15 : 0.02;
      
      const pulse = 1 + Math.sin(time * pulseSpeed + p.phase) * pulseAmp;
      const s = p.baseScale * pulse;
      
      let finalScale = isSphere ? s * 0.7 : s; 
      finalScale *= PARTICLE_SCALE_MULTIPLIER;

      TEMP_OBJECT.scale.set(finalScale, finalScale, finalScale);
      TEMP_OBJECT.rotation.x = time * p.rotationSpeed.x;
      TEMP_OBJECT.rotation.y = time * p.rotationSpeed.y;

      TEMP_OBJECT.updateMatrix();

      if (isSphere) {
          sphereRef.current.setMatrixAt(i, TEMP_OBJECT.matrix);
      } else {
          const boxIdx = i - SPHERE_COUNT;
          // Apply same matrix to all parts of the gift
          // The bow geometry is pre-translated, so it sits on top naturally
          giftBodyRef.current.setMatrixAt(boxIdx, TEMP_OBJECT.matrix);
          ribbon1Ref.current.setMatrixAt(boxIdx, TEMP_OBJECT.matrix);
          ribbon2Ref.current.setMatrixAt(boxIdx, TEMP_OBJECT.matrix);
          bowKnotRef.current!.setMatrixAt(boxIdx, TEMP_OBJECT.matrix);
      }
    }

    sphereRef.current.instanceMatrix.needsUpdate = true;
    
    giftBodyRef.current.instanceMatrix.needsUpdate = true;
    ribbon1Ref.current!.instanceMatrix.needsUpdate = true;
    ribbon2Ref.current!.instanceMatrix.needsUpdate = true;
    bowKnotRef.current!.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
        {/* Star at the top */}
        <TreeStar />

        {/* 
            Group 1: SPHERES (Ornaments)
        */}
        <instancedMesh ref={sphereRef} args={[undefined, undefined, SPHERE_COUNT]}>
            <sphereGeometry args={[0.2, 16, 16]} />
            <meshStandardMaterial 
                color={COLOR_WARM_GOLD}
                emissive={COLOR_WARM_GOLD}
                emissiveIntensity={2.5} 
                toneMapped={false} 
                roughness={0.9} 
                metalness={0.0}
            />
        </instancedMesh>

        {/* 
            Group 2: HIGH-END GIFT BOXES 
            Composed of 4 parts: Body + Ribbon A + Ribbon B + Bow Knot
        */}
        
        {/* Gift Body: Glossy Paper Texture */}
        <instancedMesh ref={giftBodyRef} args={[undefined, undefined, BOX_COUNT]}>
            <boxGeometry args={[0.25, 0.25, 0.25]} /> 
            <meshStandardMaterial 
                metalness={0.1} 
                roughness={0.3} // Semi-gloss paper
                envMapIntensity={1.2}
            />
        </instancedMesh>

        {/* Ribbon A (Wraps around YZ plane) - Satin finish */}
        <instancedMesh ref={ribbon1Ref} args={[undefined, undefined, BOX_COUNT]}>
            <boxGeometry args={[0.06, 0.255, 0.255]} /> 
            <meshStandardMaterial 
                metalness={0.6} // Metallic/Silk look
                roughness={0.15} 
                envMapIntensity={1.5}
            />
        </instancedMesh>

        {/* Ribbon B (Wraps around XY plane) - Satin finish */}
        <instancedMesh ref={ribbon2Ref} args={[undefined, undefined, BOX_COUNT]}>
            <boxGeometry args={[0.255, 0.255, 0.06]} /> 
            <meshStandardMaterial 
                metalness={0.6} 
                roughness={0.15} 
                envMapIntensity={1.5}
            />
        </instancedMesh>

        {/* Bow Knot (Top) - Satin finish */}
        <instancedMesh ref={bowKnotRef} args={[undefined, undefined, BOX_COUNT]} geometry={bowGeometry}>
            <meshStandardMaterial 
                metalness={0.6} 
                roughness={0.15} 
                envMapIntensity={1.5}
            />
        </instancedMesh>
    </group>
  );
};