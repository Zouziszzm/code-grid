"use client";

import React, { useRef, useState, useEffect, useLayoutEffect, useMemo } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Draggable } from "gsap/all";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, Draggable);
}

export interface CircularSelectProps {
  items: string[];
  onChange?: (selected: string) => void;
  onSelect?: (selected: string) => void;
  wheelRadius?: number; 
  itemHeight?: number;
  perspective?: number;
  activeColor?: string;
  className?: string;
  curvePadding?: number; 
  focusTightness?: number; // Controls how wide the "active" pop is (Lower = Wider, Higher = Tighter)
  snapDuration?: number;   // Duration of the scroll snap animation (seconds)
  inertiaResistance?: number; // Drag resistance (Higher = Heavier/Shorter throw)
  autoScrollSpeed?: number; // Pixels per frame (approx 60fps). 0 = off.
  indicatorType?: "dot" | "line";
}

export default function CircularSelect({
  items,
  onChange,
  onSelect,
  wheelRadius = 800, 
  itemHeight = 50,
  perspective = 1000,
  activeColor = "#3b82f6",
  className = "",
  curvePadding = 0,
  focusTightness = 8,
  snapDuration = 0.5,
  inertiaResistance = 3000,
  autoScrollSpeed = 0,
  indicatorType = "dot",
}: CircularSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  
  // Interaction State
  const isInteracting = useRef(false);
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);
  
  const handleSelect = onSelect || onChange;
  
  // Duplicate items to ensure smooth infinite scrolling
  const displayItems = useMemo(() => {
     const minItems = 50; 
     let repeated = [...items];
     while (repeated.length < minItems) {
         repeated = [...repeated, ...items];
     }
     return repeated;
  }, [items]);
  
  const totalItems = displayItems.length;

  /* FOUC FIX: useLayoutEffect to ensure positioning happens synchronously before paint */
  useLayoutEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let onWheel: (e: WheelEvent) => void;
      let tick: (time: number, deltaTime: number) => void;

      // Create Context for cleanup
      const ctx = gsap.context(() => {
          const proxy = document.createElement("div");
          const itemElements = gsap.utils.toArray<HTMLElement>(".wheel-item");
          
          // Initial set to avoid flash
          gsap.set(itemElements, { opacity: 0 });
      
          const updateProgress = () => {
            const y = gsap.getProperty(proxy, "y") as number;
            const rawIndex = -y / itemHeight;
            const activeIdx = Math.max(0, Math.min(Math.round(rawIndex), totalItems - 1));
            
            if (container.dataset.activeIndex !== String(activeIdx)) {
                container.dataset.activeIndex = String(activeIdx);
            }

            // Render Items
            itemElements.forEach((el, i) => {
                const offset = i - rawIndex;
                const dist = ((offset % totalItems) + totalItems) % totalItems;
                let relativeIndex = dist;
                if (relativeIndex > totalItems / 2) relativeIndex -= totalItems;
                
                if (Math.abs(relativeIndex) > 10) {
                      el.style.visibility = "hidden";
                      return;
                } else {
                      el.style.visibility = "visible";
                }
                
                const rotateX = relativeIndex * -12; 
                const angleRad = (rotateX * Math.PI) / 180;
                const z = 300 * (Math.cos(angleRad) - 1); 
                
                const angleStep = itemHeight / wheelRadius; 
                const curveAngle = relativeIndex * angleStep;
                const xOffset = -wheelRadius * (1 - Math.cos(curveAngle));
                
                const rotateZ = curveAngle * (180 / Math.PI); 

                const absDist = Math.abs(relativeIndex);
                
                // Gaussian Factor (0 to 1) peaking at center
                const gaussian = Math.exp(-(absDist * absDist) * focusTightness);
                
                // REVERTED: Static scale as requested. Opacity refined for subtle effect.
                const scale = 1;
                
                // Subtle Opacity: 0.95 at edges, 1.0 at center
                const minOpacity = 0.50; 
                const opacity = minOpacity + (1 - minOpacity) * gaussian;
                
                // Active Item Pop: Use prop for x-push only
                const xPush = 70 * gaussian; 
                
                gsap.set(el, {
                    x: xOffset + xPush,
                    rotationX: 0, 
                    rotationZ: rotateZ,
                    z: z,
                    opacity: opacity, 
                    scale: scale,
                    transformOrigin: "center left", 
                    y: relativeIndex * itemHeight * 0.95, 
                    color: "#000000", 
                    left: `${60 + curvePadding}px`
                });
                
                el.style.zIndex = String(1000 - Math.round(absDist * 10));
                
                // Interaction: Default cursor (scroll only)
                el.style.cursor = "default";
                el.style.pointerEvents = "none"; // Disable pointer events on items so they don't block scrolling or cause confusion
            });
            
            const wrappedIndex = gsap.utils.wrap(0, totalItems, rawIndex);
            const newActive = Math.round(wrappedIndex) % totalItems;
            
            if (newActive !== Number(container.dataset.lastActive)) {
                  container.dataset.lastActive = String(newActive);
                  setActiveIndex(newActive);
            }
          };

          // State for additive scrolling
          // We track the 'intended' Y position so rapid scrolls stack instead of overwriting/resetting from current position
          const targetYRef = { value: 0 }; 

          onWheel = (e: WheelEvent) => {
              e.preventDefault();
              isInteracting.current = true;
              if (scrollTimeout.current) clearTimeout(scrollTimeout.current);

              const direction = Math.sign(e.deltaY); 
              if (direction === 0) return;
              
              const magnitude = Math.abs(e.deltaY);
              
              // ADAPTIVE SCROLL STEPS:
              let steps = 1;
              // Lowered threshold slightly to catch trackpad 'flicks' better
              if (magnitude > 100) steps = 2; 
              if (magnitude > 300) steps = 3;
              
              // Additive Logic:
              // Instead of snapping from "current" Y, we snap from the "last target" Y.
              // This ensures if you scroll twice quickly, you move 2 items, not 1 item that resets.
              
              // 1. Snap the target ref to nearest grid to prevent drift over time
              //    (Only if we were idle? No, always align to grid)
              const currentTgt = Math.round(targetYRef.value / itemHeight) * itemHeight;
              
              // 2. Calculate new target
              const newTarget = currentTgt - (direction * itemHeight * steps);
              targetYRef.value = newTarget;

              gsap.to(proxy, {
                  y: newTarget,
                  duration: 0.4, // Slightly longer duration for smoother "catch up" feel
                  ease: "power2.out",
                  onUpdate: () => {
                      updateProgress();
                  },
                  onComplete: () => {
                      scrollTimeout.current = setTimeout(() => {
                          isInteracting.current = false;
                          // Should we re-sync target?
                          // targetYRef.value = gsap.getProperty(proxy, "y") as number; 
                      }, 200);
                  },
                  overwrite: true
              });
          };
          
          container.addEventListener("wheel", onWheel, { passive: false });
          
          // Auto Scroll Ticker
          tick = (time: number, deltaTime: number) => {
              if (!autoScrollSpeed || isInteracting.current) return;
              
              const currentY = gsap.getProperty(proxy, "y") as number;
              const delta = deltaTime / 16.66;
              const newY = currentY - (autoScrollSpeed * delta);
              
              gsap.set(proxy, { y: newY });
              updateProgress();
          };
          
          if (autoScrollSpeed !== 0) {
              gsap.ticker.add(tick);
          }
          
          
          // Initial Update: Position items immediately BEFORE starting animation
          updateProgress();

          // Mount Animation: Snappier custom ripple
          gsap.from(itemElements, {
              opacity: 0,
              scale: 0,
              duration: 0.8,
              ease: "back.out(2)", // Stronger pop
              stagger: (i) => {
                 // Ripple out from index 0
                 // Calculate shortest distance in the loop
                 let d = Math.abs(i); 
                 if (d > totalItems / 2) d = totalItems - d;
                 return d * 0.05;
              },
              onComplete: () => {
                 // Fix: Don't just set opacity to 1.
                 // We need to re-run updateProgress to apply the correct Gaussian opacity
                 // based on their position.
                 updateProgress();
                 // But we DO need to ensure scale is 1 if updateProgress doesn't set it (which it now doesn't)
                 gsap.set(itemElements, { scale: 1 });
              }
          });

          // Indicator Animation
          gsap.from(".indicator-mark", {
              scaleX: 0,
              opacity: 0,
              duration: 0.6,
              delay: 0.2, // Wait slightly for items to start
              ease: "power2.out",
              transformOrigin: "left center" 
          });

          // Click to Select Logic REMOVED as requested (scroll only)
          
    }, containerRef); // End gsap.context
    
    return () => {
        ctx.revert();
         if (onWheel) container.removeEventListener("wheel", onWheel);
         if (tick) gsap.ticker.remove(tick);
         if (scrollTimeout.current) clearTimeout(scrollTimeout.current);

         // Cleanup onclick - None needed as logic is removed
    };
  }, [items, itemHeight, wheelRadius, totalItems, activeColor, focusTightness, snapDuration, inertiaResistance, autoScrollSpeed, curvePadding]);

  useEffect(() => {
    if (onSelect && items[activeIndex]) {
        onSelect(items[activeIndex]);
    } else if (onChange && items[activeIndex]) {
        onChange(items[activeIndex]);
    }
  }, [activeIndex, onSelect, onChange, items, handleSelect]);

  return (
    <div
      ref={containerRef}
      className={`relative flex items-center justify-center w-full h-[700px] overflow-hidden select-none ${className}`}
      style={{ perspective: `${perspective}px`, transformStyle: "preserve-3d" }}
    >
      {/* Indicator Dot */}
      {/* Indicator Layer */}
      {indicatorType === 'line' ? (
          <div 
             className="indicator-mark absolute left-[30px] top-1/2 -translate-y-1/2 rounded-full z-50 pointer-events-none"
             style={{ 
                 width: '60px', /* Line Width */
                 height: '4px', /* Line Thickness */
                 backgroundColor: activeColor,
                 boxShadow: `0 0 10px ${activeColor}`,
                 transformOrigin: 'left center'
             }}
          />
      ) : (
          <div 
            className="indicator-mark absolute left-[30px] top-1/2 -translate-y-1/2 w-4 h-4 rounded-full z-50 pointer-events-none"
            style={{ 
                backgroundColor: activeColor,
                boxShadow: `0 0 15px ${activeColor}`
            }}
          />
      )}

      {/* Wheel Container */}
      <div className="relative w-full h-full preserve-3d">
         {/* Items wrapper? No, absolute items. */}
         {displayItems.map((item, i) => (
             <div
               key={i}
               className="wheel-item absolute top-1/2 left-[60px] w-full flex items-center backface-visible"
               style={{
                   height: `${itemHeight}px`,
                   marginTop: -itemHeight / 2, // Centered vertically
                   transformStyle: "preserve-3d",
                   // Initial styles
                   willChange: "transform, opacity",
                   opacity: 0
               }}
             >
                 <span className="text-3xl font-bold tracking-tight whitespace-nowrap">
                     {item}
                 </span>
             </div>
         ))}
      </div>
    </div>
  );
}
