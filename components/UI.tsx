import React, { useRef, useState, useEffect } from 'react';
import { HandGesture, TreeState } from '../types';

interface UIProps {
  gesture: HandGesture;
  treeState: TreeState;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  videoRef: React.RefObject<HTMLVideoElement>;
}

export const UI: React.FC<UIProps> = ({ gesture, treeState, onUpload, videoRef }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Set initial volume to MAX
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 1.0;
    }
  }, []);

  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(e => {
            console.error("Audio playback failed:", e);
            setIsPlaying(false);
          });
        }
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleMusicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && audioRef.current) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      audioRef.current.src = url;
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const getGestureInstructions = () => {
    switch(treeState) {
      case TreeState.COLLAPSED:
        return "Open Palm to explode";
      case TreeState.EXPLODED:
        return "Fist to rebuild";
      case TreeState.PHOTO_ZOOM:
        return "Release Pinch to return";
      default:
        return "";
    }
  };

  const getGestureColor = (g: HandGesture) => {
    if (g === HandGesture.UNKNOWN) return 'text-gray-500';
    return 'text-yellow-400 drop-shadow-[0_0_10px_rgba(255,215,0,0.8)]';
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-6">
      
      {/* Background Music Element */}
      <audio 
        ref={audioRef} 
        loop 
        preload="auto"
        // Default backup track
        src="https://upload.wikimedia.org/wikipedia/commons/8/89/Kevin_MacLeod_-_Jingle_Bells.oga" 
      />

      {/* Header - Camera Top Left | Music Top Right */}
      <div className="flex justify-between items-start pointer-events-auto">
        
        {/* Left Column: Camera Only */}
        <div className="flex flex-col items-start gap-3">
            {/* Camera Feed Preview - Increased size from w-20 to w-32 */}
            <div className="relative w-32 h-24 border border-yellow-600/50 rounded-lg overflow-hidden shadow-lg bg-black/50 backdrop-blur-sm">
            <video 
                ref={videoRef} 
                className="w-full h-full object-cover transform scale-x-[-1] opacity-80" 
                autoPlay 
                muted 
                playsInline
            ></video>
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-center text-[8px] text-white py-0.5">
                AI Vision
            </div>
            </div>
        </div>

        {/* Music Controls (Right) */}
        <div className="flex items-center gap-2">
            {/* Music Upload Button */}
            <label className="cursor-pointer group flex items-center justify-center w-8 h-8 rounded-full bg-black/40 border border-yellow-600/30 hover:bg-yellow-900/40 transition-all backdrop-blur-md">
                <svg className="w-4 h-4 text-yellow-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
                <div className="absolute -bottom-6 text-[8px] text-white opacity-0 group-hover:opacity-100 whitespace-nowrap bg-black px-1 rounded">Upload BGM</div>
                <input type="file" accept="audio/*" className="hidden" onChange={handleMusicUpload} />
            </label>

            {/* Play/Pause Button */}
            <button 
            onClick={toggleAudio}
            className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md border border-yellow-600/30 transition-all duration-300 ${isPlaying ? 'bg-yellow-900/40 text-yellow-200 shadow-[0_0_15px_rgba(255,215,0,0.3)]' : 'bg-black/40 text-gray-400 hover:bg-black/60'}`}
            >
            <span className="text-[10px] font-serif tracking-widest uppercase">
                {isPlaying ? 'ON' : 'OFF'}
            </span>
            {isPlaying ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            )}
            </button>
        </div>
      </div>

      {/* Bottom Controls Area */}
      <div className="w-full pointer-events-auto relative flex items-end justify-between">
        
        {/* Left: Replace Photos Button */}
        <div className="flex flex-col space-y-2 z-20">
            <label className="cursor-pointer group">
                <div className="bg-gradient-to-r from-yellow-700 to-yellow-500 text-black font-bold py-1.5 px-3 rounded-lg shadow-[0_0_15px_rgba(255,215,0,0.2)] transition-all transform group-hover:scale-105 group-hover:shadow-[0_0_25px_rgba(255,215,0,0.5)] flex items-center gap-1.5 border border-yellow-300/30">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                <span className="text-[10px] uppercase tracking-wider whitespace-nowrap">Photos</span>
                </div>
                <input 
                type="file" 
                accept="image/*" 
                multiple 
                className="hidden" 
                onChange={onUpload}
                />
            </label>
        </div>

        {/* Center: Gesture Status & Instructions */}
        <div className="absolute left-1/2 bottom-0 transform -translate-x-1/2 flex flex-col items-center justify-end z-10 space-y-2 pb-1">
            <div className="flex flex-col items-center text-center bg-black/60 p-2 rounded-lg backdrop-blur-md border border-white/10 min-w-[120px]">
                <span className="uppercase text-[8px] tracking-[0.2em] text-gray-400 block mb-0.5">Gesture</span>
                <span className={`text-sm font-bold whitespace-nowrap ${getGestureColor(gesture)}`}>
                {gesture.replace('_', ' ')}
                </span>
            </div>
            
            {treeState !== TreeState.PHOTO_ZOOM && (
              <div className="text-emerald-300 font-sans tracking-wide text-[10px] animate-pulse text-center bg-black/40 px-2 py-0.5 rounded-full whitespace-nowrap backdrop-blur-sm border border-emerald-900/30">
              {getGestureInstructions()}
              </div>
            )}
            {treeState === TreeState.PHOTO_ZOOM && (
               <div className="text-yellow-300 font-sans tracking-wide text-[10px] animate-pulse text-center bg-black/40 px-2 py-0.5 rounded-full whitespace-nowrap backdrop-blur-sm border border-yellow-900/30">
               {getGestureInstructions()}
               </div>
            )}
        </div>

        {/* Right: Spacer for balance */}
        <div className="w-10"></div>

      </div>
    </div>
  );
};