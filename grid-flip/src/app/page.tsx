"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { FLASK, GHOST } from "@/components/data";

const Scene = dynamic(() => import("@/components/Scene"), { ssr: false });

export default function Home() {
  const [mode, setMode] = useState<"random" | "flip">("flip");
  const [design, setDesign] = useState<"flask" | "ghost">("flask");

  const currentData = design === "flask" ? FLASK : GHOST;

  return (
    <main className="w-full h-screen bg-white flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        <div className="flex justify-center gap-4">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "random" | "flip")}
            className="px-4 py-2 border border-black rounded font-mono text-sm uppercase bg-white hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <option value="random">Random Pop</option>
            <option value="flip">Flip Dot</option>
          </select>

          <div className="flex gap-2">
            <button
              onClick={() => setDesign("flask")}
              className={`px-4 py-2 border border-black rounded font-mono text-sm uppercase transition-colors ${
                design === "flask" ? "bg-black text-white" : "bg-white text-black hover:bg-neutral-100"
              }`}
            >
              Flask
            </button>
            <button
              onClick={() => setDesign("ghost")}
              className={`px-4 py-2 border border-black rounded font-mono text-sm uppercase transition-colors ${
                design === "ghost" ? "bg-black text-white" : "bg-white text-black hover:bg-neutral-100"
              }`}
            >
              Ghost
            </button>
          </div>
        </div>

        <div className="w-[636.5px] h-[668px] bg-white rounded-lg relative">
          <Scene mode={mode} data={currentData} />
          <div className="absolute bottom-4 right-4 text-black/10 text-xs font-mono pointer-events-none">
            GRID FLIP
          </div>
        </div>
      </div>
    </main>
  );
}
