import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { RefreshCw, BrainCircuit, Users2, Mic, CheckCircle2 } from 'lucide-react';
import AgentMockup from '@/components/AgentMockup';

const Features: React.FC = () => {
    const [activeTab, setActiveTab] = useState(0);
    const containerRef = useRef(null);

    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start start", "end end"]
    });

    const solutions = [
        {
            icon: RefreshCw,
            title: "Living Itinerary",
            subtitle: "Dynamic Re-Planning Engine",
            description: "Real-time event loop monitors flight delays, weather shifts, and local events to automatically re-plan your downstream schedule in under 60 seconds.",
            color: "brand",
            gradient: "from-brand-500 to-brand-600",
            benefits: ["Sub-60s Re-Plan", "Flight Status Loop", "Weather Adaptation"]
        },
        {
            icon: BrainCircuit,
            title: "Deep Personalization",
            subtitle: "Persistent Memory Profile",
            description: "User profile agent learns your travel pace, cuisine preferences, accommodation tier, and budget ceilings over time for tailored itineraries.",
            color: "brand",
            gradient: "from-brand-500 to-brand-600",
            benefits: ["Memory Profile", "Pace Control", "Budget Filtering"]
        },
        {
            icon: Users2,
            title: "Multi-Agent Swarm",
            subtitle: "Specialist Agent Mesh",
            description: "Dedicated AI agents for Flights, Hotels, POIs, Weather, Budget, and Transit operate in parallel under central orchestration.",
            color: "brand",
            gradient: "from-brand-500 to-brand-600",
            benefits: ["Orchestrator Router", "6 Specialist Agents", "Parallel Execution"]
        },
        {
            icon: Mic,
            title: "Voice & Group Intelligence",
            subtitle: "Hands-Free & Consensus AI",
            description: "Supports Web Speech API voice input alongside AI-mediated group preference aggregation and budget splitting.",
            color: "brand",
            gradient: "from-brand-500 to-brand-600",
            benefits: ["Text + Voice STT", "Group Consensus", "Budget Splitter"]
        }
    ];

    const colorMap: Record<string, { text: string; bg: string; border: string; glow: string }> = {
        brand: { text: "text-brand-600", bg: "bg-brand-50", border: "border-brand-200", glow: "shadow-brand-500/20" },
    };

    useMotionValueEvent(scrollYProgress, "change", (latest) => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
        const index = Math.min(
            Math.floor(latest * solutions.length),
            solutions.length - 1
        );
        setActiveTab(index);
    });

    return (
        <section
            id="features"
            ref={containerRef}
            className="relative h-auto lg:h-[300vh] bg-white border-t border-slate-200"
        >
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 -left-32 w-96 h-96 bg-brand-500/5 rounded-md blur-3xl" />
                <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-brand-400/5 rounded-md blur-3xl" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-brand-500/3 to-transparent rounded-md" />
            </div>

            <div className="relative lg:sticky top-0 h-auto lg:h-screen flex flex-col justify-center overflow-hidden py-10 md:py-14 lg:py-0">
                <div className="w-full mx-auto">

                    <div className="text-left mb-4 lg:mb-8">
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            className="inline-flex items-center gap-2 py-1.5 mb-2"
                        >
                            <div className="w-12 h-0.5 bg-brand-500" />
                            <span className="text-xs font-bold uppercase tracking-widest text-slate-700">The Solution</span>
                        </motion.div>

                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-[1.15] mb-2"
                        >
                            Intelligent travel planning{' '}
                            <br className="hidden md:block" />
                            <span className="relative">
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-brand-500 animate-gradient">
                                    powered by Multi-Agent AI.
                                </span>
                            </span>
                        </motion.h2>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.1 }}
                            className="text-sm md:text-base text-slate-500 leading-relaxed max-w-xl"
                        >
                            Sophisticated multi-agent swarm that turns hours of fragmented planning into a seamless, living itinerary.
                        </motion.p>
                    </div>

                    {/* Mobile Layout */}
                    <div className="lg:hidden">
                        <div className="h-[280px] sm:h-[340px] mb-4 relative">
                            <div className="absolute inset-0 bg-gradient-to-b from-brand-500/5 to-transparent rounded-md -z-10 opacity-50" />
                            <AgentMockup />
                        </div>

                        <div className="flex flex-row gap-2 w-full justify-between overflow-x-auto mt-6 mb-3 no-scrollbar">
                            {solutions.map((solution, index) => (
                                <button
                                    key={index}
                                    onClick={() => setActiveTab(index)}
                                    className={`flex-1 items-center gap-2 px-3 py-1.5 rounded-md whitespace-nowrap transition-all shrink-0 cursor-pointer ${activeTab === index
                                        ? `bg-gradient-to-r ${solution.gradient} text-white shadow-sm`
                                        : 'bg-white border border-slate-200 text-slate-600'
                                        }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <solution.icon size={14} />
                                        <span className="text-xs font-semibold">{solution.title}</span>
                                    </div>
                                </button>
                            ))}
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.2 }}
                                className="bg-white rounded-md border border-slate-200 p-3.5 shadow-xs"
                            >
                                <div className="flex items-center gap-2.5 mb-2.5">
                                    <div className={`h-9 w-9 rounded-md bg-gradient-to-br ${solutions[activeTab].gradient} flex items-center justify-center text-white shadow-sm`}>
                                        {React.createElement(solutions[activeTab].icon, { size: 16 })}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-sm text-slate-900">{solutions[activeTab].title}</h3>
                                        <p className="text-[10px] text-brand-600 font-medium uppercase tracking-wide">{solutions[activeTab].subtitle}</p>
                                    </div>
                                </div>

                                <p className="text-xs text-slate-600 leading-relaxed mb-3">
                                    {solutions[activeTab].description}
                                </p>

                                <div className="grid grid-cols-3 gap-1.5">
                                    {solutions[activeTab].benefits.map((benefit, idx) => (
                                        <div key={idx} className="flex flex-col items-center text-center p-1.5 bg-slate-50 rounded-md">
                                            <CheckCircle2 size={12} className="text-brand-500 mb-0.5" />
                                            <span className="text-[9px] font-medium text-slate-600 leading-tight">{benefit}</span>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        </AnimatePresence>

                        <div className="flex justify-center gap-1.5 mt-3">
                            {solutions.map((_, index) => (
                                <button
                                    key={index}
                                    onClick={() => setActiveTab(index)}
                                    className={`h-1.5 rounded-md transition-all cursor-pointer ${index === activeTab
                                        ? 'w-6 bg-brand-500'
                                        : 'w-1.5 bg-slate-200'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden lg:grid grid-cols-12 gap-8 items-center min-h-[440px]">
                        <div className="col-span-4 flex flex-col gap-2.5">
                            {solutions.map((solution, index) => {
                                const isActive = activeTab === index;
                                const colors = colorMap[solution.color];

                                return (
                                    <motion.button
                                        key={index}
                                        onClick={() => setActiveTab(index)}
                                        whileHover={{ x: isActive ? 0 : 4 }}
                                        className={`group relative flex items-start rounded-md text-left transition-all duration-300 cursor-pointer ${isActive
                                            ? `bg-white ring-1 ring-slate-200 shadow-lg ${colors.glow}`
                                            : "opacity-70 hover:opacity-100 hover:bg-white/60"
                                            } gap-3.5 p-3.5`}
                                    >
                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-all duration-300 ${isActive
                                            ? `bg-gradient-to-br ${solution.gradient} text-white shadow-md`
                                            : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                                            }`}>
                                            <solution.icon className="h-4 w-4" strokeWidth={isActive ? 2.5 : 2} />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h3 className={`font-bold text-sm transition-colors ${isActive ? "text-slate-900" : "text-slate-600"
                                                    }`}>
                                                    {solution.title}
                                                </h3>
                                                {isActive && (
                                                    <motion.span
                                                        initial={{ scale: 0 }}
                                                        animate={{ scale: 1 }}
                                                        className={`text-[9px] font-bold ${colors.text} ${colors.bg} px-1.5 py-0.5 rounded-md`}
                                                    >
                                                        ACTIVE
                                                    </motion.span>
                                                )}
                                            </div>

                                            <AnimatePresence mode="wait">
                                                {isActive && (
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={{ duration: 0.2 }}
                                                    >
                                                        <p className="text-xs text-slate-500 leading-relaxed mt-1.5 mb-2.5">
                                                            {solution.description}
                                                        </p>
                                                        <div className="flex flex-wrap gap-1">
                                                            {solution.benefits.map((benefit, idx) => (
                                                                <motion.span
                                                                    key={idx}
                                                                    initial={{ opacity: 0, scale: 0.8 }}
                                                                    animate={{ opacity: 1, scale: 1 }}
                                                                    transition={{ delay: idx * 0.05 }}
                                                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-50 text-[10px] font-medium text-slate-600 border border-slate-100"
                                                                >
                                                                    <CheckCircle2 size={10} className={colors.text} />
                                                                    {benefit}
                                                                </motion.span>
                                                            ))}
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>

                                        {isActive && (
                                            <motion.div
                                                layoutId="solution-active-indicator"
                                                className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-gradient-to-b ${solution.gradient}`}
                                            />
                                        )}
                                    </motion.button>
                                );
                            })}

                            <div className="mt-3 flex items-center gap-2 px-2">
                                {solutions.map((_, index) => (
                                    <motion.div
                                        key={index}
                                        className={`h-1.5 rounded-md transition-all duration-300 ${index === activeTab
                                            ? `flex-1 bg-gradient-to-r ${solutions[activeTab].gradient}`
                                            : 'w-1.5 bg-slate-200'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="col-span-8 relative h-[440px]">
                            <motion.div
                                className={`absolute -inset-4 rounded-md bg-gradient-to-br ${solutions[activeTab].gradient} opacity-5 blur-2xl transition-all duration-500 pointer-events-none`}
                                key={activeTab}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 0.05 }}
                            />
                            <div className="relative z-10 h-full">
                                <AgentMockup />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Features;
