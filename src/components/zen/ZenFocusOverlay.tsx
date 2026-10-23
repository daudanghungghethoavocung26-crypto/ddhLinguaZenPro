import React, { useEffect, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { playChime } from '../../utils/notifications.ts';

export const ZenFocusOverlay: React.FC = () => {
  const { zenMode, setZenMode, dueCards, gradeCard, recordStudyMinutes } = useApp();

  const [timerMinutes, setTimerMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [isAmbientPlaying, setIsAmbientPlaying] = useState<boolean>(false);
  const [audioSourceNode, setAudioSourceNode] = useState<any>(null);

  // Timer tick
  useEffect(() => {
    if (!zenMode || !isRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          playChime('complete');
          recordStudyMinutes(timerMinutes);
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [zenMode, isRunning, timerMinutes]);

  const handleResetTimer = (minutes: number) => {
    setTimerMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setIsRunning(true);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Web Audio subtle brown noise for deep mental focus
  const toggleAmbientSound = () => {
    if (typeof window === 'undefined') return;

    if (isAmbientPlaying) {
      if (audioSourceNode) {
        audioSourceNode.stop();
        audioSourceNode.disconnect();
      }
      setIsAmbientPlaying(false);
      setAudioSourceNode(null);
    } else {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 0.15; // Soft volume
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.08, ctx.currentTime);

        whiteNoise.connect(gainNode);
        gainNode.connect(ctx.destination);
        whiteNoise.start();

        setAudioSourceNode(whiteNoise);
        setIsAmbientPlaying(true);
      } catch (err) {
        console.warn('Audio ambient failed:', err);
      }
    }
  };

  if (!zenMode) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0B1020]/95 backdrop-blur-xl p-6 text-[#F7F8FF] sm:p-10 select-none animate-fadeIn">
      {/* Top Controls */}
      <div className="flex w-full max-w-4xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#21C995]/20 text-[#21C995] font-mono text-sm font-bold border border-[#21C995]/30">
            禅
          </span>
          <span className="text-sm font-bold tracking-tight text-[#F7F8FF]">Chế Độ Tĩnh Tâm Tập Trung</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Ambient sound toggle */}
          <button
            onClick={toggleAmbientSound}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              isAmbientPlaying
                ? 'border-[#21C995] bg-[#21C995]/20 text-[#21C995]'
                : 'border-[#1E2C52] bg-[#121B33] text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
            title="Bật/Tắt âm thanh tĩnh tâm Brown Noise"
          >
            {isAmbientPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Tiếng ồn trắng tĩnh tâm</span>
          </button>

          {/* Close Zen Mode */}
          <button
            onClick={() => {
              if (audioSourceNode) {
                audioSourceNode.stop();
              }
              setIsAmbientPlaying(false);
              setZenMode(false);
            }}
            className="rounded-xl border border-[#1E2C52] bg-[#121B33] p-2 text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#172242] transition cursor-pointer"
            title="Thoát chế độ tĩnh tâm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Focus Clock & Meditation Core */}
      <div className="flex flex-col items-center justify-center my-auto space-y-6 text-center">
        {/* Enso Breathing Circle */}
        <div className="relative flex h-64 w-64 items-center justify-center rounded-full border-2 border-[#1E2C52] bg-[#121B33]/80 shadow-2xl">
          <div
            className="absolute inset-0 rounded-full border-2 border-[#21C995]/40 animate-pulse"
            style={{ animationDuration: '4s' }}
          />

          <div className="z-10 flex flex-col items-center">
            <span className="font-mono text-5xl sm:text-6xl font-black tracking-tighter text-[#F7F8FF]">
              {formatTimer(secondsLeft)}
            </span>
            <span className="text-xs font-bold text-[#21C995] mt-2 tracking-widest uppercase font-mono">
              {isRunning ? 'TẬP TRUNG SÂU' : 'TẠM DỪNG'}
            </span>
          </div>
        </div>

        {/* Timer Presets */}
        <div className="flex items-center gap-2">
          {[15, 25, 45].map((mins) => (
            <button
              key={mins}
              onClick={() => handleResetTimer(mins)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                timerMinutes === mins
                  ? 'bg-[#21C995] text-[#0B1020]'
                  : 'bg-[#121B33] text-[#AAB6CC] hover:text-[#F7F8FF] border border-[#1E2C52]'
              }`}
            >
              {mins} phút
            </button>
          ))}
        </div>

        {/* Play / Pause / Reset */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className="flex items-center gap-2 rounded-2xl bg-[#21C995] px-6 py-3 text-sm font-bold text-[#0B1020] hover:bg-[#21C995]/90 transition cursor-pointer shadow-lg shadow-[#21C995]/20"
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isRunning ? 'Tạm Dừng' : 'Tiếp Tục'}</span>
          </button>

          <button
            onClick={() => handleResetTimer(timerMinutes)}
            className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-3 text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#172242] transition cursor-pointer"
            title="Đặt lại đồng hồ"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Advice */}
      <div className="max-w-md text-center text-xs text-[#7483A3]">
        "Tĩnh lặng tâm trí, không nhìn vào đồng hồ liên tục. Hãy đọc chậm, suy nghĩ cặn kẽ và khắc sâu từng cấu trúc vào tiềm thức."
      </div>
    </div>
  );
};
