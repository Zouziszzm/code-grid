'use client';

import { useState } from 'react';
import GlassDistortion from '@/components/GlassDistortion';
import Controls from '@/components/Controls';

interface Settings {
  mouseSpeed: number;
  waveFreq: number;
  rippleIntensity: number;
  distortionScale: number;
}

export default function Home() {
  const [settings, setSettings] = useState<Settings>({
    mouseSpeed: 0.1,
    waveFreq: 1.5,
    rippleIntensity: 0.2,
    distortionScale: 8.0,
  });

  return (
    <main className="relative min-h-screen bg-white flex flex-col items-center justify-center p-8 overflow-hidden">
      {/* Premium Background Elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-50/50 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-50/50 rounded-full blur-[120px]" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-6xl">
        <div className="flex flex-col items-center">
          <GlassDistortion text="Get in touch" {...settings} />
        </div>
      </div>

      {/* Control Panel */}
      <Controls settings={settings} setSettings={setSettings} />

      {/* Info Badge */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
        <div className="px-6 py-3 bg-black/5 backdrop-blur-md border border-black/5 rounded-full flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-medium tracking-widest uppercase text-black/40">
            MSDF OGL Implementation
          </span>
        </div>
      </div>

      {/* Minimal Navigation Overlay (Eva Sanchez Style) */}
      <div className="fixed top-8 left-8 z-50">
        <p className="text-sm font-medium tracking-tighter text-black/80">antigravity.studio</p>
      </div>
      <div className="fixed top-8 right-8 z-50">
        <p className="text-sm font-medium tracking-tighter text-black/80">2026</p>
      </div>
    </main>
  );
}
