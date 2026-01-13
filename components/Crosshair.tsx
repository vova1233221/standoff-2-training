
import React from 'react';

interface CrosshairProps {
  color?: string;
  size?: number;
}

const Crosshair: React.FC<CrosshairProps> = ({ color = '#4ade80', size = 32 }) => {
  return (
    <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
      <div 
        className="relative flex items-center justify-center" 
        style={{ width: size, height: size }}
      >
        {/* Horizontal */}
        <div 
          className="absolute h-0.5 opacity-80" 
          style={{ width: size * 0.75, backgroundColor: color }} 
        />
        {/* Vertical */}
        <div 
          className="absolute w-0.5 opacity-80" 
          style={{ height: size * 0.75, backgroundColor: color }} 
        />
        {/* Dot */}
        <div className="absolute w-1 h-1 bg-white rounded-full shadow-[0_0_5px_rgba(255,255,255,0.8)]" />
      </div>
    </div>
  );
};

export default Crosshair;
