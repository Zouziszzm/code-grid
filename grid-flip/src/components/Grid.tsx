"use client";

import { useMemo, useRef, useLayoutEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";

const CELL_SIZE = 1;
const GAP = 0.05;
const LINE_THICKNESS = 0.02; // Thickness of the grid lines

export default function Grid({ mode = "random", data }: { mode?: "random" | "flip", data: { config: { rows: number; cols: number; blockSize: number }; map: string[][] } }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const vLinesRef = useRef<THREE.InstancedMesh>(null);
  const hLinesRef = useRef<THREE.InstancedMesh>(null);
  
  const colorRef = useRef(new THREE.Color());
  const dummyRef = useRef(new THREE.Object3D());

  const gridData = useMemo(() => {
    const gridArray = [];
    const rows = data.map.length;
    const cols = data.map[0].length;
    const centerX = ((cols - 1) * (CELL_SIZE + GAP)) / 2;
    const centerY = ((rows - 1) * (CELL_SIZE + GAP)) / 2;

    for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
            const colorHex = data.map[i][j];
            
            // Invert Y for correct rendering (row 0 is top)
            const x = j * (CELL_SIZE + GAP) - centerX;
            const y = (rows - 1 - i) * (CELL_SIZE + GAP) - centerY;

            gridArray.push({ x, y, color: colorHex, originalX: j, originalY: i });
        }
    }
    return gridArray;
  }, [data]);

  const progressRefsRef = useRef(new Float32Array(gridData.length).fill(0));
  const sourceColorsRef = useRef(new Float32Array(gridData.length * 3));
  
  // Calculate Grid Line Positions
  useLayoutEffect(() => {
      if (!vLinesRef.current || !hLinesRef.current) return;
      
      const rows = data.map.length;
      const cols = data.map[0].length;
      const totalWidth = cols * CELL_SIZE + (cols - 1) * GAP;
      const totalHeight = rows * CELL_SIZE + (rows - 1) * GAP;
      
      // We want lines surrounding the blocks too, or just between?
      // "gridline actual lines" usually implies surrounding.
      // Lines count: cols + 1 vertical, rows + 1 horizontal.
      
      const centerX = ((cols - 1) * (CELL_SIZE + GAP)) / 2;
      const centerY = ((rows - 1) * (CELL_SIZE + GAP)) / 2;
      
      const lineObj = new THREE.Object3D();

      // Vertical Lines
      // x position of column j center is: j * (CELL_SIZE + GAP) - centerX
      // Left edge of col 0 center is x0 - 0.5.
      // We want lines at indices k=0 to cols.
      // Position k corresponds to left of col k?
      // Line 0: Left of col 0. -> x0 - 0.5 - GAP/2. (Center of gap before col 0? Or just flush?)
      // Let's assume standard grid:
      // Line 0 is at x = StartX - 0.5 - GAP/2 ?
      
      // Let's derive from gap centers.
      // Gap k is between col k and col k+1.
      // Gap center x = (x_k + x_{k+1}) / 2.
      // x_k = k * Step - Center.
      // x_{k+1} = (k+1) * Step - Center.
      // Mid = (2k+1)/2 * Step - Center = (k + 0.5) * Step - Center.
      // Step = CELL_SIZE + GAP.
      // Wait, x_k is center of block. Block extends +/- 0.5 * CELL_SIZE.
      // Right edge of k: x_k + 0.5 * CELL_SIZE.
      // Left edge of k+1: x_{k+1} - 0.5 * CELL_SIZE.
      // Gap center is average of edges: (x_k + 0.5 + x_{k+1} - 0.5) / 2 = (x_k + x_{k+1}) / 2.
      // This is exactly x_k + 0.5 * Step.
      
      // So inner lines are at: x_k + (CELL_SIZE + GAP)/2.
      // For k = 0 to cols-2. (These are the lines BETWEEN cols).
      // What about borders?
      // Left border: x_0 - 0.5 * CELL_SIZE - GAP/2.
      // Right border: x_{cols-1} + 0.5 * CELL_SIZE + GAP/2.
      // Let's place them regularly. Start from Left Border.
      
      const step = CELL_SIZE + GAP;
      const x0 = 0 * step - centerX; // Center of col 0
      const startX = x0 - (CELL_SIZE + GAP) / 2; // Theoretically -0.525 relative to x0
      
      for (let i = 0; i <= cols; i++) {
          const lx = startX + i * step;
          lineObj.position.set(lx, 0, 0); // centered in Y
          lineObj.scale.set(1, 1, 1);
          lineObj.updateMatrix();
          vLinesRef.current.setMatrixAt(i, lineObj.matrix);
      }
      vLinesRef.current.instanceMatrix.needsUpdate = true;
      vLinesRef.current.setColorAt(0, colorRef.current.set("#cfcfcf")); // Apply color to all? No need if material has color.
      
      // Horizontal Lines
      // Same logic for Y.
      // y0 is top row (if i=0).
      // y = (rows - 1 - i) * step - centerY.
      // We want lines from Bottom to Top or Top to Bottom.
      // Let's generate from Bottom (y min) to Top (y max).
      // Row (rows-1) is bottom. Center y_{rows-1}.
      // Bottom edge: y_{rows-1} - 0.5 * CELL_SIZE - GAP/2.
      // Step up.
      
      const yBottom = ((rows - 1 - (rows - 1)) * step - centerY) - (CELL_SIZE + GAP) / 2; // Wait.
      // i = rows-1 -> y = 0 - centerY.
      // yBottom should be y_{rows-1} - step/2.
      // Actually simpler:
      // StartY = -centerY - step/2? No.
      // Let's define grid bounds relative to 0,0 center.
      // Grid total height = rows * CELL_SIZE + (rows-1)*GAP.
      // If we include outer gaps: rows * step.
      // Top line y = + Height/2. Bottom line y = - Height/2.
      // Height/2 = (rows * step)/2.
      // Line index j from 0 to rows.
      // y_j = -Height/2 + j * step.
      
      const totalGridWidth = cols * step;
      const totalGridHeight = rows * step;
      
      const startY = -totalGridHeight / 2;
      
      for (let i = 0; i <= rows; i++) {
        const ly = startY + i * step;
        lineObj.position.set(0, ly, 0);
        lineObj.updateMatrix();
        hLinesRef.current.setMatrixAt(i, lineObj.matrix);
      }
      hLinesRef.current.instanceMatrix.needsUpdate = true;
      
  }, [data]); // Re-calc on data change

  useLayoutEffect(() => {
     if (!meshRef.current) return;

     // Capture current colors before animation starts
     const tempColor = new THREE.Color();
     for (let i = 0; i < gridData.length; i++) {
        if (meshRef.current.instanceColor) {
            meshRef.current.getColorAt(i, tempColor);
            sourceColorsRef.current[i * 3] = tempColor.r;
            sourceColorsRef.current[i * 3 + 1] = tempColor.g;
            sourceColorsRef.current[i * 3 + 2] = tempColor.b;
        } else {
            // First mount: Start from back color (White)
            tempColor.set("#ffffff");
           sourceColorsRef.current[i * 3] = tempColor.r;
            sourceColorsRef.current[i * 3 + 1] = tempColor.g;
            sourceColorsRef.current[i * 3 + 2] = tempColor.b;
        }
     }

     gridData.forEach((d, i) => {
         dummyRef.current.position.set(d.x, d.y, 0);
         dummyRef.current.updateMatrix();
         meshRef.current!.setMatrixAt(i, dummyRef.current.matrix);
         
         // Set Initial Colors
         // If Random: initialize to random? or just target?
         // If Flip: initialize to sourceColor? No, we set to initialColor based on Mode.
         // Actually, if we just captured sourceColors, we should set the mesh to that to start?
         // UseFrame handles the animation blending.
         // But we need to ensure at p=0 it is correct.
     });
     meshRef.current.instanceMatrix.needsUpdate = true;
     
     // Initialize progress
     progressRefsRef.current.fill(0);

     const ctx = gsap.context(() => {
        gridData.forEach((d, i) => {
            let delay = 0;
            let duration = 1.2;
            let ease = "elastic.out(1, 0.5)";
            
            if (mode === "random") {
                delay = Math.random() * 0.5 + Math.abs(d.x) * 0.05 + Math.abs(d.y) * 0.05;
            } else {
                const rows = data.map.length;
                delay = (rows - 1 - d.originalY) * 0.05;
                duration = 0.6;
                ease = "back.out(1.7)";
            }

            gsap.to(progressRefsRef.current, {
                [i]: 1,
                duration: duration,
                delay: delay,
                ease: ease,
            });
        });
     });

     return () => ctx.revert();
  }, [gridData, mode, data]);

  useFrame(() => {
    if (!meshRef.current) return;
    
    let colorsNeedUpdate = false;

    for (let i = 0; i < gridData.length; i++) {
        const p = progressRefsRef.current[i];
        const d = gridData[i];
        
        dummyRef.current.position.set(d.x, d.y, 0);
        
        if (mode === "random") {
            dummyRef.current.rotation.y = (1 - p) * Math.PI;
            dummyRef.current.rotation.x = 0; 
            const scale = p; 
            dummyRef.current.scale.set(scale, scale, scale);
            
            meshRef.current.setColorAt(i, colorRef.current.set(d.color));
            colorsNeedUpdate = true;
        } else {
            dummyRef.current.rotation.x = (1 - p) * Math.PI * -1; 
            dummyRef.current.rotation.y = 0; 
            dummyRef.current.scale.set(1, 1, 1);

            // Flip Logic
            if (p < 0.5) {
                colorRef.current.setRGB(sourceColorsRef.current[i * 3], sourceColorsRef.current[i * 3 + 1], sourceColorsRef.current[i * 3 + 2]);
            } else {
                 colorRef.current.set(d.color);
            }
            meshRef.current.setColorAt(i, colorRef.current);
            colorsNeedUpdate = true;
        }
       
        dummyRef.current.updateMatrix();
        meshRef.current.setMatrixAt(i, dummyRef.current.matrix);
    }
    
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (colorsNeedUpdate && meshRef.current.instanceColor) {
        meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  const gridDims = useMemo(() => {
    const rows = data.map.length;
    const cols = data.map[0].length;
    const width = cols * (CELL_SIZE + GAP) + GAP; // Include outer gap/lines
    const height = rows * (CELL_SIZE + GAP) + GAP;
    // Actually for line generation we computed dynamically. 
    // Just need to ensure camera sees it.
    return { width, height };
  }, [data]);
  
  // Dimensions for lines
  // Vertical Line: height = total grid height (rows * step)
  // Horizontal Line: width = total grid width (cols * step)
  const rows = data.map.length;
  const cols = data.map[0].length;
  const step = CELL_SIZE + GAP;
  const totalH = rows * step;
  const totalW = cols * step;

  return (
    <group>
        {/* Vertical Lines Mesh */}
        <instancedMesh
            ref={vLinesRef}
            args={[undefined, undefined, cols + 1]}
            position={[0, 0, -0.05]} // Slightly behind blocks but visible in gaps
        >
             <boxGeometry args={[LINE_THICKNESS, totalH, 0.01]} />
             <meshBasicMaterial color="#cfcfcf" />
        </instancedMesh>
        
        {/* Horizontal Lines Mesh */}
        <instancedMesh
            ref={hLinesRef}
            args={[undefined, undefined, rows + 1]}
            position={[0, 0, -0.05]}
        >
             <boxGeometry args={[totalW, LINE_THICKNESS, 0.01]} />
             <meshBasicMaterial color="#cfcfcf" />
        </instancedMesh>

        <instancedMesh
            ref={meshRef}
            args={[undefined, undefined, gridData.length]}
        >
            <planeGeometry args={[CELL_SIZE, CELL_SIZE]} />
            <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
        </instancedMesh>
    </group>
  );
}
