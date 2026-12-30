import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const GALLERY_CATEGORIES = [
  {
    key: 'smartphones',
    title: 'Smartphones',
    dbSlug: 'mobile-phones',
    subtitle: 'Precious metals & OLED glass',
    points: '25 pts/kg',
    hazard: 'HIGH',
    renderVisual: () => (
      <svg viewBox="0 0 320 200" className="h-full w-full">
        <defs>
          <linearGradient id="phoneBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="phoneGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B6F36B" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="#07130E" />
        <ellipse cx="160" cy="170" rx="90" ry="14" fill="#B6F36B" opacity="0.12" />
        <g transform="translate(115, 18) rotate(-8 45 80)">
          <rect x="0" y="0" width="90" height="162" rx="16" fill="url(#phoneBody)" stroke="#475569" strokeWidth="1.5" />
          <rect x="6" y="7" width="78" height="148" rx="12" fill="#050d09" />
          <rect x="6" y="7" width="78" height="148" rx="12" fill="url(#phoneGlow)" />
          <rect x="30" y="13" width="30" height="5" rx="2.5" fill="#1e293b" />
          <circle cx="45" cy="82" r="22" fill="none" stroke="#B6F36B" strokeWidth="2" strokeDasharray="48 16" />
          <path d="M45 68 L52 78 H47 V92 H43 V78 H38 Z" fill="#B6F36B" />
          <line x1="18" y1="126" x2="72" y2="126" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" />
        </g>
        <g transform="translate(178, 45) rotate(12 36 62)" opacity="0.88">
          <rect x="0" y="0" width="72" height="128" rx="13" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          <circle cx="22" cy="22" r="7" fill="#07130E" stroke="#B6F36B" strokeWidth="1.2" />
          <circle cx="22" cy="39" r="7" fill="#07130E" stroke="#16A34A" strokeWidth="1.2" />
        </g>
      </svg>
    ),
  },
  {
    key: 'computers',
    title: 'Computers',
    dbSlug: 'computers-and-laptops',
    subtitle: 'Laptops, CPUs & workstations',
    points: '20 pts/kg',
    hazard: 'MEDIUM',
    renderVisual: () => (
      <svg viewBox="0 0 320 200" className="h-full w-full">
        <defs>
          <linearGradient id="laptopAlu" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="#07130E" />
        <ellipse cx="160" cy="172" rx="115" ry="12" fill="#16A34A" opacity="0.16" />
        {/* Screen */}
        <g transform="translate(66, 26)">
          <rect x="0" y="0" width="188" height="114" rx="8" fill="url(#laptopAlu)" stroke="#94a3b8" strokeWidth="1" />
          <rect x="7" y="7" width="174" height="100" rx="4" fill="#06110c" />
          <circle cx="94" cy="57" r="28" fill="none" stroke="#16A34A" strokeWidth="2" />
          <circle cx="94" cy="57" r="18" fill="none" stroke="#B6F36B" strokeWidth="2.5" strokeDasharray="70 30" />
          <rect x="24" y="24" width="38" height="6" rx="3" fill="#B6F36B" opacity="0.7" />
          <rect x="24" y="36" width="24" height="4" rx="2" fill="#16A34A" opacity="0.7" />
        </g>
        {/* Base */}
        <polygon points="44,142 276,142 294,162 26,162" fill="#334155" stroke="#64748b" strokeWidth="1" />
        <rect x="130" y="152" width="60" height="5" rx="2.5" fill="#0f172a" />
      </svg>
    ),
  },
  {
    key: 'batteries',
    title: 'Batteries',
    dbSlug: 'batteries',
    subtitle: 'Lithium-ion & UPS packs',
    points: '30 pts/kg',
    hazard: 'HIGH',
    renderVisual: () => (
      <svg viewBox="0 0 320 200" className="h-full w-full">
        <rect width="320" height="200" fill="#07130E" />
        <ellipse cx="160" cy="170" rx="100" ry="14" fill="#B6F36B" opacity="0.14" />
        {[82, 134, 186].map((x, idx) => (
          <g key={x} transform={`translate(${x}, ${44 + (idx % 2) * 10})`}>
            <rect x="12" y="-8" width="20" height="8" rx="2" fill="#B6F36B" />
            <rect x="0" y="0" width="44" height="108" rx="8" fill="#10291D" stroke="#16A34A" strokeWidth="1.5" />
            <rect x="6" y="18" width="32" height="72" rx="4" fill="#07130E" />
            <rect x="10" y={idx === 1 ? 30 : 48} width="24" height={idx === 1 ? 56 : 38} rx="3" fill={idx === 1 ? '#B6F36B' : '#16A34A'} opacity="0.85" />
            <path d="M23 42 L17 56 H23 L21 68 L29 52 H23 Z" fill="#F1F5EB" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    key: 'televisions',
    title: 'Televisions',
    dbSlug: 'televisions',
    subtitle: 'OLED, LED & display panels',
    points: '15 pts/kg',
    hazard: 'HIGH',
    renderVisual: () => (
      <svg viewBox="0 0 320 200" className="h-full w-full">
        <defs>
          <linearGradient id="tvScreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10291D" />
            <stop offset="60%" stopColor="#07130E" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <rect width="320" height="200" fill="#07130E" />
        <rect x="42" y="28" width="236" height="126" rx="6" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
        <rect x="48" y="34" width="224" height="114" rx="3" fill="url(#tvScreen)" />
        <path d="M70 115 Q 130 65 180 95 T 255 60" fill="none" stroke="#B6F36B" strokeWidth="2.5" opacity="0.8" />
        <rect x="148" y="154" width="24" height="14" fill="#334155" />
        <rect x="112" y="168" width="96" height="6" rx="3" fill="#475569" />
      </svg>
    ),
  },
  {
    key: 'circuit-boards',
    title: 'Circuit Boards',
    dbSlug: 'other-electronics',
    subtitle: 'PCBs, silicon & gold traces',
    points: '10 pts/kg',
    hazard: 'MEDIUM',
    renderVisual: () => (
      <svg viewBox="0 0 320 200" className="h-full w-full">
        <rect width="320" height="200" fill="#07130E" />
        <g transform="translate(46, 28)">
          <rect x="0" y="0" width="228" height="144" rx="10" fill="#10291D" stroke="#16A34A" strokeWidth="1.5" />
          <path d="M24 34 H82 L98 50 H126" stroke="#B6F36B" strokeWidth="2" fill="none" />
          <path d="M24 108 H76 L92 92 H126" stroke="#16A34A" strokeWidth="2" fill="none" />
          <path d="M204 42 H154 L142 54" stroke="#B6F36B" strokeWidth="2" fill="none" />
          <path d="M204 104 H158 L142 88" stroke="#B6F36B" strokeWidth="2" fill="none" />
          <rect x="92" y="48" width="46" height="46" rx="4" fill="#07130E" stroke="#B6F36B" strokeWidth="1.5" />
          <rect x="103" y="59" width="24" height="24" rx="2" fill="#16A34A" opacity="0.7" />
          <circle cx="24" cy="34" r="4" fill="#B6F36B" />
          <circle cx="24" cy="108" r="4" fill="#16A34A" />
          <circle cx="204" cy="42" r="4" fill="#B6F36B" />
          <circle cx="204" cy="104" r="4" fill="#B6F36B" />
          <rect x="168" y="64" width="24" height="16" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
        </g>
      </svg>
    ),
  },
  {
    key: 'accessories',
    title: 'Electronic Accessories',
    dbSlug: 'chargers-and-accessories',
    subtitle: 'Chargers, cables & audio',
    points: '12 pts/kg',
    hazard: 'LOW',
    renderVisual: () => (
      <svg viewBox="0 0 320 200" className="h-full w-full">
        <rect width="320" height="200" fill="#07130E" />
        <path d="M60 148 C 90 148, 95 75, 138 75 C 175 75, 175 130, 214 130" fill="none" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
        <rect x="44" y="132" width="32" height="32" rx="6" fill="#1e293b" stroke="#B6F36B" strokeWidth="1.5" />
        <rect x="208" y="114" width="52" height="32" rx="8" fill="#10291D" stroke="#B6F36B" strokeWidth="1.5" />
        <circle cx="234" cy="130" r="6" fill="#B6F36B" />
        <circle cx="155" cy="64" r="24" fill="none" stroke="#94a3b8" strokeWidth="6" />
        <rect x="124" y="62" width="14" height="26" rx="6" fill="#1e293b" stroke="#B6F36B" strokeWidth="1.2" />
        <rect x="172" y="62" width="14" height="26" rx="6" fill="#1e293b" stroke="#B6F36B" strokeWidth="1.2" />
      </svg>
    ),
  },
];

function TiltCategoryCard({ item, dbCategory, onSelect }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });

  const handleMouseMove = (e) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 10,
      ry: (x - 0.5) * 12,
      mx: x * 100,
      my: y * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50 });
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => onSelect(dbCategory?.id || '', item.dbSlug)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 0.2s ease-out',
      }}
      className="group relative flex w-[300px] sm:w-[340px] shrink-0 flex-col overflow-hidden rounded-3xl border border-[#F1F5EB]/12 bg-[#10291D]/80 text-left shadow-2xl focus:outline-none focus:ring-2 focus:ring-[#B6F36B]"
    >
      {/* Cursor-responsive spotlight */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(280px circle at ${tilt.mx}% ${tilt.my}%, rgba(182, 243, 107, 0.16), transparent 70%)`,
        }}
      />

      {/* Image / Studio Visual with Hover Zoom */}
      <div className="relative h-48 w-full overflow-hidden border-b border-[#F1F5EB]/10 bg-[#07130E]">
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-110">
          {item.renderVisual()}
        </div>
        <span className="absolute left-4 top-4 rounded-full border border-[#B6F36B]/40 bg-[#07130E]/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B6F36B] backdrop-blur-xs">
          {dbCategory?.points_per_kg ? `${dbCategory.points_per_kg} pts/kg` : item.points}
        </span>
      </div>

      {/* Card Body */}
      <div className="relative z-20 flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-[#F1F5EB] transition-transform duration-300 group-hover:translate-x-1">
              {item.title}
            </h3>
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F1F5EB]/20 text-[#F1F5EB]/70 transition-all group-hover:border-[#B6F36B] group-hover:bg-[#B6F36B] group-hover:text-[#07130E]">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-1 text-xs font-medium text-[#B6F36B]/85">{item.subtitle}</p>
          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#F1F5EB]/65">
            {dbCategory?.description || 'Certified safe dismantling, component recovery, and responsible disposal.'}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#F1F5EB]/10 pt-3 text-[11px] font-semibold uppercase tracking-wider text-[#F1F5EB]/60">
          <span>Recycle Now</span>
          <span className="text-[#B6F36B]">Hazard: {dbCategory?.hazard_level || item.hazard}</span>
        </div>
      </div>
    </button>
  );
}

export default function CategoryGallerySection({ categories = [] }) {
  const trackRef = useRef(null);
  const triggerRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleSelectCategory = (categoryId, slug) => {
    const targetUrl = categoryId
      ? `/user/submit?categoryId=${categoryId}`
      : `/user/submit?categorySlug=${slug}`;
    if (user?.role === 'USER') {
      navigate(targetUrl);
    } else if (user) {
      navigate('/user/submit');
    } else {
      navigate(`/register?next=${encodeURIComponent(targetUrl)}`);
    }
  };

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.innerWidth < 1024;
    if (reduced || mobile || !trackRef.current || !triggerRef.current) return;

    const ctx = gsap.context(() => {
      const track = trackRef.current;
      const getScrollAmount = () => -(track.scrollWidth - window.innerWidth + 140);

      gsap.to(track, {
        x: getScrollAmount,
        ease: 'none',
        scrollTrigger: {
          trigger: triggerRef.current,
          start: 'top top',
          end: () => `+=${Math.max(800, track.scrollWidth - window.innerWidth + 320)}`,
          pin: true,
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });
    }, triggerRef);

    return () => ctx.revert();
  }, []);

  const scrollMobileTrack = (dir) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <section
      id="categories"
      ref={triggerRef}
      className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[#07130E] py-20 text-[#F1F5EB]"
    >
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute left-1/3 top-0 h-96 w-96 rounded-full bg-[#B6F36B]/8 blur-[150px]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#B6F36B]">
              Accepted Streams
            </span>
            <h2 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Select What You&apos;re Recycling
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#F1F5EB]/70">
              Click any category card to launch the interactive pickup submission wizard with your
              device stream pre-selected.
            </p>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => scrollMobileTrack(-1)}
              className="rounded-full border border-[#F1F5EB]/20 p-2.5 text-[#F1F5EB] hover:border-[#B6F36B]"
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollMobileTrack(1)}
              className="rounded-full border border-[#F1F5EB]/20 p-2.5 text-[#F1F5EB] hover:border-[#B6F36B]"
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Track */}
      <div className="relative mt-10 w-full overflow-x-auto lg:overflow-visible px-4 sm:px-8 lg:px-16">
        <div ref={trackRef} className="flex gap-6 pb-4">
          {GALLERY_CATEGORIES.map((item) => {
            const dbCat = categories.find((c) => c.slug === item.dbSlug);
            return (
              <TiltCategoryCard
                key={item.key}
                item={item}
                dbCategory={dbCat}
                onSelect={handleSelectCategory}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
