"use client";

import { Canvas } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import Grid from "./Grid";

export default function Scene({ mode, data }: { mode: "random" | "flip", data: { config: { rows: number; cols: number; blockSize: number }; map: string[][] } }) {
  return (
    <Canvas flat>
      <OrthographicCamera makeDefault position={[0, 0, 10]} zoom={30.0} />
      <color attach="background" args={["#ffffff"]} />
      <ambientLight intensity={1} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <Grid mode={mode} data={data} />
    </Canvas>
  );
}
