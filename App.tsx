import React from 'react';
import Instructions from './components/Instructions';
import WebcamHandler from './components/WebcamHandler';
import { Scene } from './components/Scene';

const App: React.FC = () => {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-black text-white select-none">
      {/* Logic Layer */}
      <WebcamHandler />
      
      {/* 3D Scene Layer */}
      <Scene />
      
      {/* UI Layer */}
      <Instructions />
    </div>
  );
};

export default App;
