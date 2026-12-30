import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathByRole } from '../components/ProtectedRoute';
import { useToast } from '../context/ToastContext';
import CinematicIntro from '../components/motion/CinematicIntro';
import MagneticButton from '../components/motion/MagneticButton';
import HeroScene from '../components/three/HeroScene';
import RecyclingJourneySection from '../components/sections/RecyclingJourneySection';
import CategoryGallerySection from '../components/sections/CategoryGallerySection';
import HowItWorksSection from '../components/sections/HowItWorksSection';
import ImpactSection from '../components/sections/ImpactSection';

gsap.registerPlugin(ScrollTrigger);

const HERO_LINE_1 = ['Goodbye', 'E-Waste.'];
const HERO_LINE_2 = ['Hello', 'Green', 'Future.'];

export default function LandingPage() {
  const [publicData, setPublicData] = useState({
    stats: {
      totalCollectedKg: 0,
      totalRecycledKg: 0,
      totalReusableKg: 0,
      totalSafeDisposalKg: 0,
      approvedRecyclers: 0,
      registeredUsers: 0,
      completedCollections: 0,
    },
    categories: [],
    monthlyTrends: [],
    categoryStats: [],
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const { user } = useAuth();
  const toast = useToast();

  const heroRef = useRef(null);
  const heroScrollProgressRef = useRef(0);

  // Fetch live MySQL stats & categories
  useEffect(() => {
    api
      .get('/public/stats')
      .then(({ data }) => {
        setPublicData({
          stats: data.stats || {},
          categories: data.categories || [],
          monthlyTrends: data.monthlyTrends || [],
          categoryStats: data.categoryStats || [],
        });
      })
      .catch(() => {})
      .finally(() => setLoadingStats(false));
  }, []);

  // Lenis smooth scrolling synchronized with GSAP ScrollTrigger
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  // Track Hero scroll progress for smooth 3D scene handoff
  useEffect(() => {
    if (!heroRef.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: heroRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          heroScrollProgressRef.current = self.progress;
        },
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      toast.warning('Please fill in your name, email, and message.');
      return;
    }
    toast.success('Message received! Our EcoCycle coordination team will respond shortly.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-[#07130E] text-[#F1F5EB]">
      <CinematicIntro />

      {/* Floating Glassmorphic Studio Navbar */}
      <header className="fixed top-4 left-0 right-0 z-40 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between rounded-full border border-[#F1F5EB]/12 bg-[#07130E]/75 px-5 backdrop-blur-xl shadow-lg">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#B6F36B] text-[#07130E]">
              <Leaf className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#F1F5EB]">
              Eco<span className="text-[#B6F36B]">Cycle</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-[#F1F5EB]/75">
            <a href="#journey" className="hover:text-[#B6F36B] transition-colors">
              Journey
            </a>
            <a href="#categories" className="hover:text-[#B6F36B] transition-colors">
              Categories
            </a>
            <a href="#how-it-works" className="hover:text-[#B6F36B] transition-colors">
              Process
            </a>
            <a href="#impact" className="hover:text-[#B6F36B] transition-colors">
              Impact
            </a>
            <a href="#contact" className="hover:text-[#B6F36B] transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to={getDashboardPathByRole(user.role)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B6F36B] px-4 py-1.5 text-xs font-bold text-[#07130E] hover:bg-[#a6ea52] transition-colors"
              >
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full border border-[#F1F5EB]/20 px-4 py-1.5 text-xs font-semibold text-[#F1F5EB] hover:border-[#B6F36B] hover:text-[#B6F36B] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#B6F36B] px-4 py-1.5 text-xs font-bold text-[#07130E] hover:bg-[#a6ea52] transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: FULL-SCREEN INTERACTIVE 3D HERO */}
      <section
        ref={heroRef}
        className="relative flex min-h-screen items-center overflow-hidden bg-[#07130E] pt-20"
      >
        <div className="bg-grain pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -left-24 top-1/4 h-[520px] w-[520px] rounded-full bg-[#16A34A]/18 blur-[160px]" />
        <div className="pointer-events-none absolute right-0 bottom-0 h-[440px] w-[440px] rounded-full bg-[#B6F36B]/10 blur-[150px]" />

        {/* Interactive 3D Three.js Canvas */}
        <HeroScene scrollProgressRef={heroScrollProgressRef} />

        {/* Foreground Typography & CTAs */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#B6F36B]/30 bg-[#10291D]/80 px-4 py-1.5 text-xs font-semibold text-[#B6F36B] backdrop-blur-md"
            >
              <ShieldCheck className="h-4 w-4" />
              From Electronic Waste to a Sustainable Future
            </motion.div>

            <h1 className="mt-6 font-display text-5xl font-bold leading-[1.02] tracking-tight text-[#F1F5EB] sm:text-7xl lg:text-[5.25rem]">
              <span className="flex flex-wrap gap-x-4 overflow-hidden">
                {HERO_LINE_1.map((word, idx) => (
                  <span key={word} className="inline-block overflow-hidden">
                    <motion.span
                      className="inline-block"
                      initial={{ y: '110%' }}
                      animate={{ y: '0%' }}
                      transition={{
                        duration: 0.65,
                        delay: 0.12 + idx * 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {word}
                    </motion.span>
                  </span>
                ))}
              </span>
              <span className="mt-1 flex flex-wrap gap-x-4 overflow-hidden text-[#B6F36B]">
                {HERO_LINE_2.map((word, idx) => (
                  <span key={word} className="inline-block overflow-hidden">
                    <motion.span
                      className="inline-block"
                      initial={{ y: '110%' }}
                      animate={{ y: '0%' }}
                      transition={{
                        duration: 0.65,
                        delay: 0.28 + idx * 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {word}
                    </motion.span>
                  </span>
                ))}
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-[#F1F5EB]/75 sm:text-lg"
            >
              Connect your discarded electronics with administrator-vetted recyclers through
              doorstep pickup scheduling, exploded material traceability, and verified recovery
              metrics.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.68 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link to={user ? getDashboardPathByRole(user.role) : '/register'}>
                <MagneticButton
                  as="span"
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#B6F36B] px-7 py-3.5 text-sm font-bold text-[#07130E] shadow-[0_0_30px_rgba(182,243,107,0.3)] hover:bg-[#a6ea52]"
                >
                  Recycle Now
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </Link>

              <a href="#journey">
                <MagneticButton
                  as="span"
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[#F1F5EB]/25 bg-[#10291D]/70 px-7 py-3.5 text-sm font-semibold text-[#F1F5EB] backdrop-blur-md hover:border-[#B6F36B] hover:text-[#B6F36B]"
                >
                  Explore the Journey
                  <ArrowDown className="h-4 w-4" />
                </MagneticButton>
              </a>
            </motion.div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#F1F5EB]/50">
          <span>Scroll to Explore</span>
          <div className="h-8 w-[1px] bg-gradient-to-b from-[#B6F36B] to-transparent" />
        </div>
      </section>

      {/* SECTION 2: PINNED 3D RECYCLING JOURNEY */}
      <RecyclingJourneySection />

      {/* SECTION 3: HORIZONTAL SCROLLING E-WASTE CATEGORY GALLERY */}
      <CategoryGallerySection categories={publicData.categories} />

      {/* SECTION 4: ANIMATED HOW IT WORKS */}
      <HowItWorksSection />

      {/* SECTION 5: INTERACTIVE ENVIRONMENTAL IMPACT */}
      <ImpactSection
        stats={publicData.stats}
        monthlyTrends={publicData.monthlyTrends}
        categoryStats={publicData.categoryStats}
        loading={loadingStats}
      />

      {/* SECTION 6: CONTACT & STUDIO FOOTER */}
      <section id="contact" className="relative bg-[#07130E] py-24 text-[#F1F5EB]">
        <div className="bg-grain pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#B6F36B]">
              Coordinate With Us
            </span>
            <h2 className="mt-2 font-display text-4xl font-bold">Partner With EcoCycle</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#F1F5EB]/70">
              Schedule enterprise IT asset pickups, apply as an authorized e-waste recycler, or ask
              about compliance reporting.
            </p>
            <div className="mt-8 space-y-4 text-sm text-[#F1F5EB]/80">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#B6F36B]" />
                <span>support@ecocycle-platform.org</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#B6F36B]" />
                <span>+91-80-4000-5600</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-[#B6F36B]" />
                <span>Green Tech Hub, Indiranagar, Bengaluru 560001</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="space-y-4 rounded-3xl border border-[#F1F5EB]/12 bg-[#10291D]/60 p-6 sm:p-8 backdrop-blur-md"
          >
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-[#F1F5EB]/80">
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={contactForm.name}
                onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Jane Doe"
                className="mt-1.5 w-full rounded-xl border border-[#F1F5EB]/15 bg-[#07130E]/80 px-4 py-2.5 text-sm text-[#F1F5EB] placeholder:text-[#F1F5EB]/35 focus:border-[#B6F36B] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold text-[#F1F5EB]/80">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="jane@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#F1F5EB]/15 bg-[#07130E]/80 px-4 py-2.5 text-sm text-[#F1F5EB] placeholder:text-[#F1F5EB]/35 focus:border-[#B6F36B] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#F1F5EB]/80">
                Message
              </label>
              <textarea
                id="contact-msg"
                rows={3}
                value={contactForm.message}
                onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Tell us about your e-waste collection or partnership inquiry..."
                className="mt-1.5 w-full rounded-xl border border-[#F1F5EB]/15 bg-[#07130E]/80 px-4 py-2.5 text-sm text-[#F1F5EB] placeholder:text-[#F1F5EB]/35 focus:border-[#B6F36B] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-[#B6F36B] px-5 py-3 text-sm font-bold text-[#07130E] hover:bg-[#a6ea52] transition-colors"
            >
              Send Inquiry
            </button>
          </form>
        </div>
      </section>

      <footer className="border-t border-[#F1F5EB]/10 bg-[#07130E] py-8 text-xs text-[#F1F5EB]/55">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#B6F36B]" />
            <span className="font-display font-bold text-[#F1F5EB]">EcoCycle</span>
            <span>— From Electronic Waste to a Sustainable Future</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/login/user" className="hover:text-[#B6F36B]">
              User Login
            </Link>
            <Link to="/login/recycler" className="hover:text-[#B6F36B]">
              Recycler Login
            </Link>
            <Link to="/login/admin" className="hover:text-[#B6F36B]">
              Admin Login
            </Link>
            <Link to="/register" className="hover:text-[#B6F36B]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
