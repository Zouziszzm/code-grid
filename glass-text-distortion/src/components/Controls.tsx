'use client';

import React from 'react';

interface Settings {
  mouseSpeed: number;
  waveFreq: number;
  rippleIntensity: number;
  distortionScale: number;
}

interface ControlsProps {
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
}

const Controls: React.FC<ControlsProps> = ({ settings, setSettings }) => {
  const updateSetting = (key: keyof Settings, value: number) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (type: 'subtle' | 'balanced' | 'dramatic') => {
    let newSettings;
    if (type === 'subtle') {
      newSettings = { mouseSpeed: 0.1, waveFreq: 1.0, rippleIntensity: 0.1, distortionScale: 4.0 };
    } else if (type === 'balanced') {
      newSettings = { mouseSpeed: 0.2, waveFreq: 1.5, rippleIntensity: 0.2, distortionScale: 8.0 };
    } else {
      newSettings = { mouseSpeed: 0.35, waveFreq: 2.5, rippleIntensity: 0.4, distortionScale: 15.0 };
    }
    setSettings(newSettings);
  };

  return (
    <div className="fixed top-8 right-8 w-80 p-6 bg-white/5 backdrop-blur-3xl rounded-3xl border border-black/5 z-50">
      <h3 className="text-sm font-bold tracking-tighter text-black/40 mb-8 uppercase">
        Params
      </h3>

      <div className="space-y-8">
        <ControlGroup
          label="Speed"
          value={settings.mouseSpeed}
          min={0.05}
          max={1.0}
          step={0.05}
          onChange={(v) => updateSetting('mouseSpeed', v)}
        />
        <ControlGroup
          label="Freq"
          value={settings.waveFreq}
          min={0.5}
          max={5.0}
          step={0.1}
          onChange={(v) => updateSetting('waveFreq', v)}
        />
        <ControlGroup
          label="Ripple"
          value={settings.rippleIntensity}
          min={0.05}
          max={1.0}
          step={0.05}
          onChange={(v) => updateSetting('rippleIntensity', v)}
        />
        <ControlGroup
          label="Scale"
          value={settings.distortionScale}
          min={1.0}
          max={30.0}
          step={0.5}
          onChange={(v) => updateSetting('distortionScale', v)}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 mt-10">
        <button
          onClick={() => applyPreset('subtle')}
          className="p-3 text-[10px] font-bold tracking-widest uppercase bg-black/5 text-black/60 rounded-xl hover:bg-black/10 transition-all active:scale-95"
        >
          Subtle
        </button>
        <button
          onClick={() => applyPreset('balanced')}
          className="p-3 text-[10px] font-bold tracking-widest uppercase bg-black text-white/90 rounded-xl hover:bg-black/90 transition-all active:scale-95"
        >
          Mid
        </button>
        <button
          onClick={() => applyPreset('dramatic')}
          className="p-3 text-[10px] font-bold tracking-widest uppercase bg-black/5 text-black/60 rounded-xl hover:bg-black/10 transition-all active:scale-95"
        >
          High
        </button>
      </div>
    </div>
  );
};

interface ControlGroupProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const ControlGroup: React.FC<ControlGroupProps> = ({ label, value, min, max, step, onChange }) => (
  <div className="group">
    <div className="flex justify-between items-center mb-3">
      <span className="text-[10px] font-bold tracking-widest uppercase text-black/30">{label}</span>
      <span className="text-[10px] font-mono font-bold text-black/60 bg-black/5 px-2 py-1 rounded">
        {value.toFixed(2)}
      </span>
    </div>
    <div className="relative flex items-center">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-[2px] bg-black/10 rounded-full appearance-none cursor-pointer accent-black"
      />
    </div>
  </div>
);

export default Controls;
