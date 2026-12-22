'use client';

import React, { useEffect, useRef } from 'react';
import { Renderer, Camera, Transform, Mesh, Text, Program, Texture, Geometry, Vec2 } from 'ogl';

interface GlassDistortionProps {
  text: string;
  mouseSpeed?: number;
  waveFreq?: number;
  rippleIntensity?: number;
  distortionScale?: number;
}

const GlassDistortion: React.FC<GlassDistortionProps> = ({
  text,
  mouseSpeed = 0.06,
  waveFreq = 1.5,
  rippleIntensity = 0.2,
  distortionScale = 8.0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const renderer = new Renderer({
      canvas: canvasRef.current,
      alpha: true,
      dpr: Math.max(window.devicePixelRatio, 2),
    });
    rendererRef.current = renderer;
    const gl = renderer.gl;

    const scene = new Transform();
    const camera = new Camera(gl, { fov: 45 });
    camera.position.set(0, 0, 7);

    const loadAssets = async () => {
      const fontResponse = await fetch('/Montreal.json');
      const font = await fontResponse.json();

      const texture = new Texture(gl, { generateMipmaps: false });
      const img = new Image();
      img.onload = () => (texture.image = img);
      img.src = '/Montreal.png';

      const msdfText = new Text({
        font,
        text,
        align: 'center',
        size: 1.2, // Increased font size
        lineHeight: 1,
      });

      const geometry = new Geometry(gl, {
        position: { size: 3, data: msdfText.buffers.position },
        uv: { size: 2, data: msdfText.buffers.uv },
        id: { size: 1, data: msdfText.buffers.id },
        index: { data: msdfText.buffers.index },
      });

      const vertexShader = `#version 300 es
        precision highp float;
        in vec2 uv;
        in vec3 position;
        in float id;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        out vec2 vUv;
        out vec2 vUvR;
        out float vId;
        void main() {
          vUv = uv;
          vUvR = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2);
          vId = id;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;

      const fragmentShader = `#version 300 es
        precision highp float;
        #define numTextures ${text.length}
        in vec2 vUv;
        in vec2 vUvR;
        in float vId;
        uniform sampler2D tMap;
        uniform float uTime;
        uniform float uKey;
        uniform float uPowers[numTextures];
        uniform float uCols;
        uniform float uColor;
        uniform float uStart;
        uniform vec2 uMouse;
        out vec4 FragColor;

        float ripple(float uv, float time, float prog) {
          float distance = length(uv + time);
          return tan(distance * prog) * -0.01;
        }

        void main() {
          float rippleUV = 0.;
          float mPos = 0.;
          float mPower = 0.;
          float sumac = 0.;
          int index = int(vId);

          if (uKey == -2.) {
            mPower = 1. - uStart;
            mPos = (uStart - 1.) * 1.;
            sumac = (ripple(vUvR.y, mPos, uCols) * (0.4 * (1. - mPower)));
            rippleUV = vUv.x + sumac;
          } else {
            // Both active hover and reset use uPowers mapping
            mPos = uPowers[index] * -2.;
            mPower = abs(uPowers[index] * (2. - abs(uMouse.x * 2. * 0.5)));
            
            // Use vUvR.y for consistent character-based distortion
            sumac = (ripple(vUvR.y, mPos, uCols) * ((0.2 * (1. - mPower)) * (1. - mPower)));
            rippleUV = vUv.x + sumac;
          }

          vec3 tex = texture(tMap, vec2(rippleUV, vUv.y)).rgb;
          float signedDist = max(min(tex.r, tex.g), min(max(tex.r, tex.g), tex.b)) - 0.5;
          float d = fwidth(signedDist);
          float alpha = smoothstep(-d, d, signedDist);
          
          FragColor.rgb = vec3(uColor);
          FragColor.a = alpha * (1. - uStart * 1.9);
          FragColor.a -= abs(sumac * 8.);
        }
      `;

      const program = new Program(gl, {
        vertex: vertexShader,
        fragment: fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uKey: { value: -2 },
          uPowers: { value: new Float32Array(text.length).fill(0.5) },
          uCols: { value: waveFreq },
          uColor: { value: 0 },
          uStart: { value: 1.0 },
          tMap: { value: texture },
          uMouse: { value: new Vec2(0, 0) },
        },
        transparent: true,
        depthWrite: false,
      });

      const mesh = new Mesh(gl, { geometry, program });
      mesh.setParent(scene);
      mesh.position.y = msdfText.height * 0.05;

      const targetPowers = new Float32Array(text.length).fill(0.5);
      const currentPowers = new Float32Array(text.length).fill(0.5);
      const mouse = new Vec2(0, 0);
      const targetMouse = new Vec2(0, 0);
      let targetStart = 0;
      let currentStart = 1.0;

      const update = (time: number) => {
        program.uniforms.uTime.value = time * 0.001;
        
        currentStart += (targetStart - currentStart) * 0.05;
        program.uniforms.uStart.value = currentStart;

        // Smoothly lerp mouse uniform
        mouse.lerp(targetMouse, 0.1);
        program.uniforms.uMouse.value.copy(mouse);

        // Lerp uPowers array
        for (let i = 0; i < text.length; i++) {
          currentPowers[i] += (targetPowers[i] - currentPowers[i]) * mouseSpeed;
        }
        program.uniforms.uPowers.value = currentPowers;

        renderer.render({ scene, camera });
        animationFrameRef.current = requestAnimationFrame(update);
      };

      const handleMouseMove = (e: MouseEvent) => {
        const bounds = containerRef.current!.getBoundingClientRect();
        const x = (e.clientX - bounds.left) / bounds.width;
        
        const charW = 1 / text.length;
        const activeIdx = Math.floor(x * text.length);
        program.uniforms.uKey.value = activeIdx;
        
        // Target mouse follows the cursor
        targetMouse.x = x - 0.5;

        for (let i = 0; i < text.length; i++) {
          const charCenterX = i * charW + charW / 2;
          let tot = (x - charCenterX) / charW;
          tot = Math.min(Math.max(tot, -0.5), 0.5);
          targetPowers[i] = tot;
        }
      };

      const handleMouseLeave = () => {
        program.uniforms.uKey.value = -1;
        targetPowers.fill(0.5);
        targetMouse.x = 0; // Return mouse to center
      };

      containerRef.current!.addEventListener('mousemove', handleMouseMove);
      containerRef.current!.addEventListener('mouseleave', handleMouseLeave);

      animationFrameRef.current = requestAnimationFrame(update);
    };

    loadAssets();

    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.offsetWidth;
      const height = containerRef.current.offsetHeight;
      renderer.setSize(width, height);
      camera.perspective({ aspect: width / height });
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [text, waveFreq, mouseSpeed, rippleIntensity, distortionScale]);

  return (
    <div ref={containerRef} className="relative w-full h-[400px] flex items-center justify-center cursor-pointer overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

export default GlassDistortion;
