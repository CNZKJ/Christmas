import { Vector3 } from 'three';

export enum AppMode {
  TREE = 'TREE',
  SCATTERED = 'SCATTERED',
  ZOOM = 'ZOOM'
}

export enum GestureType {
  NONE = 'NONE',
  FIST = 'FIST',
  OPEN_PALM = 'OPEN_PALM',
  PINCH = 'PINCH'
}

export interface PhotoData {
  id: string;
  url: string;
  aspectRatio: number;
}

export interface ParticleData {
  position: Vector3;
  scatterPosition: Vector3;
  scale: number;
  type: 'sphere' | 'box' | 'candy';
  color: string;
}

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}