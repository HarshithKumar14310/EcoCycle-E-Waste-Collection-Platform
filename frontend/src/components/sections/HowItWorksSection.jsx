import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    title: 'Submit',
    tagline: 'Catalog Your Devices',
    desc: 'Select categories, log item condition & approximate weight, and upload a reference photo in seconds.',
    renderIllustration: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-28">
        <rect x="20" y="14" width="80" height="62" rx="10" fill="#10291D" stroke="#16A34A" strokeWidth="1.5" />
        <path
          className="draw-icon"
          d="M36 36 L52 36 M36 48 L76 48 M36 60 L64 60"
          stroke="#B6F36B"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="84" cy="30" r="10" fill="#B6F36B" fillOpacity="0.18" stroke="#B6F36B" strokeWidth="1.5" />
        <path d="M84 26 V34 M80 30 H88" stroke="#B6F36B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Match',
    tagline: 'Verified Partner Routing',
    desc: 'Our geo-matching engine scores administrator-approved recyclers by city, pincode, radius, and device stream.',
    renderIllustration: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-28">
        <circle cx="60" cy="45" r="30" fill="#10291D" stroke="#16A34A" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="60" cy="45" r="16" fill="#16A34A" fillOpacity="0.2" stroke="#B6F36B" strokeWidth="1.5" />
        <path
          className="draw-icon"
          d="M60 27 C52 27 46 33 46 41 C46 51 60 63 60 63 C60 63 74 51 74 41 C74 33 68 27 60 27 Z"
          fill="none"
          stroke="#B6F36B"
          strokeWidth="2"
        />
        <circle cx="60" cy="41" r="4" fill="#B6F36B" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Collect',
    tagline: 'Doorstep Scheduled Pickup',
    desc: 'Confirm the proposed pickup date & time slot. Certified collectors arrive with anti-static containment.',
    renderIllustration: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-28">
        <rect x="16" y="28" width="54" height="34" rx="6" fill="#10291D" stroke="#16A34A" strokeWidth="1.5" />
        <path d="M70 36 H92 L102 48 V62 H70 Z" fill="#10291D" stroke="#B6F36B" strokeWidth="1.5" />
        <circle cx="34" cy="64" r="7" fill="#07130E" stroke="#B6F36B" strokeWidth="2" />
        <circle cx="86" cy="64" r="7" fill="#07130E" stroke="#B6F36B" strokeWidth="2" />
        <path className="draw-icon" d="M28 45 H56" stroke="#B6F36B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    num: '04',
    title: 'Recycle',
    tagline: 'Audited Material Recovery',
    desc: 'Recyclers log reusable, recycled, and safe-disposal weights—unlocking your Green Reward Points.',
    renderIllustration: () => (
      <svg viewBox="0 0 120 90" className="h-20 w-28">
        <circle cx="60" cy="45" r="28" fill="#10291D" stroke="#16A34A" strokeWidth="1.5" />
        <path
          className="draw-icon"
          d="M60 22 L70 34 H64 V46 H56 V34 H50 Z M40 58 L46 42 L53 47 L60 39 L65 44 L58 53 L64 58 Z"
          fill="none"
          stroke="#B6F36B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export default function HowItWorksSection() {
  const sectionRef = useRef(null);
  const pathRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !sectionRef.current || !pathRef.current) return;

    const length = pathRef.current.getTotalLength();
    gsap.set(pathRef.current, { strokeDasharray: length, strokeDashoffset: length });

    const ctx = gsap.context(() => {
      gsap.to(pathRef.current, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 72%',
          end: 'bottom 75%',
          scrub: 0.6,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#07130E] py-24 sm:py-32 text-[#F1F5EB]"
    >
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute right-0 top-12 h-96 w-96 rounded-full bg-[#16A34A]/10 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-xs font-bold uppercase tracking-[0.25em] text-[#B6F36B]"
          >
            Connected 4-Stage Pipeline
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl"
          >
            Submit → Match → Collect → Recycle
          </motion.h2>
          <p className="mt-4 text-sm leading-relaxed text-[#F1F5EB]/70 sm:text-base">
            Every collection request moves cleanly through a verifiable, transaction-backed pipeline
            from your doorstep to certified material recovery.
          </p>
        </div>

        {/* Desktop Glowing Animated Connector Path */}
        <div className="relative mt-16">
          <svg
            viewBox="0 0 1200 100"
            className="pointer-events-none absolute left-0 top-16 hidden w-full lg:block"
            preserveAspectRatio="none"
          >
            <path
              d="M 120 50 C 260 10, 340 90, 460 50 C 580 10, 660 90, 780 50 C 900 10, 980 90, 1080 50"
              fill="none"
              stroke="#10291D"
              strokeWidth="3"
            />
            <path
              ref={pathRef}
              d="M 120 50 C 260 10, 340 90, 460 50 C 580 10, 660 90, 780 50 C 900 10, 980 90, 1080 50"
              fill="none"
              stroke="#B6F36B"
              strokeWidth="3"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 8px rgba(182, 243, 107, 0.7))' }}
            />
          </svg>

          <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 28, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="group relative rounded-3xl border border-[#F1F5EB]/12 bg-[#10291D]/65 p-6 backdrop-blur-md transition-colors hover:border-[#B6F36B]/50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-widest text-[#B6F36B]">
                    STEP {step.num}
                  </span>
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B6F36B] ring-4 ring-[#B6F36B]/20" />
                </div>

                <div className="my-5 flex justify-center transition-transform duration-300 group-hover:scale-105">
                  {step.renderIllustration()}
                </div>

                <h3 className="font-display text-2xl font-bold text-[#F1F5EB]">{step.title}</h3>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
                  {step.tagline}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#F1F5EB]/70">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
