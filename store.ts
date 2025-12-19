import { create } from 'zustand';
import { AppMode, GestureType, PhotoData } from './types';

interface AppState {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  
  photos: PhotoData[];
  addPhoto: (photo: PhotoData) => void;
  selectedPhotoId: string | null;
  setSelectedPhotoId: (id: string | null) => void;
  
  currentGesture: GestureType;
  setCurrentGesture: (gesture: GestureType) => void;

  handPosition: { x: number; y: number }; // Normalized -1 to 1
  setHandPosition: (pos: { x: number; y: number }) => void;

  isCameraReady: boolean;
  setCameraReady: (ready: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  mode: AppMode.TREE,
  setMode: (mode) => set({ mode }),
  
  photos: [],
  addPhoto: (photo) => set((state) => ({ photos: [...state.photos, photo] })),
  
  selectedPhotoId: null,
  setSelectedPhotoId: (id) => set({ selectedPhotoId: id }),
  
  currentGesture: GestureType.NONE,
  setCurrentGesture: (gesture) => set({ currentGesture: gesture }),

  handPosition: { x: 0, y: 0 },
  setHandPosition: (pos) => set({ handPosition: pos }),

  isCameraReady: false,
  setCameraReady: (ready) => set({ isCameraReady: ready }),
}));
