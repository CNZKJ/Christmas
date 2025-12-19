import React, { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { detectGesture } from '../services/gestureRecognition';
import { GestureType, AppMode } from '../types';

const WebcamHandler: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // OPTIMIZATION: Only select stable setters to prevent re-renders when state changes
  const setCameraReady = useStore(state => state.setCameraReady);
  const setCurrentGesture = useStore(state => state.setCurrentGesture);
  const setHandPosition = useStore(state => state.setHandPosition);
  const setMode = useStore(state => state.setMode);
  const setSelectedPhotoId = useStore(state => state.setSelectedPhotoId);

  const lastVideoTime = useRef(-1);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);

  useEffect(() => {
    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        
        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
      }
    };

    initMediaPipe();
    
    return () => {
        if (requestRef.current) {
            cancelAnimationFrame(requestRef.current);
        }
    };
  }, []);

  const startWebcam = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: 640, 
                height: 480,
                facingMode: "user"
            } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener("loadeddata", predictWebcam);
          setCameraReady(true);
        }
      } catch (err) {
        console.error("Webcam error:", err);
      }
    }
  };

  const predictWebcam = () => {
    if (!videoRef.current || !handLandmarkerRef.current) return;
    
    let nowInMs = Date.now();
    if (videoRef.current.currentTime !== lastVideoTime.current) {
      lastVideoTime.current = videoRef.current.currentTime;
      const startTimeMs = performance.now();
      
      const results = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);
      
      if (results.landmarks && results.landmarks.length > 0) {
        const landmarks = results.landmarks[0]; // First hand
        
        // Update Hand Position (Wrist)
        // MediaPipe coords: x [0, 1], y [0, 1]. Invert X for mirroring effect.
        const x = (1 - landmarks[0].x) * 2 - 1; // Map 0..1 to -1..1
        const y = -(landmarks[0].y * 2 - 1);    // Map 0..1 to 1..-1 (Threejs Y is up)
        
        setHandPosition({ x, y });

        const detected = detectGesture(landmarks as any);
        setCurrentGesture(detected);

        // State Machine Logic
        // Access current mode imperatively to avoid dependency loops
        const currentMode = useStore.getState().mode;

        if (detected === GestureType.FIST && currentMode !== AppMode.TREE) {
           setMode(AppMode.TREE);
        } else if (detected === GestureType.OPEN_PALM) {
           // Allow switching to SCATTERED from either TREE or ZOOM (returning photo)
           if (currentMode === AppMode.TREE || currentMode === AppMode.ZOOM) {
               setMode(AppMode.SCATTERED);
               // Optional: Clear selection when going back to scattered, 
               // though the UI naturally handles this visually.
               setSelectedPhotoId(null);
           }
        }
      } else {
        // No hand detected
        setCurrentGesture(GestureType.NONE);
      }
    }
    
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="absolute top-4 left-4 w-32 h-24 object-cover opacity-30 rounded-lg border border-white/20 z-50 pointer-events-none scale-x-[-1]"
    />
  );
};

export default WebcamHandler;