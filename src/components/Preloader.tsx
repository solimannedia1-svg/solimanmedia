import React, { useState, useEffect, useRef } from 'react';

interface PreloaderProps {
  isSyncing: boolean;
  onComplete?: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ isSyncing, onComplete }) => {
  const [progress, setProgress] = useState<number>(0);
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [isUnmounted, setIsUnmounted] = useState<boolean>(false);
  const [statusIndex, setStatusIndex] = useState<number>(0);
  const [timecode, setTimecode] = useState<string>('00:00:00:00');
  
  const startTimeRef = useRef<number>(Date.now());
  const animationFrameRef = useRef<number | null>(null);
  const progressTargetRef = useRef<number>(0);

  const statusMessages = [
    { en: 'INITIALIZING ARCHITECTURAL WORKSPACE', ar: 'تهيئة بيئة العمل الرقمية' },
    { en: 'CALIBRATING 3D SHADERS & WEAPONS OF CREATIVITY', ar: 'معايرة مؤثرات الـ 3D والمعالجة البصرية' },
    { en: 'SYNCHRONIZING CLOUD ASSETS & REAL-TIME REPOSITORY', ar: 'مزامنة السحاب وقاعدة البيانات الحية' },
    { en: 'PREPARING DIGITAL CANVAS & AUDIO ENGINE', ar: 'إعداد الواجهة الفنية والتفاعلية' },
    { en: 'SYSTEM READY // UNVEILING EXPERIENCE', ar: 'اكتمل التحميل // مرحباً بك' },
  ];

  // Running HUD timecode
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const ms = Math.floor((elapsed % 1000) / 10);
      const sec = Math.floor((elapsed / 1000) % 60);
      const min = Math.floor((elapsed / 60000) % 60);
      const hr = Math.floor(elapsed / 3600000);
      setTimecode(
        `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}:${String(ms).padStart(2, '0')}`
      );
    }, 45);

    return () => clearInterval(timer);
  }, []);

  // Update target progress depending on syncing state
  useEffect(() => {
    if (isSyncing) {
      // While syncing, smoothly move towards 86%
      progressTargetRef.current = 86;
    } else {
      // Sync completed! Accelerate smoothly to 100%
      progressTargetRef.current = 100;
    }
  }, [isSyncing]);

  // Smooth interpolation loop
  useEffect(() => {
    let current = 0;

    const tick = () => {
      const target = progressTargetRef.current;
      
      // Dynamic easing speed: faster if target is 100%, steady otherwise
      const step = target === 100 ? (target - current) * 0.12 + 0.6 : (target - current) * 0.04 + 0.35;
      
      current = Math.min(target, current + step);
      setProgress(Math.round(current));

      // Calculate status index based on progress
      if (current < 25) setStatusIndex(0);
      else if (current < 55) setStatusIndex(1);
      else if (current < 80) setStatusIndex(2);
      else if (current < 98) setStatusIndex(3);
      else setStatusIndex(4);

      if (current >= 100) {
        // Completed loading! Brief pause for luxury settle, then split curtains
        setTimeout(() => {
          setIsExiting(true);
          setTimeout(() => {
            setIsUnmounted(true);
            if (onComplete) onComplete();
          }, 850);
        }, 250);
      } else {
        animationFrameRef.current = requestAnimationFrame(tick);
      }
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [onComplete]);

  // Instant Skip Handler
  const handleSkip = () => {
    setProgress(100);
    setStatusIndex(4);
    setIsExiting(true);
    setTimeout(() => {
      setIsUnmounted(true);
      if (onComplete) onComplete();
    }, 700);
  };

  if (isUnmounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[99999] overflow-hidden select-none pointer-events-auto transition-opacity duration-500 ${
        isExiting ? 'pointer-events-none' : ''
      }`}
      aria-label="Loading Screen"
      role="status"
    >
      {/* ========================================================================= */}
      {/* DUAL ARCHITECTURAL SPLIT CURTAINS (Glides vertically apart upon 100%)    */}
      {/* ========================================================================= */}
      {/* Top Architectural Curtain */}
      <div
        className={`absolute top-0 left-0 right-0 h-1/2 bg-[#060809] border-b border-white/[0.08] z-10 transition-transform duration-[850ms] ease-[cubic-bezier(0.77,0,0.175,1)] will-change-transform ${
          isExiting ? '-translate-y-full' : 'translate-y-0'
        }`}
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Bottom Architectural Curtain */}
      <div
        className={`absolute bottom-0 left-0 right-0 h-1/2 bg-[#060809] border-t border-white/[0.08] z-10 transition-transform duration-[850ms] ease-[cubic-bezier(0.77,0,0.175,1)] will-change-transform ${
          isExiting ? 'translate-y-full' : 'translate-y-0'
        }`}
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Atmospheric Ambient Lighting Orb */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[34rem] h-[34rem] sm:w-[48rem] sm:h-[48rem] rounded-full blur-[140px] pointer-events-none z-10 transition-opacity duration-700 ${
          isExiting ? 'opacity-0' : 'opacity-35'
        }`}
        style={{
          background: 'radial-gradient(circle, rgba(0, 218, 243, 0.35) 0%, rgba(139, 92, 246, 0.18) 45%, transparent 70%)',
        }}
      />

      {/* ========================================================================= */}
      {/* FOREGROUND ARCHITECTURAL HUD & LUXURY CONTENT CONTAINER                  */}
      {/* ========================================================================= */}
      <div
        className={`relative z-20 w-full h-full flex flex-col justify-between p-6 sm:p-10 md:p-14 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isExiting ? 'opacity-0 scale-105 filter blur-sm pointer-events-none' : 'opacity-100 scale-100'
        }`}
      >
        {/* Subtle Precision Corner Brackets (Viewfinder aesthetic) */}
        <div className="absolute top-6 left-6 sm:top-10 sm:left-10 w-4 h-4 border-t border-l border-[#00daf3]/60 pointer-events-none" />
        <div className="absolute top-6 right-6 sm:top-10 sm:right-10 w-4 h-4 border-t border-r border-[#00daf3]/60 pointer-events-none" />
        <div className="absolute bottom-6 left-6 sm:bottom-10 sm:left-10 w-4 h-4 border-b border-l border-[#00daf3]/60 pointer-events-none" />
        <div className="absolute bottom-6 right-6 sm:bottom-10 sm:right-10 w-4 h-4 border-b border-r border-[#00daf3]/60 pointer-events-none" />

        {/* ----------------- TOP STATUS BAR ----------------- */}
        <header className="flex items-center justify-between gap-4 text-xs font-mono-code text-slate-400">
          {/* Studio Brand Mark & Soundwave Indicator */}
          <div className="flex items-center gap-3">
            {/* Audio/Spectrum Bars Animation */}
            <div className="flex items-end gap-1 h-3.5">
              <span className="w-0.5 bg-[#00daf3] rounded-full animate-[soundWave_1s_ease-in-out_infinite]" style={{ height: '40%' }} />
              <span className="w-0.5 bg-[#00daf3] rounded-full animate-[soundWave_1.2s_ease-in-out_infinite_0.2s]" style={{ height: '100%' }} />
              <span className="w-0.5 bg-[#00daf3] rounded-full animate-[soundWave_0.9s_ease-in-out_infinite_0.4s]" style={{ height: '70%' }} />
              <span className="w-0.5 bg-[#00daf3] rounded-full animate-[soundWave_1.3s_ease-in-out_infinite_0.1s]" style={{ height: '90%' }} />
              <span className="w-0.5 bg-[#00daf3] rounded-full animate-[soundWave_0.8s_ease-in-out_infinite_0.3s]" style={{ height: '50%' }} />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white font-semibold tracking-wider font-space text-[11px] sm:text-xs">
                MOHAMED SOLIMAN
              </span>
              <span className="hidden sm:inline-block text-white/30">|</span>
              <span className="hidden sm:inline-block text-[10px] text-cyan-400/80 tracking-widest uppercase">
                STUDIO v6.2
              </span>
            </div>
          </div>

          {/* Timecode & Mode Badge */}
          <div className="hidden md:flex items-center gap-4 text-[11px]">
            <span className="px-2.5 py-0.5 rounded border border-white/10 bg-white/5 text-slate-300 tracking-wider">
              {timecode}
            </span>
            <span className="text-[#00daf3] tracking-widest uppercase text-[10px] font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00daf3] animate-ping" />
              LIVE REAL-TIME FEED
            </span>
          </div>

          {/* Luxury Skip Button */}
          <button
            type="button"
            onClick={handleSkip}
            className="group relative px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.12] border border-white/10 hover:border-[#00daf3]/50 text-slate-300 hover:text-white transition-all duration-300 flex items-center gap-2 backdrop-blur-md active:scale-95 shadow-sm"
            title="تخطي شاشة التحميل"
          >
            <span className="font-space text-[10px] sm:text-xs font-medium tracking-wider">
              تخطي الانترو
            </span>
            <span className="text-slate-500 group-hover:text-cyan-400 text-[10px] uppercase font-mono-code hidden sm:inline">
              / SKIP
            </span>
            <svg
              className="w-3.5 h-3.5 text-cyan-400 group-hover:translate-x-0.5 transition-transform"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </header>

        {/* ----------------- CENTER PRESTIGE STAGE ----------------- */}
        <div className="my-auto flex flex-col items-center justify-center text-center px-4 max-w-xl mx-auto">
          {/* Multi-ring Rotating Orbital Emblem */}
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center mb-6">
            {/* Outer Rotating Dashed Ring */}
            <svg
              className="absolute inset-0 w-full h-full animate-spin-slow opacity-60 pointer-events-none"
              viewBox="0 0 160 160"
            >
              <circle
                cx="80"
                cy="80"
                r="74"
                fill="none"
                stroke="url(#preloaderCyanGrad)"
                strokeWidth="1.5"
                strokeDasharray="8 6 3 6"
              />
              <defs>
                <linearGradient id="preloaderCyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00daf3" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#00daf3" />
                </linearGradient>
              </defs>
            </svg>

            {/* Inner Counter-Rotating Hairline Ring */}
            <svg
              className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] animate-spin-reverse opacity-45 pointer-events-none"
              viewBox="0 0 140 140"
            >
              <circle
                cx="70"
                cy="70"
                r="64"
                fill="none"
                stroke="#00daf3"
                strokeWidth="1"
                strokeDasharray="24 16"
              />
            </svg>

            {/* Radial Core Glow */}
            <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#00daf3]/30 via-[#8b5cf6]/20 to-transparent blur-md" />

            {/* Central Glassmorphic Monogram Box */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#0c0f11]/90 border border-[#00daf3]/50 backdrop-blur-xl shadow-[0_0_40px_rgba(0,218,243,0.3)] flex flex-col items-center justify-center overflow-hidden transition-all duration-300 group">
              {/* Corner Accents on Monogram */}
              <div className="absolute top-1.5 left-1.5 w-1.5 h-1.5 border-t border-l border-[#00daf3]" />
              <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 border-t border-r border-[#00daf3]" />
              <div className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 border-b border-l border-[#00daf3]" />
              <div className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 border-b border-r border-[#00daf3]" />

              <span className="font-space font-black text-2xl sm:text-3xl tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-br from-white via-[#00daf3] to-[#8b5cf6] drop-shadow-[0_0_12px_rgba(0,218,243,0.6)] pl-1">
                MS
              </span>
              <span className="text-[8px] font-mono-code text-cyan-300/80 tracking-widest uppercase mt-0.5">
                CREATIVE
              </span>
            </div>
          </div>

          {/* Name & Prestige Craft Label */}
          <div className="space-y-2 mb-6">
            <h1 className="font-space text-lg sm:text-2xl font-bold tracking-[0.35em] text-white uppercase text-center">
              MOHAMED SOLIMAN
            </h1>
            <p className="font-body text-[10px] sm:text-xs tracking-[0.3em] text-slate-400 uppercase font-light">
              Digital Creator <span className="text-cyan-400">·</span> Full-Stack Developer <span className="text-cyan-400">·</span> AI Architect
            </p>
          </div>

          {/* Large Editorial Tabular Percentage Counter */}
          <div className="flex items-baseline justify-center gap-1 mb-4">
            <span className="font-space font-extralight text-5xl sm:text-7xl text-white tracking-tight tabular-nums drop-shadow-[0_0_30px_rgba(0,218,243,0.3)]">
              {String(progress).padStart(2, '0')}
            </span>
            <span className="font-space text-xl sm:text-2xl font-light text-[#00daf3]">
              %
            </span>
          </div>

          {/* Razor Hairline Luxury Progress Bar */}
          <div className="w-56 sm:w-72 h-[2.5px] bg-white/10 rounded-full overflow-hidden relative mb-4">
            {/* Progress Fill */}
            <div
              className="h-full bg-gradient-to-r from-[#00daf3] via-[#38bdf8] to-[#a855f7] rounded-full transition-all duration-150 ease-out relative"
              style={{ width: `${progress}%` }}
            >
              {/* Glowing Head Point */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_10px_#00daf3]" />
            </div>
          </div>

          {/* Dynamic Phased Status Indicator */}
          <div className="h-10 flex flex-col items-center justify-center space-y-1">
            <div className="font-mono-code text-[10px] sm:text-[11px] tracking-wider text-[#00daf3] uppercase transition-all duration-300">
              {statusMessages[statusIndex].en}
            </div>
            <div className="font-body text-[11px] text-slate-400 transition-all duration-300">
              {statusMessages[statusIndex].ar}
            </div>
          </div>
        </div>

        {/* ----------------- BOTTOM METADATA BAR ----------------- */}
        <footer className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono-code text-slate-500 tracking-wider">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00daf3] opacity-75 animate-pulse" />
            <span className="text-slate-400">SYS: 2026.NOV</span>
            <span className="hidden sm:inline text-slate-600">//</span>
            <span className="hidden sm:inline text-slate-400">30°03'N 31°14'E</span>
          </div>

          <div className="text-center text-slate-400 hidden sm:block">
            HIGH-END INTERACTIVE PORTFOLIO
          </div>

          <div className="text-right text-slate-400">
            <span className="text-cyan-400 font-bold">100%</span> IMMERSIVE
          </div>
        </footer>
      </div>
    </div>
  );
};
