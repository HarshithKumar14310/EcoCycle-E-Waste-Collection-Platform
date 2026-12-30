import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Layers, PackageCheck, Recycle, Smartphone } from 'lucide-react';
import JourneyScene from '../three/JourneyScene';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    id: 0,
    num: '01',
    title: 'Discarded Electronics',
    subtitle: 'STAGE 01 — END OF FIRST LIFE',
    description:
      'Millions of smartphones, laptops, and batteries sit idle in drawers or risk entering toxic landfills—locking away recoverable copper, lithium, and silicon.',
    bg: '#07130E',
    accent: '#f59e0b',
    icon: Smartphone,
    materials: ['Cracked OLED glass', 'Degraded lithium cell', 'Unrecovered gold PCB'],
  },
  {
    id: 1,
    num: '02',
    title: 'Verified Collection',
    subtitle: 'STAGE 02 — DOORSTEP INTAKE',
    description:
      'EcoCycle routes your items to an administrator-approved regional recycler with scheduled pickup, anti-static containment, and chain-of-custody tracking.',
    bg: '#0a1c14',
    accent: '#16A34A',
    icon: PackageCheck,
    materials: ['Geo-matched partner', 'Scheduled pickup slot', 'Digital audit log'],
  },
  {
    id: 2,
    num: '03',
    title: 'Dismantling & Recycling',
    subtitle: 'STAGE 03 — 3D MATERIAL SEPARATION',
    description:
      'Devices are carefully dismantled into four verifiable streams: reusable modules, high-grade metals, isolated hazardous batteries, and refined PCB feedstock.',
    bg: '#0d2319',
    accent: '#B6F36B',
    icon: Layers,
    materials: ['Aluminum Chassis', 'Gold & Copper PCB', 'Isolated Li-Ion Cell', 'Tempered Glass'],
  },
  {
    id: 3,
    num: '04',
    title: 'A Greener Future',
    subtitle: 'STAGE 04 — CIRCULAR REBIRTH',
    description:
      'Recovered materials re-enter manufacturing, reusable hardware serves communities, and citizens earn verified Green Reward Points for every kilogram diverted.',
    bg: '#10291D',
    accent: '#B6F36B',
    icon: Recycle,
    materials: ['Secondary raw metals', 'Zero toxic leakage', 'Verified carbon savings'],
  },
];

export default function RecyclingJourneySection() {
  const containerRef = useRef(null);
  const progressRef = useRef(0);
  const [activeStage, setActiveStage] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [isMobileOrReduced, setIsMobileOrReduced] = useState(false);

  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const mobile = window.innerWidth < 1024;
      setIsMobileOrReduced(Boolean(reduced || mobile));
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (isMobileOrReduced || !containerRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: '+=2800',
        pin: true,
        scrub: 0.75,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;
          setScrollPct(Math.round(p * 100));
          const stageIdx = Math.min(3, Math.floor(p * 4));
          setActiveStage(stageIdx);
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [isMobileOrReduced]);

  const current = STAGES[activeStage];

  // Simplified interactive fallback for mobile & reduced-motion users
  if (isMobileOrReduced) {
    return (
      <section
        id="journey"
        className="relative overflow-hidden bg-[#0a1c14] py-20 px-4 sm:px-6 text-[#F1F5EB]"
      >
        <div className="bg-grain pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-4xl">
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#B6F36B]">
            Circular Transformation
          </span>
          <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
            From E-Waste to a Greener Future
          </h2>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
            {STAGES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setActiveStage(idx);
                  progressRef.current = idx / 3;
                }}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  activeStage === idx
                    ? 'border-[#B6F36B] bg-[#B6F36B] text-[#07130E]'
                    : 'border-[#F1F5EB]/20 bg-[#10291D]/60 text-[#F1F5EB]/80'
                }`}
              >
                {st.num}. {st.title}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 rounded-3xl border border-[#F1F5EB]/15 bg-[#07130E]/80 p-6">
            <div className="h-64 w-full">
              <JourneyScene progressRef={progressRef} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#B6F36B]">
                {current.subtitle}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold">{current.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-[#F1F5EB]/75">
                {current.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {current.materials.map((m) => (
                  <span
                    key={m}
                    className="rounded-full border border-[#B6F36B]/30 bg-[#10291D] px-3 py-1 text-xs font-medium text-[#B6F36B]"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="journey"
      ref={containerRef}
      style={{ backgroundColor: current.bg }}
      className="relative flex min-h-screen w-full items-center overflow-hidden text-[#F1F5EB] transition-colors duration-700"
    >
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[140px] transition-colors duration-700"
        style={{ backgroundColor: `${current.accent}1a` }}
      />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-12 items-center gap-10 px-8">
        {/* Left Narrative Column */}
        <div className="col-span-5 space-y-6">
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-[#B6F36B]/40 bg-[#B6F36B]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#B6F36B]">
              {current.subtitle}
            </span>
          </div>

          <h2 className="font-display text-5xl font-bold leading-[1.08] tracking-tight text-[#F1F5EB]">
            {current.title}
          </h2>

          <p className="text-base leading-relaxed text-[#F1F5EB]/75">{current.description}</p>

          <div className="flex flex-wrap gap-2">
            {current.materials.map((item) => (
              <span
                key={item}
                className="rounded-full border border-[#F1F5EB]/15 bg-[#10291D]/80 px-3.5 py-1.5 text-xs font-medium text-[#F1F5EB]/90"
              >
                {item}
              </span>
            ))}
          </div>

          {/* Animated Progress Indicator */}
          <div className="pt-4">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#F1F5EB]/60">
              <span>JOURNEY PROGRESS</span>
              <span className="text-[#B6F36B]">{scrollPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5EB]/10">
              <div
                className="h-full rounded-full bg-[#B6F36B] transition-all duration-150"
                style={{ width: `${Math.max(4, scrollPct)}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {STAGES.map((st, idx) => {
                const Icon = st.icon;
                const isActive = idx === activeStage;
                const isPast = idx < activeStage;
                return (
                  <div
                    key={st.id}
                    className={`rounded-xl border p-2.5 transition-all ${
                      isActive
                        ? 'border-[#B6F36B] bg-[#B6F36B]/12 text-[#F1F5EB]'
                        : isPast
                        ? 'border-[#16A34A]/50 bg-[#16A34A]/10 text-[#F1F5EB]/80'
                        : 'border-[#F1F5EB]/10 bg-transparent text-[#F1F5EB]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold">{st.num}</span>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <p className="mt-1 truncate text-[11px] font-medium">{st.title}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 3D Exploded / Interactive Canvas */}
        <div className="col-span-7 relative h-[76vh] rounded-3xl border border-[#F1F5EB]/10 bg-[#07130E]/40 backdrop-blur-xs">
          <div className="absolute left-5 top-5 z-10 flex items-center gap-2 rounded-full border border-[#F1F5EB]/15 bg-[#07130E]/70 px-3 py-1 text-[11px] font-medium text-[#F1F5EB]/70">
            <span className="h-2 w-2 rounded-full bg-[#B6F36B] animate-pulse" />
            Scroll to control 3D disassembly
          </div>
          <JourneyScene progressRef={progressRef} />
        </div>
      </div>
    </section>
  );
}
