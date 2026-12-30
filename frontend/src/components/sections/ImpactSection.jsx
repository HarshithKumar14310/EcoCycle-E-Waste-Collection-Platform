import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Recycle, Scale, ShieldCheck, Users } from 'lucide-react';

function AnimatedCounter({ value = 0, decimals = 0, suffix = '' }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const target = Number(value) || 0;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(target);
      return;
    }

    const duration = 1100;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(target * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isInView, value]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();
  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
}

function CircularProgressRing({ percent = 0, label, valueText }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div ref={ref} className="flex flex-col items-center rounded-2xl border border-[#F1F5EB]/10 bg-[#07130E]/70 p-4">
      <div className="relative h-28 w-28">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#10291D" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#B6F36B"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={isInView ? offset : circumference}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-lg font-bold text-[#F1F5EB]">{clamped.toFixed(0)}%</span>
        </div>
      </div>
      <p className="mt-2 text-xs font-semibold text-[#B6F36B]">{label}</p>
      <p className="text-[11px] text-[#F1F5EB]/65">{valueText}</p>
    </div>
  );
}

export default function ImpactSection({ stats, monthlyTrends = [], categoryStats = [], loading }) {
  const totalCollected = Number(stats?.totalCollectedKg || 0);
  const totalRecycled = Number(stats?.totalRecycledKg || 0);
  const totalReusable = Number(stats?.totalReusableKg || 0);
  const totalSafeDisposal = Number(stats?.totalSafeDisposalKg || 0);

  const recycledPct = totalCollected > 0 ? (totalRecycled / totalCollected) * 100 : 0;
  const reusablePct = totalCollected > 0 ? (totalReusable / totalCollected) * 100 : 0;
  const safePct = totalCollected > 0 ? (totalSafeDisposal / totalCollected) * 100 : 0;

  const kpis = [
    {
      label: 'E-Waste Collected',
      value: totalCollected,
      decimals: 1,
      suffix: ' kg',
      sub: 'Verified received weight',
      icon: Scale,
    },
    {
      label: 'Recycled Material',
      value: totalRecycled,
      decimals: 1,
      suffix: ' kg',
      sub: `${totalReusable} kg reusable salvaged`,
      icon: Recycle,
    },
    {
      label: 'Completed Pickups',
      value: Number(stats?.completedCollections || 0),
      decimals: 0,
      suffix: '',
      sub: 'End-to-end audited collections',
      icon: CheckCircle2,
    },
    {
      label: 'Registered Users',
      value: Number(stats?.registeredUsers || 0),
      decimals: 0,
      suffix: '',
      sub: 'Active households & businesses',
      icon: Users,
    },
    {
      label: 'Approved Recyclers',
      value: Number(stats?.approvedRecyclers || 0),
      decimals: 0,
      suffix: '',
      sub: 'Admin-verified facilities',
      icon: ShieldCheck,
    },
  ];

  return (
    <section
      id="impact"
      className="relative overflow-hidden bg-[#10291D] py-24 sm:py-32 text-[#F1F5EB]"
    >
      <div className="bg-grain pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-32 top-1/4 h-[440px] w-[440px] rounded-full bg-[#B6F36B]/10 blur-[160px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[380px] w-[380px] rounded-full bg-[#16A34A]/20 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-[#B6F36B]">
              Live MySQL Telemetry
            </span>
            <h2 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Verified Environmental Impact
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[#F1F5EB]/70 sm:text-sm">
            Every metric below is queried live from EcoCycle&apos;s verified{' '}
            <code className="text-[#B6F36B]">recycling_records</code> and database tables—zero
            estimated or fabricated figures.
          </p>
        </div>

        {/* 5 Live KPI Cards */}
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="rounded-2xl border border-[#F1F5EB]/12 bg-[#07130E]/75 p-5 backdrop-blur-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F1F5EB]/60">
                    {item.label}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B6F36B]/15 text-[#B6F36B]">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 font-display text-3xl font-bold text-[#F1F5EB]">
                  {loading ? (
                    '...'
                  ) : (
                    <AnimatedCounter
                      value={item.value}
                      decimals={item.decimals}
                      suffix={item.suffix}
                    />
                  )}
                </p>
                <p className="mt-1 text-xs text-[#F1F5EB]/55">{item.sub}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Circular Disposition Progress Rings + Charts */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 rounded-3xl border border-[#F1F5EB]/12 bg-[#07130E]/60 p-6 backdrop-blur-md">
            <h3 className="font-display text-lg font-bold text-[#F1F5EB]">
              Material Recovery Breakdown
            </h3>
            <p className="mt-1 text-xs text-[#F1F5EB]/60">
              Share of {totalCollected} kg received e-waste across verified streams
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <CircularProgressRing
                percent={recycledPct}
                label="Recycled"
                valueText={`${totalRecycled} kg`}
              />
              <CircularProgressRing
                percent={reusablePct}
                label="Reusable"
                valueText={`${totalReusable} kg`}
              />
              <CircularProgressRing
                percent={safePct}
                label="Safe Disp."
                valueText={`${totalSafeDisposal} kg`}
              />
            </div>
          </div>

          <div className="lg:col-span-4 rounded-3xl border border-[#F1F5EB]/12 bg-[#07130E]/60 p-6 backdrop-blur-md">
            <h3 className="font-display text-lg font-bold text-[#F1F5EB]">
              Monthly Recovery Trend
            </h3>
            <p className="mt-1 text-xs text-[#F1F5EB]/60">
              Verified collected vs. recycled kilograms
            </p>
            <div className="mt-4 h-56">
              {monthlyTrends.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-[#F1F5EB]/50">
                  No monthly records logged yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(241,245,235,0.08)" />
                    <XAxis dataKey="month_label" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#07130E',
                        border: '1px solid rgba(182,243,107,0.3)',
                        borderRadius: '12px',
                        color: '#F1F5EB',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="collected_kg"
                      name="Collected (kg)"
                      stroke="#B6F36B"
                      fill="#B6F36B"
                      fillOpacity={0.2}
                      strokeWidth={2.5}
                      animationDuration={1200}
                    />
                    <Area
                      type="monotone"
                      dataKey="recycled_kg"
                      name="Recycled (kg)"
                      stroke="#16A34A"
                      fill="#16A34A"
                      fillOpacity={0.25}
                      strokeWidth={2}
                      animationDuration={1200}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-3xl border border-[#F1F5EB]/12 bg-[#07130E]/60 p-6 backdrop-blur-md">
            <h3 className="font-display text-lg font-bold text-[#F1F5EB]">
              Category Volume (kg)
            </h3>
            <p className="mt-1 text-xs text-[#F1F5EB]/60">
              Submitted e-waste weight by stream
            </p>
            <div className="mt-4 h-56">
              {categoryStats.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-[#F1F5EB]/50">
                  No category data yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats.slice(0, 6)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(241,245,235,0.08)" />
                    <XAxis
                      dataKey="category_name"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10 }}
                      tickFormatter={(v) => v.split(' ')[0]}
                    />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#07130E',
                        border: '1px solid rgba(182,243,107,0.3)',
                        borderRadius: '12px',
                        color: '#F1F5EB',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="weight_kg"
                      name="Weight (kg)"
                      fill="#B6F36B"
                      radius={[6, 6, 0, 0]}
                      animationDuration={1200}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
