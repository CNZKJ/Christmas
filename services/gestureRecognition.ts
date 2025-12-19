import { GestureType, HandLandmark } from '../types';

// Helper to calculate distance between two landmarks
const dist = (p1: HandLandmark, p2: HandLandmark) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2));
};

export const detectGesture = (landmarks: HandLandmark[]): GestureType => {
  if (!landmarks || landmarks.length < 21) return GestureType.NONE;

  // Key landmarks
  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];
  
  const thumbPip = landmarks[2]; // Thumb knuckle
  const indexPip = landmarks[6]; // Index knuckle
  const middlePip = landmarks[10];

  // --- 1. Detect FIST (Moved to Top Priority) ---
  // Check this FIRST to prevent a tight fist being misread as a pinch.
  const fingerTips = [indexTip, middleTip, ringTip, pinkyTip];
  const fingerPips = [indexPip, middlePip, landmarks[14], landmarks[18]];
  
  let foldedFingers = 0;
  for (let i = 0; i < 4; i++) {
    // If tip is closer to wrist than the knuckle (PIP) is to the wrist, it's folded
    if (dist(fingerTips[i], wrist) < dist(fingerPips[i], wrist)) {
      foldedFingers++;
    }
  }

  // Strict Fist: At least 3 fingers must be folded
  if (foldedFingers >= 3) {
    return GestureType.FIST;
  }

  // --- 2. Detect PINCH (Grab) ---
  // Reverted threshold to 0.05 for stricter precision.
  const pinchDist = dist(thumbTip, indexTip);
  if (pinchDist < 0.05) { 
    return GestureType.PINCH;
  }

  // --- 3. Detect OPEN PALM ---
  // Fingers are extended
  let extendedFingers = 0;
  for (let i = 0; i < 4; i++) {
    // Tip is further from wrist than PIP
    // Added a small buffer (0.02) to avoid jitter at boundary
    if (dist(fingerTips[i], wrist) > dist(fingerPips[i], wrist) + 0.02) {
      extendedFingers++;
    }
  }

  // Also check thumb extension
  if (dist(thumbTip, wrist) > dist(thumbPip, wrist)) {
      extendedFingers++;
  }

  if (extendedFingers >= 4) {
    return GestureType.OPEN_PALM;
  }

  return GestureType.NONE;
};