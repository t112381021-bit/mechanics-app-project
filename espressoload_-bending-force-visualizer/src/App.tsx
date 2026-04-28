/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, Grid, Html, Float } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'motion/react';
import { 
  Zap, 
  Layers, 
  Box,
  Circle,
  Weight
} from 'lucide-react';

// --- Constants & Types ---

type CrossSection = 'Hollow Circle' | 'Solid Rectangle';

interface Material {
  name: string;
  eModulus: number; // Pa (N/m^2)
  yieldStrength: number; // Pa
  color: string;
  finish: number; // rough to smooth 0-1
}

const MATERIALS: Material[] = [
  { name: 'Stainless Steel', eModulus: 200e9, yieldStrength: 215e6, color: '#94a3b8', finish: 1.0 },
  { name: 'Aluminum 6061', eModulus: 69e9, yieldStrength: 276e6, color: '#64748b', finish: 0.8 },
  { name: 'Carbon Fiber', eModulus: 150e9, yieldStrength: 800e6, color: '#171717', finish: 0.9 },
  { name: 'Polycarbonate', eModulus: 2.3e9, yieldStrength: 60e6, color: '#cbd5e1', finish: 0.4 },
];

// --- 3D Components ---

const BendingModel = ({ 
  params 
}: { 
  params: { 
    length: number; 
    thickness: number; 
    force: number; 
    material: Material;
    section: CrossSection;
    deflection: number;
    yieldRatio: number;
  } 
}) => {
  const meshRef = useRef<THREE.Group>(null);
  const segments = 24;
  
  useFrame(() => {
    if (!meshRef.current) return;
    
    const visualLength = params.length * 10;
    const visualDeflection = params.deflection * 10;
    
    meshRef.current.children.forEach((child, i) => {
      // Skip the machine body components (indices 0-4)
      if (i < 5) return;
      
      const t = (i - 5) / segments;
      const normalizedX = t;
      
      const offset = visualDeflection * ( (3 * Math.pow(normalizedX, 2) - Math.pow(normalizedX, 3)) / 2 );
      child.position.y = -offset;
      
      const slope = (visualDeflection / visualLength) * (3 * normalizedX - 1.5 * Math.pow(normalizedX, 2));
      child.rotation.z = -Math.atan(slope);
    });
  });

  const renderSegments = useMemo(() => {
    const items = [];
    const visualThickness = (params.section === 'Hollow Circle' ? 0.3 : 0.4) * (1 + params.thickness * 10);

    for (let i = 0; i <= segments; i++) {
      items.push(
        <mesh key={i} position={[i * (params.length * 10 / segments), 0, 0]}>
          {params.section === 'Hollow Circle' ? (
            <torusGeometry args={[visualThickness, 0.025, 12, 32]} />
          ) : (
            <boxGeometry args={[params.length * 10 / segments + 0.01, visualThickness * 2, visualThickness * 2]} />
          )}
          <meshStandardMaterial 
            color={params.material.color} 
            metalness={params.material.finish} 
            roughness={1 - params.material.finish} 
            emissive={params.yieldRatio > 1 ? "#ff0000" : "#38bdf8"}
            emissiveIntensity={params.yieldRatio > 1 ? 0.5 : 0.05}
          />
        </mesh>
      );
    }
    return items;
  }, [params.length, params.thickness, params.material, params.section, params.yieldRatio]);

  return (
    <group ref={meshRef}>
      {/* ESPRESSO MACHINE BODY */}
      <group position={[-1.2, 0, 0]} rotation={[0, 0, Math.PI/2]}>
        {/* Main Chassis */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 2.4, 32]} />
          <meshStandardMaterial color="#1a1c1e" roughness={0.7} metalness={0.2} />
        </mesh>
        {/* Grip Texture Section */}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.8, 32]} />
          <meshStandardMaterial color="#0f172a" roughness={1} metalness={0} />
        </mesh>
        {/* Top/Cap */}
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[0.9, 0.7, 0.2, 32]} />
          <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Pump Button */}
        <mesh position={[0.85, 0.2, 0]} rotation={[0, 0, -Math.PI/2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.15, 16]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.5} />
        </mesh>
        {/* Nozzle Base */}
        <mesh position={[0, -1.3, 0]}>
           <cylinderGeometry args={[0.6, 0.4, 0.3, 16]} />
           <meshStandardMaterial color="#475569" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>
      
      {/* TEST COMPONENT (BENDING PART) */}
      {renderSegments}

      {/* IMPACT / FORCE SYMBOL */}
      <Float speed={2} rotationIntensity={0} floatIntensity={0.5}>
        <mesh position={[params.length * 10, -params.deflection * 10 - 0.5, 0]}>
          <coneGeometry args={[0.1, 0.3, 16]} />
          <meshStandardMaterial color="#f87171" emissive="#f87171" emissiveIntensity={2} />
          <Html position={[0, -0.6, 0]} center>
            <div className="flex flex-col items-center pointer-events-none scale-90">
              <span className={`text-[10px] font-mono font-black px-3 py-1 border transition-all ${
                params.yieldRatio > 1 
                ? 'bg-warning border-warning text-white animate-bounce shadow-[0_0_20px_var(--color-warning)]' 
                : 'bg-surface/90 border-white/10 text-ink shadow-2xl backdrop-blur-md'
              }`}>
                {params.force.toFixed(0)}N
              </span>
              <div className="w-0.5 h-8 bg-gradient-to-t from-warning to-transparent mt-[-4px]" />
            </div>
          </Html>
        </mesh>
      </Float>
    </group>
  );
};

// --- Helper Functions ---

const calculateBending = (
  force: number, 
  length: number, 
  thickness: number, 
  material: Material, 
  section: CrossSection
) => {
  const outerSize = 0.05; // 50mm base
  let I = 0;
  
  if (section === 'Hollow Circle') {
    const innerD = outerSize - (2 * thickness);
    I = (Math.PI * (Math.pow(outerSize, 4) - Math.pow(innerD, 4))) / 64;
  } else {
    const innerS = outerSize - (2 * thickness);
    I = (Math.pow(outerSize, 4) - Math.pow(innerS, 4)) / 12;
  }

  const deflection = (force * Math.pow(length, 3)) / (3 * material.eModulus * I);
  const maxStress = (force * length * (outerSize / 2)) / I;
  const yieldRatio = maxStress / material.yieldStrength;

  return { deflection, yieldRatio, I, maxStress };
};

// --- Main App ---

export default function App() {
  const [force, setForce] = useState(150); 
  const [length, setLength] = useState(0.25); 
  const [thickness, setThickness] = useState(0.003); 
  const [materialIdx, setMaterialIdx] = useState(0);
  const [section, setSection] = useState<CrossSection>('Hollow Circle');

  const material = MATERIALS[materialIdx];
  const results = useMemo(() => 
    calculateBending(force, length, thickness, material, section),
    [force, length, thickness, material, section]
  );

  return (
    <div className="h-screen flex flex-col bg-bg text-ink overflow-hidden selection:bg-accent/30">
      {/* Header */}
      <header className="h-16 flex items-center justify-between px-8 glass z-30 border-b-0">
        <div className="flex items-center gap-4">
          <div className="w-3 h-3 bg-accent rounded-full animate-pulse shadow-[0_0_12px_var(--color-accent)]" />
          <h1 className="text-lg font-medium tracking-tight uppercase">Structural Workbench v4.0</h1>
        </div>
        <div className="flex gap-8 text-[10px] tracking-widest text-ink-dim font-mono">
          <span className="opacity-50">ID: ESP-992-X</span>
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            SIMULATION: ACTIVE
          </span>
          <span>LOAD: NOMINAL</span>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        <aside className="w-[300px] flex flex-col glass border-y-0 border-l-0 z-20">
          <div className="p-6 flex-1 overflow-y-auto space-y-8 scrollbar-thin scrollbar-thumb-white/10">
            {/* Materials */}
            <section>
              <h2 className="label-mono mb-6">Material Specs</h2>
              <div className="space-y-2">
                {MATERIALS.map((m, i) => (
                  <button
                    key={m.name}
                    onClick={() => setMaterialIdx(i)}
                    className={`w-full text-left p-4 rounded-lg border transition-all ${
                      materialIdx === i 
                        ? 'bg-accent/10 border-accent/30 text-accent' 
                        : 'bg-white/5 border-white/5 text-ink-dim hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold uppercase tracking-wide">{m.name}</div>
                    <div className="text-[10px] font-mono opacity-60 mt-1">E: {(m.eModulus / 1e9).toFixed(0)} GPa</div>
                  </button>
                ))}
              </div>
            </section>

            {/* Geometry */}
            <section>
              <h2 className="label-mono mb-6">Geometry & Drop Specs</h2>
              <div className="space-y-8">
                <div>
                  <div className="flex justify-between items-center mb-4 text-xs">
                    <span className="text-ink-dim italic">Wall Thickness (t)</span>
                    <span className="text-accent font-mono">{(thickness * 1000).toFixed(1)}mm</span>
                  </div>
                  <input 
                    type="range" min="0.001" max="0.012" step="0.0001"
                    value={thickness} onChange={(e) => setThickness(Number(e.target.value))}
                    className="param-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-4 text-xs">
                    <span className="text-ink-dim italic">Chassis Extension (L)</span>
                    <span className="text-accent font-mono">{(length * 1000).toFixed(0)}mm</span>
                  </div>
                  <input 
                    type="range" min="0.05" max="0.5" step="0.01"
                    value={length} onChange={(e) => setLength(Number(e.target.value))}
                    className="param-slider"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-4 text-xs">
                    <span className="text-ink-dim">Manual Press Force</span>
                    <span className="text-accent font-mono">{force}N</span>
                  </div>
                  <input 
                    type="range" min="1" max="2500" step="10"
                    value={force} onChange={(e) => setForce(Number(e.target.value))}
                    className="param-slider"
                  />
                </div>
                
                <div className="pt-2">
                  <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-lg">
                    <div className="label-mono text-emerald-500/60 mb-2">Equivalent Drop Height</div>
                    <div className="flex items-baseline gap-2">
                       {/* Simplified physics: v = sqrt(2gh), F = mv/dt. Assume m=0.5kg, dt=0.01s */}
                       <span className="text-2xl font-light text-emerald-400">
                         {((force * 0.01 / 0.5)**2 / (2 * 9.81)).toFixed(2)}
                       </span>
                       <span className="text-xs text-emerald-500/50 uppercase">Meters</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Cross Section Stat */}
            <section className="pt-4">
              <div className="stat-card">
                <div className="label-mono mb-2">Moment of Inertia (I)</div>
                <div className="text-2xl font-light text-accent tracking-tight">
                  {results.I.toExponential(2)} <span className="text-xs uppercase opacity-40 ml-1">m⁴</span>
                </div>
              </div>
            </section>
          </div>

          <div className="p-6 border-t border-white/5">
             <div className="flex items-center justify-between mb-2">
                <span className="label-mono">Safety Factor</span>
                <span className={`text-xl font-light ${results.yieldRatio > 1 ? 'text-warning' : 'text-emerald-400'}`}>
                  {(1 / results.yieldRatio).toFixed(2)}
                </span>
             </div>
             <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  className={`h-full ${results.yieldRatio > 0.8 ? 'bg-warning' : 'bg-emerald-500'}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(0, Math.min(100, (1/results.yieldRatio) * 20))}%` }}
                />
             </div>
          </div>
        </aside>

        {/* 3D Viewer */}
        <div className="flex-1 relative">
          <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,#1E293B_0%,#0F172A_100%)] opacity-40" />
          
          {/* HUD Indicators */}
          <div className="absolute top-10 left-10 z-10 pointer-events-none border-l border-white/20 pl-6">
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-thin tracking-tighter">{(results.maxStress / 1e6).toFixed(1)}</span>
              <span className="text-2xl font-extralight text-ink-dim">MPa</span>
            </div>
            <div className="label-mono mt-1">Crush Resistance (σ max)</div>
          </div>

          <div className="absolute bottom-10 right-10 z-10 pointer-events-none text-right">
            <h3 className="label-mono mb-4 text-accent/50">Simulated Profile</h3>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setSection('Hollow Circle')}
                className={`px-4 py-2 rounded border pointer-events-auto transition-all text-[10px] tracking-widest uppercase font-bold ${
                  section === 'Hollow Circle' ? 'bg-accent text-bg border-accent shadow-[0_0_20px_rgba(56,189,248,0.3)]' : 'bg-transparent text-ink-dim border-white/10'
                }`}
              >
                Hollow
              </button>
              <button 
                onClick={() => setSection('Solid Rectangle')}
                className={`px-4 py-2 rounded border pointer-events-auto transition-all text-[10px] tracking-widest uppercase font-bold ${
                  section === 'Solid Rectangle' ? 'bg-accent text-bg border-accent shadow-[0_0_20px_rgba(56,189,248,0.3)]' : 'bg-transparent text-ink-dim border-white/10'
                }`}
              >
                Solid
              </button>
            </div>
          </div>

          <Canvas shadows gl={{ antialias: true }}>
            <PerspectiveCamera makeDefault position={[5, 2, 5]} fov={40} />
            <OrbitControls enablePan={false} minDistance={3} maxDistance={12} makeDefault />
            
            <ambientLight intensity={0.5} />
            <spotLight position={[10, 10, 10]} intensity={2.5} angle={0.3} penumbra={1} castShadow />
            <pointLight position={[-5, -5, -5]} intensity={1} color="#0ea5e9" />

            <group position={[-1.5, 0, 0]}>
              <BendingModel params={{ ...results, length, thickness, force, material, section }} />
            </group>

            <Grid 
              infiniteGrid 
              fadeDistance={15} 
              cellSize={0.5} 
              sectionSize={2.5} 
              sectionThickness={1} 
              sectionColor="#1e293b" 
              cellColor="#0f172a"
              position={[0, -2, 0]}
            />
            
            <Environment preset="night" />
          </Canvas>
        </div>
      </div>

      {/* Footer / Computation Model */}
      <footer className="h-44 glass border-x-0 border-b-0 px-10 flex gap-12 z-30">
        <div className="flex-1 border-r border-white/5 py-6 pr-10">
          <div className="label-mono mb-6">Computation Model (Euler-Bernoulli)</div>
          <div className="flex items-center gap-10 opacity-90">
            <div className="flex items-center gap-4">
              <span className="text-4xl italic font-serif text-accent">δ</span>
              <span className="text-2xl font-light">=</span>
              <div className="flex flex-col items-center">
                <span className="border-b border-white pb-1 font-mono text-lg px-4">P · L³</span>
                <span className="pt-1 font-mono text-lg">3 · E · I</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-y-1 gap-x-6 text-[10px] font-mono text-ink-dim uppercase tracking-wider">
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-accent" /> P: LOAD</div>
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-accent" /> L: LENGTH</div>
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-accent" /> E: MODULUS</div>
              <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-accent" /> I: INERTIA</div>
            </div>
          </div>
        </div>

        <div className="w-80 py-6">
          <div className="label-mono mb-4">Impact Displacement</div>
          <div className="flex items-baseline gap-2">
            <span className="text-6xl font-thin tracking-tighter text-accent">{(results.deflection * 1000).toFixed(2)}</span>
            <span className="text-xl font-light text-ink-dim">mm</span>
          </div>
          <div className="mt-6 h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-accent shadow-[0_0_15px_var(--color-accent)]"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (results.deflection * 1000) * 10)}%` }}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
