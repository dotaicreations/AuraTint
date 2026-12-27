import React, { useState } from 'react';
import { Shield, Sun, Eye, Sliders, Radio } from 'lucide-react';

export const InteractiveTintSimulator: React.FC = () => {
  const [tintLevel, setTintLevel] = useState<number>(3); // 0 = Clear, 1 = Light, 2 = Medium, 3 = Dark, 4 = Limo

  const tintPresets = [
    { name: "Clear", vlt: 80, opacity: 0.1, uv: "99%", heat: "45%", desc: "Night Driving & Standard" },
    { name: "Light", vlt: 50, opacity: 0.35, uv: "99%", heat: "65%", desc: "Subtle Heat Shield" },
    { name: "Medium", vlt: 35, opacity: 0.55, uv: "99%", heat: "78%", desc: "Balanced Comfort & Clarity" },
    { name: "Dark", vlt: 15, opacity: 0.78, uv: "99%", heat: "90%", desc: "High Privacy & Glare Cut" },
    { name: "Limo 5%", vlt: 5, opacity: 0.94, uv: "99.9%", heat: "96%", desc: "Maximum On-Demand Privacy" }
  ];

  const current = tintPresets[tintLevel];

  return (
    <div className="bg-neutral-900 text-white rounded-xl p-6 sm:p-8 border border-neutral-800 shadow-xl overflow-hidden my-12">
      <div className="text-center max-w-2xl mx-auto mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-950/60 border border-red-800/40 text-red-400 text-xs font-semibold rounded-full uppercase tracking-wider mb-3">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>Interactive PDLC Remote Demo</span>
        </div>
        <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wide">
          Experience Instant On-Demand Privacy
        </h3>
        <p className="text-sm text-neutral-400 mt-2">
          Test the remote control below to toggle transparency levels in real-time.
        </p>
      </div>

      {/* Visual Window Simulation Box */}
      <div className="relative max-w-2xl mx-auto h-64 sm:h-80 rounded-lg overflow-hidden border border-neutral-700 bg-neutral-950 shadow-inner flex items-center justify-center">
        {/* Background scene representing car interior / exterior scenery */}
        <img
          src="/images/IMG-0112.webp"
          alt="Car window simulation"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Dynamic Tint Film Overlay */}
        <div
          className="absolute inset-0 bg-neutral-950 transition-all duration-300 pointer-events-none"
          style={{ opacity: current.opacity }}
        />

        {/* HUD Overlay Stats */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center pointer-events-none">
          <div className="bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-md border border-white/10 text-xs">
            <span className="text-neutral-400">Current Mode: </span>
            <span className="font-bold text-white uppercase">{current.name} ({current.vlt}% VLT)</span>
          </div>

          <div className="bg-black/75 backdrop-blur-md px-3 py-1.5 rounded-md border border-white/10 text-xs flex items-center gap-1.5 text-emerald-400 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Active PDLC Layer</span>
          </div>
        </div>

        {/* Bottom Floating Stats */}
        <div className="absolute bottom-4 left-4 right-4 grid grid-cols-3 gap-2 pointer-events-none">
          <div className="bg-black/75 backdrop-blur-md p-2 rounded border border-white/10 text-center">
            <span className="text-[10px] text-neutral-400 block uppercase">UV Block</span>
            <span className="text-xs sm:text-sm font-bold text-white">{current.uv}</span>
          </div>
          <div className="bg-black/75 backdrop-blur-md p-2 rounded border border-white/10 text-center">
            <span className="text-[10px] text-neutral-400 block uppercase">Heat Rejection</span>
            <span className="text-xs sm:text-sm font-bold text-white">{current.heat}</span>
          </div>
          <div className="bg-black/75 backdrop-blur-md p-2 rounded border border-white/10 text-center">
            <span className="text-[10px] text-neutral-400 block uppercase">Switch Speed</span>
            <span className="text-xs sm:text-sm font-bold text-emerald-400">&lt; 0.1s Instant</span>
          </div>
        </div>
      </div>

      {/* Remote Controller Buttons */}
      <div className="max-w-xl mx-auto mt-6">
        <div className="text-xs text-neutral-400 font-semibold uppercase tracking-wider mb-2 text-center">
          Tap to Switch Window Tint Shade:
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {tintPresets.map((preset, idx) => (
            <button
              key={preset.name}
              onClick={() => setTintLevel(idx)}
              className={`py-2.5 px-3 rounded-md text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                tintLevel === idx
                  ? 'bg-[#b20000] text-white shadow-lg scale-102 border border-red-500'
                  : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700 border border-neutral-700'
              }`}
            >
              <div className="font-heading font-bold text-sm">{preset.name}</div>
              <div className="text-[10px] opacity-80">{preset.vlt}% VLT</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
