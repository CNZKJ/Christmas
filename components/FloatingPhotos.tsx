import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { AppMode, GestureType } from '../types';
import { Image as DreiImage } from '@react-three/drei';

interface PhotoPlaneProps {
    id: string;
    url: string;
    index: number;
    total: number;
    aspectRatio: number;
}

// --- High-End Materials ---

// 1. Luxury Gold Frame
const GOLD_FRAME_MAT = new THREE.MeshStandardMaterial({
    color: '#FFD700', // Gold
    roughness: 0.25,
    metalness: 1.0,   // Full metal
    envMapIntensity: 1.5
});

// 2. Gold Fillet (Inner trim)
const GOLD_FILLET_MAT = new THREE.MeshStandardMaterial({
    color: '#F0E68C', // Khaki/Light Gold
    roughness: 0.2,
    metalness: 1.0,
    envMapIntensity: 2.0
});

// 3. Museum Mat Board
const MUSEUM_MAT_MAT = new THREE.MeshStandardMaterial({
    color: '#FFFAF0', // Floral White
    roughness: 0.9,   // Paper texture
    metalness: 0.0,
});

// 4. Backing Board
const BACKING_MAT = new THREE.MeshStandardMaterial({
    color: '#1a1a1a',
    roughness: 0.8,
});

// 5. Museum Glass
const GLASS_MAT = new THREE.MeshPhysicalMaterial({
    roughness: 0.0,
    metalness: 0.0,
    transmission: 0.98,
    thickness: 0.02,
    ior: 1.5,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.15,
    depthWrite: false
});


// --- Geometries ---

const createFrameShape = (outerW: number, outerH: number, innerW: number, innerH: number) => {
    const shape = new THREE.Shape();
    
    // Outer Rectangle
    shape.moveTo(-outerW/2, -outerH/2);
    shape.lineTo(outerW/2, -outerH/2);
    shape.lineTo(outerW/2, outerH/2);
    shape.lineTo(-outerW/2, outerH/2);
    shape.closePath();

    // Inner Hole
    const hole = new THREE.Path();
    hole.moveTo(-innerW/2, -innerH/2);
    hole.lineTo(innerW/2, -innerH/2);
    hole.lineTo(innerW/2, innerH/2);
    hole.lineTo(-innerW/2, innerH/2);
    hole.closePath();
    shape.holes.push(hole);

    return shape;
};

const PhotoPlane: React.FC<PhotoPlaneProps> = ({ id, url, index, total, aspectRatio }) => {
    const groupRef = useRef<THREE.Group>(null);
    // OPTIMIZATION: Select specific state
    const mode = useStore(state => state.mode);
    const selectedPhotoId = useStore(state => state.selectedPhotoId);

    const { camera, viewport } = useThree();
    const [texture, setTexture] = useState<THREE.Texture | null>(null);

    // Load texture manually to ensure it exists before rendering the plane
    useEffect(() => {
        const loader = new THREE.TextureLoader();
        loader.load(url, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            setTexture(tex);
        });
    }, [url]);

    // Dimensions
    const photoWidth = aspectRatio;
    const photoHeight = 1;
    
    const matPadding = 0.2; 
    const matWidth = photoWidth + matPadding * 2;
    const matHeight = photoHeight + matPadding * 2;

    const frameThickness = 0.1;
    const frameWidth = matWidth + frameThickness * 2;
    const frameHeight = matHeight + frameThickness * 2;

    // Memoize Geometries
    const geometries = useMemo(() => {
        // 1. Outer Frame
        const frameShape = createFrameShape(frameWidth, frameHeight, matWidth, matHeight);
        const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
            steps: 1,
            depth: 0.05,
            bevelEnabled: true,
            bevelThickness: 0.03,
            bevelSize: 0.03,
            bevelSegments: 4,
        });
        frameGeo.center(); 

        // 2. Fillet (Inner Gold Trim)
        const filletShape = createFrameShape(photoWidth + 0.04, photoHeight + 0.04, photoWidth - 0.01, photoHeight - 0.01);
        const filletGeo = new THREE.ExtrudeGeometry(filletShape, {
            steps: 1,
            depth: 0.02,
            bevelEnabled: true,
            bevelThickness: 0.005,
            bevelSize: 0.005,
            bevelSegments: 2
        });
        filletGeo.center();

        // 3. Mat Board
        const matShape = createFrameShape(matWidth, matHeight, photoWidth, photoHeight);
        const matGeo = new THREE.ExtrudeGeometry(matShape, {
             steps: 1,
             depth: 0.01,
             bevelEnabled: false
        });
        matGeo.center();

        // 4. Backing
        const backingGeo = new THREE.BoxGeometry(frameWidth, frameHeight, 0.02);

        // 5. Glass
        const glassGeo = new THREE.BoxGeometry(matWidth - 0.02, matHeight - 0.02, 0.005);

        // 6. Photo Geometry
        const photoGeo = new THREE.PlaneGeometry(photoWidth, photoHeight);

        return { frameGeo, filletGeo, matGeo, backingGeo, glassGeo, photoGeo };
    }, [aspectRatio, frameWidth, frameHeight, matWidth, matHeight, photoWidth, photoHeight]);

    // Animation Logic
    const treePos = useMemo(() => {
        const t = (index / (total || 1)) * Math.PI * 8;
        const y = ((index / (total || 1)) * 10) - 5;
        const r = 4.2 * (1 - (y + 6)/14);
        return new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r);
    }, [index, total]);

    const scatterPos = useMemo(() => {
        return new THREE.Vector3(
            (Math.random() - 0.5) * 25,
            (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 10
        );
    }, []);

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        let targetPos = new THREE.Vector3();
        let targetScale = 1;
        let targetRot = new THREE.Quaternion();
        let lerpFactor = 0.1; 

        if (mode === AppMode.TREE) {
            targetPos.copy(treePos);
            const lookAtPos = new THREE.Vector3(0, treePos.y, 0);
            const dummy = new THREE.Object3D();
            dummy.position.copy(treePos);
            dummy.lookAt(lookAtPos);
            targetRot.copy(dummy.quaternion);
            targetScale = 0.7;
            
        } else if (mode === AppMode.SCATTERED) {
            targetPos.copy(scatterPos);
            targetPos.y += Math.sin(state.clock.elapsedTime + index * 0.5) * 0.02;
            targetRot.copy(camera.quaternion);
            targetScale = 1.0;
            
        } else if (mode === AppMode.ZOOM) {
            if (selectedPhotoId === id) {
                // Fixed Z position for the photo
                const targetZ = 16; 
                targetPos.set(0, 0, targetZ); 
                targetRot.set(0, 0, 0, 1); 
                lerpFactor = 0.2; 
                
                // --- 1/9th Screen Area Logic ---
                // 1/9th area = 1/3 linear dimension (width or height)
                
                const cam = camera as THREE.PerspectiveCamera;
                const distance = cam.position.z - targetZ; // usually 22 - 16 = 6
                
                // Calculate Visible Height at the photo's depth
                const vFov = (cam.fov * Math.PI) / 180;
                const visibleHeight = 2 * Math.tan(vFov / 2) * distance;
                const visibleWidth = visibleHeight * viewport.aspect;

                // We want the FRAME to occupy 1/3 of the visible dimension
                const targetHeightInUnits = visibleHeight / 3;
                const targetWidthInUnits = visibleWidth / 3;

                // Determine scale factor needed to make the frame fit this box
                const scaleY = targetHeightInUnits / frameHeight;
                const scaleX = targetWidthInUnits / frameWidth;
                
                // Use minimum to fit completely within the 1/9 area constraint
                targetScale = Math.min(scaleY, scaleX);
            } else {
                targetPos.copy(scatterPos).multiplyScalar(2); 
                targetRot.copy(camera.quaternion);
                targetScale = 0;
            }
        }

        groupRef.current.position.lerp(targetPos, lerpFactor);
        groupRef.current.quaternion.slerp(targetRot, lerpFactor);
        
        const currentScale = groupRef.current.scale.x; 
        const nextScale = THREE.MathUtils.lerp(currentScale, targetScale, lerpFactor);
        groupRef.current.scale.setScalar(nextScale);
    });

    return (
        <group ref={groupRef}>
             {/* 
                Structure (Z-Order):
                - Backing (-0.05)
                - Frame (0)
                - Photo (-0.01) [Behind Mat, In front of backing]
                - Mat (0.01) [On top of photo]
                - Fillet (0.015)
                - Glass (0.04)
             */}

             <mesh geometry={geometries.backingGeo} material={BACKING_MAT} position={[0, 0, -0.05]} />
             
             {/* The Golden Frame */}
             <mesh geometry={geometries.frameGeo} material={GOLD_FRAME_MAT} position={[0, 0, 0]} />

             {/* The Photo - MeshBasicMaterial ensures it is bright and visible */}
             {texture && (
                <mesh geometry={geometries.photoGeo} position={[0, 0, -0.01]}>
                    <meshBasicMaterial map={texture} toneMapped={false} />
                </mesh>
             )}

             <mesh geometry={geometries.matGeo} material={MUSEUM_MAT_MAT} position={[0, 0, 0.01]} />
             
             <mesh geometry={geometries.filletGeo} material={GOLD_FILLET_MAT} position={[0, 0, 0.015]} />

             <mesh geometry={geometries.glassGeo} material={GLASS_MAT} position={[0, 0, 0.04]} />
        </group>
    );
};

export const FloatingPhotos: React.FC = () => {
    // OPTIMIZATION: Select specific state to prevent re-renders on handPosition changes
    const photos = useStore(state => state.photos);
    const currentGesture = useStore(state => state.currentGesture);
    const mode = useStore(state => state.mode);
    const setSelectedPhotoId = useStore(state => state.setSelectedPhotoId);
    const setMode = useStore(state => state.setMode);
    
    const pinchHandledRef = useRef(false);

    useEffect(() => {
        if (currentGesture === GestureType.PINCH) {
            if (!pinchHandledRef.current) {
                const isGrabbableMode = mode === AppMode.SCATTERED || mode === AppMode.ZOOM;

                if (isGrabbableMode && photos.length > 0) {
                    let availablePhotos = photos;
                    // Access state directly to avoid stale closures if needed, though dependency array handles it
                    const currentSelectedId = useStore.getState().selectedPhotoId;
                    
                    if (currentSelectedId && photos.length > 1) {
                         availablePhotos = photos.filter(p => p.id !== currentSelectedId);
                    }
                    
                    const randomIndex = Math.floor(Math.random() * availablePhotos.length);
                    const nextPhoto = availablePhotos[randomIndex];
                    
                    setSelectedPhotoId(nextPhoto.id);
                    setMode(AppMode.ZOOM);
                    pinchHandledRef.current = true;
                }
            }
        } else {
            pinchHandledRef.current = false;
        }
    }, [currentGesture, mode, photos, setSelectedPhotoId, setMode]);

    return (
        <group>
            {photos.map((photo, i) => (
                <PhotoPlane 
                    key={photo.id} 
                    id={photo.id}
                    url={photo.url} 
                    index={i} 
                    total={photos.length}
                    aspectRatio={photo.aspectRatio}
                />
            ))}
        </group>
    );
};