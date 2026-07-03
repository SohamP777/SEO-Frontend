import React from 'react';

const SpaceBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Main gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950" />
      
      {/* Nebula effects */}
      <div 
        className="absolute w-[500px] h-[500px] top-[10%] left-[10%] rounded-full blur-[80px] opacity-15 animate-pulse"
        style={{
          background: 'radial-gradient(circle, rgba(0, 20, 40, 0.4) 0%, transparent 70%)'
        }}
      />
      <div 
        className="absolute w-[400px] h-[400px] top-[60%] left-[80%] rounded-full blur-[80px] opacity-15 animate-pulse delay-[6s]"
        style={{
          background: 'radial-gradient(circle, rgba(10, 0, 30, 0.3) 0%, transparent 70%)'
        }}
      />
      
      {/* Stars */}
      <div className="absolute w-[2px] h-[2px] top-[10%] left-[20%] bg-white rounded-full animate-ping" />
      <div className="absolute w-[1px] h-[1px] top-[15%] left-[80%] bg-white rounded-full animate-ping delay-[0.5s]" />
      <div className="absolute w-[3px] h-[3px] top-[30%] left-[40%] bg-white rounded-full animate-ping delay-[1s]" />
      <div className="absolute w-[2px] h-[2px] top-[50%] left-[60%] bg-white rounded-full animate-ping delay-[1.5s]" />
      <div className="absolute w-[1px] h-[1px] top-[70%] left-[30%] bg-white rounded-full animate-ping delay-[2s]" />
    </div>
  );
};

export default SpaceBackground;