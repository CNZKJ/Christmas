import React from 'react';
import { useStore } from '../store';
import { Hand, Box, MousePointer2, Camera, Upload } from 'lucide-react';
import { AppMode, GestureType } from '../types';

const Instructions: React.FC = () => {
  // OPTIMIZATION: Use individual selectors to avoid re-rendering on handPosition updates (60fps)
  const currentGesture = useStore(state => state.currentGesture);
  const mode = useStore(state => state.mode);
  const photos = useStore(state => state.photos);
  const addPhoto = useStore(state => state.addPhoto);
  const isCameraReady = useStore(state => state.isCameraReady);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const img = new Image();
          img.src = event.target.result as string;
          img.onload = () => {
             addPhoto({
              id: Math.random().toString(36).substr(2, 9),
              url: event.target!.result as string,
              aspectRatio: img.width / img.height
            });
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-6">
      
      {/* Top Bar Area */}
      <div className="flex justify-between items-start pointer-events-auto w-full relative">
        
        {/* Empty left div to balance flex layout */}
        <div className="w-1/3"></div>

        {/* Center Title: Merry Christmas (Cursive Style) */}
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 text-center pointer-events-none mt-2">
            <h1 className="font-cursive text-5xl md:text-7xl text-[#E6C98A] tracking-wide" style={{ 
                textShadow: '0 0 15px rgba(230,201,138,0.8), 0 0 30px rgba(242, 183, 5, 0.4)' 
            }}>
                Merry Christmas
            </h1>
        </div>
        
        {/* Right Actions */}
        <div className="flex flex-col gap-2 w-1/3 items-end">
           <label className="cursor-pointer bg-[#C5A059] hover:bg-[#D4AF37] transition-colors text-white px-4 py-2 rounded border border-white/10 flex items-center gap-2 shadow-lg">
              <Upload size={16} />
              <span className="text-sm font-medium">Upload Memory</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
           </label>
           <div className="bg-black/60 backdrop-blur-sm p-2 rounded border border-white/5 text-right">
             <span className="text-gray-400 text-xs block">Photos Loaded</span>
             <span className="text-[#E6C98A] text-xl font-serif">{photos.length}</span>
           </div>
        </div>
      </div>

      {/* Gesture Feedback */}
      <div className="absolute top-1/2 right-8 transform -translate-y-1/2 flex flex-col gap-4 items-end">
          <div className="text-right">
            <span className="text-gray-400 text-xs uppercase tracking-widest block mb-1">Current State</span>
            <div className={`text-2xl font-serif transition-all duration-300 ${mode === AppMode.TREE ? 'text-[#E6C98A]' : 'text-white'}`}>
              {mode === AppMode.TREE && 'THE TREE'}
              {mode === AppMode.SCATTERED && 'SCATTERED'}
              {mode === AppMode.ZOOM && 'FOCUSED'}
            </div>
          </div>

          <div className="text-right mt-4">
             <span className="text-gray-400 text-xs uppercase tracking-widest block mb-1">Detected Gesture</span>
             <div className="flex items-center justify-end gap-2">
                {currentGesture === GestureType.FIST && <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_red]"></div>}
                {currentGesture === GestureType.OPEN_PALM && <div className="w-3 h-3 rounded-full bg-green-500 shadow-[0_0_10px_green]"></div>}
                {currentGesture === GestureType.PINCH && <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_blue]"></div>}
                <span className="text-white font-mono text-lg">{currentGesture}</span>
             </div>
          </div>
      </div>

      {/* Footer / Instructions */}
      <div className="flex justify-center pb-4 pointer-events-auto">
        {!isCameraReady ? (
           <div className="bg-black/80 backdrop-blur-md p-6 rounded-xl border border-[#E6C98A]/20 flex flex-col items-center animate-pulse">
              <Camera className="text-[#E6C98A] mb-2" size={32} />
              <p className="text-white font-medium">Initializing Vision System...</p>
              <p className="text-gray-400 text-sm mt-1">Please allow camera access</p>
           </div>
        ) : (
          <div className="flex gap-8 bg-gradient-to-t from-black/90 to-transparent p-6 rounded-xl">
             <div className={`flex flex-col items-center gap-2 transition-opacity duration-300 ${mode === AppMode.TREE ? 'opacity-100' : 'opacity-40'}`}>
                <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center bg-white/5">
                   <Hand size={24} className="text-[#E6C98A]" />
                </div>
                <div className="text-center">
                   <span className="text-[#E6C98A] font-bold text-xs uppercase block">Fist</span>
                   <span className="text-gray-400 text-xs">Assemble Tree</span>
                </div>
             </div>

             <div className={`flex flex-col items-center gap-2 transition-opacity duration-300 ${mode === AppMode.SCATTERED ? 'opacity-100' : 'opacity-40'}`}>
                <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center bg-white/5">
                   <Hand size={24} className="text-white" />
                </div>
                <div className="text-center">
                   <span className="text-white font-bold text-xs uppercase block">Open Hand</span>
                   <span className="text-gray-400 text-xs">Scatter / Explore</span>
                </div>
             </div>

             <div className="flex flex-col items-center gap-2 opacity-60">
                <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center bg-white/5">
                   <MousePointer2 size={24} className="text-[#F9E8C7]" />
                </div>
                <div className="text-center">
                   <span className="text-[#F9E8C7] font-bold text-xs uppercase block">Pinch</span>
                   <span className="text-gray-400 text-xs">Grab Photo</span>
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Instructions;