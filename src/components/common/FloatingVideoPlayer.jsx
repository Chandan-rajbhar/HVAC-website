import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize2, Minimize2, Minus, X, GripHorizontal } from 'lucide-react';
import { VIDEO_ASSETS } from '../../config/assets';

export default function FloatingVideoPlayer({
  initialMode = 'floating',
  mode: controlledMode,
  onModeChange,
}) {
  const [internalMode, setInternalMode] = useState(initialMode); // 'floating' | 'minimized' | 'maximized'
  const viewMode = controlledMode !== undefined ? controlledMode : internalMode;
  const setViewMode = (next) => {
    if (onModeChange) onModeChange(next);
    if (controlledMode === undefined) setInternalMode(next);
  };

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const videoRef = useRef(null);

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (!dragRef.current.dragging) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setOffset({
        x: dragRef.current.origX + dx,
        y: dragRef.current.origY + dy,
      });
    };

    const handlePointerUp = () => {
      dragRef.current.dragging = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const startDrag = (e) => {
    if (e.target.closest('button')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  if (viewMode === 'minimized') {
    return (
      <div className="fixed bottom-5 left-5 z-40 animate-in fade-in slide-in-from-bottom-3">
        <button
          type="button"
          onClick={() => setViewMode('floating')}
          className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#181A1D]/95 hover:bg-[#212428] text-white border border-[#A4A77E]/40 shadow-xl backdrop-blur-md text-xs font-semibold transition-all hover:scale-105 cursor-pointer"
          title="Open Floating Demo Video"
        >
          <span className="w-6 h-6 rounded-full bg-[#7E8056] flex items-center justify-center flex-shrink-0">
            <Play className="w-3 h-3 fill-white text-white ml-0.5" />
          </span>
          <span>Watch HVAC Demo</span>
          <Maximize2 className="w-3.5 h-3.5 text-[#A4A77E]" />
        </button>
      </div>
    );
  }

  if (viewMode === 'maximized') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in">
        <div className="bg-[#16181B] border border-[#A4A77E]/40 rounded-2xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A4A77E] animate-pulse" />
              <h3 className="text-sm sm:text-base font-bold font-serif text-white">
                No-Tech Modular 4-Bay HVAC Demonstration
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('floating')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                title="Minimize to Floating Player"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Float Player</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('minimized')}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Close Video"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/15">
            <video
              ref={videoRef}
              controls
              autoPlay
              loop
              muted={isMuted}
              playsInline
              className="w-full h-full object-contain"
            >
              <source src={VIDEO_ASSETS.heroPrimary} type="video/mp4" />
              <source src={VIDEO_ASSETS.heroFallback} type="video/mp4" />
            </video>
          </div>
        </div>
      </div>
    );
  }

  // Default: 'floating' Draggable Picture-in-Picture corner player
  return (
    <div
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className="fixed bottom-5 left-5 z-40 w-[260px] sm:w-[300px] rounded-2xl overflow-hidden bg-[#181A1D]/95 border border-[#A4A77E]/40 shadow-2xl backdrop-blur-md select-none"
    >
      {/* Draggable Header & Window Controls Bar */}
      <div
        onPointerDown={startDrag}
        className="px-3 py-2 bg-black/50 border-b border-white/10 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing touch-none"
        title="Drag to move video player"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span className="w-2 h-2 rounded-full bg-[#A4A77E] animate-pulse flex-shrink-0" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C2B59B] truncate">
            System Demo
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            className="p-1 rounded hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label={isPlaying ? 'Pause Video' : 'Play Video'}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            className="p-1 rounded hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label={isMuted ? 'Unmute Video' : 'Mute Video'}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('maximized')}
            className="p-1 rounded hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Maximize Video"
            title="Maximize"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('minimized')}
            className="p-1 rounded hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Minimize Video"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Video Viewport */}
      <div className="relative aspect-video bg-black cursor-pointer" onClick={() => setViewMode('maximized')}>
        <video
          ref={videoRef}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          className="w-full h-full object-cover"
        >
          <source src={VIDEO_ASSETS.heroPrimary} type="video/mp4" />
          <source src={VIDEO_ASSETS.heroFallback} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
        <span className="absolute bottom-1.5 left-2 text-[10px] font-medium text-white/90 pointer-events-none">
          Drag bar to move • Click video to expand
        </span>
      </div>
    </div>
  );
}
