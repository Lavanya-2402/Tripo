import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'framer-motion';
import { Clock, Layers, Ghost, AlertTriangle, TrendingDown } from 'lucide-react';

const ProblemSection: React.FC = () => {
    const [activeIndex, setActiveIndex] = useState(0);
    const containerRef = useRef(null);

    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start start", "end end"]
    });

    const problems = [
        {
            id: "01",
            title: "The 5-Tab Problem",
            desc: "Travelers are forced to open 5+ browser tabs simultaneously—flights, hotels, attractions, weather, and group chats—leading to 10-15 hours of manual effort.",
            stat: "72%",
            statLabel: "Use 3+ Platforms",
            icon: Layers,
            color: "red"
        },
        {
            id: "02",
            title: "Static Itineraries Fail",
            desc: "When a flight delays or weather turns bad, static itinerary apps completely break. No traditional travel tool auto-replans downstream schedules.",
            stat: "58%",
            statLabel: "Face Disruptions",
            icon: Ghost,
            color: "orange"
        },
        {
            id: "03",
            title: "Siloed Ecosystems",
            desc: "Airlines, hotel apps, and transport services operate in total isolation. A change in your flight time won't update your hotel check-in or dinner reservation.",
            stat: "15hrs",
            statLabel: "Wasted/Trip",
            icon: Clock,
            color: "amber"
        },
        {
            id: "04",
            title: "Generic AI Chatbots",
            desc: "Current AI companions generate one-size-fits-all itineraries. They ignore travel pace, dietary restrictions, accessibility, and real-time live availability.",
            stat: "21%",
            statLabel: "Single App Use",
            icon: TrendingDown,
            color: "red"
        },
        {
            id: "05",
            title: "Group Travel Chaos",
            desc: "Coordinating group preferences across multiple people leads to endless back-and-forth messaging without intelligent consensus or budget splitting.",
            stat: "0%",
            statLabel: "Auto-Consensus",
            icon: AlertTriangle,
            color: "orange"
        }
    ];

    const colorVariants: Record<string, { icon: string; stat: string; border: string; glow: string; bg: string }> = {
        red: {
            icon: "bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg shadow-red-500/30",
            stat: "text-red-600",
            border: "border-red-200",
            glow: "shadow-red-500/10",
            bg: "bg-red-50"
        },
        orange: {
            icon: "bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/30",
            stat: "text-orange-600",
            border: "border-orange-200",
            glow: "shadow-orange-500/10",
            bg: "bg-orange-50"
        },
        amber: {
            icon: "bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-lg shadow-amber-500/30",
            stat: "text-amber-600",
            border: "border-amber-200",
            glow: "shadow-amber-500/10",
            bg: "bg-amber-50"
        }
    };

    useMotionValueEvent(scrollYProgress, "change", (latest) => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
        const index = Math.min(
            Math.floor(latest * problems.length),
            problems.length - 1
        );
        setActiveIndex(index);
    });

    const getNextProblems = () => {
        const next1 = (activeIndex + 1) % problems.length;
        return [problems[next1]];
    };

    const nextProblems = getNextProblems();

    return (
        <section
            id="problem"
            ref={containerRef}
            className="relative h-auto lg:h-[300vh] bg-gradient-to-b from-slate-50 via-white to-slate-50 border-t border-slate-200"
        >
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-500/3 rounded-md blur-3xl" />
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-orange-500/3 rounded-md blur-3xl" />
            </div>

            <div className="relative lg:sticky top-0 h-auto lg:h-screen flex flex-col justify-center py-10 md:py-16 lg:py-0 overflow-hidden">
                <div className="w-full mx-auto relative">

                    {/* Mobile Layout */}
                    <div className="lg:hidden">
                        <div className="mb-6">
                            <div className="inline-flex items-center gap-2 mb-3">
                                <div className="w-10 h-0.5 bg-red-500" />
                                <span className="text-[10px] font-bold uppercase tracking-widest text-red-500">The Problem</span>
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight mb-2">
                                Travel planning is{' '}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-orange-500">
                                    fragmented.
                                </span>
                            </h2>
                            <p className="text-slate-500 text-sm leading-relaxed">
                                High manual effort, zero real-time adaptation. The status quo is broken.
                            </p>
                        </div>

                        <div className="flex gap-3 overflow-x-auto pb-4 mb-4 -mx-4 px-4 no-scrollbar">
                            {problems.slice(0, 4).map((item, index) => {
                                const colors = colorVariants[item.color];
                                return (
                                    <div key={index} className="flex-shrink-0 bg-white rounded-md p-3 border border-slate-200 shadow-sm min-w-[120px]">
                                        <div className={`text-2xl font-bold ${colors.stat} mb-1`}>{item.stat}</div>
                                        <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide">{item.statLabel}</div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="space-y-2">
                            {problems.map((item, index) => {
                                const colors = colorVariants[item.color];
                                return (
                                    <div key={index} className="bg-white rounded-md p-3 border border-slate-100 shadow-sm flex items-center gap-3">
                                        <div className={`w-9 h-9 rounded-md ${colors.icon} flex items-center justify-center shrink-0`}>
                                            <item.icon size={16} strokeWidth={2} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-sm font-bold text-slate-900 truncate">{item.title}</h3>
                                            <p className="text-[11px] text-slate-400 truncate">{item.desc}</p>
                                        </div>
                                        <div className={`text-base font-bold ${colors.stat} shrink-0`}>{item.stat}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden lg:grid grid-cols-2 gap-16 items-center min-h-[500px]">

                        {/* Left: Sticky Header */}
                        <div className="self-center">
                            <motion.div
                                initial={{ opacity: 0, x: -10 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                className="inline-flex items-center gap-2.5 py-2.5 mb-5"
                            >
                                <div className="w-16 h-0.5 bg-red-700" />
                                <span className="text-xs font-bold uppercase tracking-widest text-red-500">The Problem</span>
                            </motion.div>

                            <motion.h2
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                className="text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-[1.1] mb-5"
                            >
                                Travel planning is{' '}
                                <br />
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-red-500 to-orange-500">
                                    fundamentally broken.
                                </span>
                            </motion.h2>

                            <motion.p
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: 0.1 }}
                                className="text-slate-500 text-lg leading-relaxed max-w-md mb-8"
                            >
                                Travelers waste 10–15 hours juggling 5+ apps only to face static plans that fail when flight delays or weather strikes.
                            </motion.p>

                            {/* Code Block */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: 0.2 }}
                                className="bg-slate-900 rounded-md p-6 font-mono text-xs border border-slate-800 shadow-2xl shadow-slate-900/50 relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-md blur-2xl" />
                                <div className="flex gap-2 mb-4 border-b border-slate-700/50 pb-3">
                                    <div className="w-3 h-3 rounded-md bg-red-500 shadow-lg shadow-red-500/50"></div>
                                    <div className="w-3 h-3 rounded-md bg-yellow-500 shadow-lg shadow-yellow-500/50"></div>
                                    <div className="w-3 h-3 rounded-md bg-green-500 shadow-lg shadow-green-500/50"></div>
                                    <span className="ml-auto text-slate-600 text-[10px]">legacy_travel_flow.js</span>
                                </div>
                                <div className="space-y-1.5 text-slate-400 relative">
                                    <p><span className="text-purple-400">while</span> <span className="text-slate-500">(</span><span className="text-cyan-400">planning_trip</span><span className="text-slate-500">)</span> {"{"}</p>
                                    <p className="pl-4"><span className="text-yellow-400">open_tabs</span><span className="text-slate-500">(</span><span className="text-green-400">5_different_apps</span><span className="text-slate-500">);</span></p>
                                    <p className="pl-4"><span className="text-yellow-400">manual_copy_paste</span><span className="text-slate-500">(</span><span className="text-orange-400">15_hours</span><span className="text-slate-500">);</span></p>
                                    <p className="pl-4"><span className="text-purple-400">throw</span> <span className="text-purple-400">new</span> <span className="text-red-400">Error</span><span className="text-slate-500">(</span><span className="text-red-400 font-sans">"Flight Disrupted -&gt; Itinerary Broken"</span><span className="text-slate-500">);</span></p>
                                    <p>{"}"}</p>
                                </div>
                            </motion.div>

                            <div className="mt-8 flex items-center gap-2">
                                {problems.map((_, index) => (
                                    <motion.div
                                        key={index}
                                        className={`h-1.5 rounded-md transition-all duration-300 ${index === activeIndex
                                            ? `flex-1 bg-gradient-to-r from-red-500 to-orange-500`
                                            : 'w-1.5 bg-slate-200'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Right: Problem Cards */}
                        <div className="relative flex flex-col gap-6 h-full justify-center">
                            <div className="space-y-3">
                                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Up Next</p>
                                {nextProblems.map((item, i) => {
                                    const colors = colorVariants[item.color];
                                    return (
                                        <motion.div
                                            key={`${activeIndex}-${i}`}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.1 }}
                                            className="group flex items-center gap-4 bg-white/80 backdrop-blur-sm rounded-md border border-slate-100 p-4 hover:border-slate-300 hover:shadow-md transition-all duration-300 cursor-default grayscale hover:grayscale-0 opacity-70 hover:opacity-100"
                                        >
                                            <div className={`w-10 h-10 rounded-md bg-slate-100 group-hover:${colors.icon.split(" ")[0]} group-hover:${colors.icon.split(" ")[1]} flex items-center justify-center text-slate-400 group-hover:text-white transition-all duration-300`}>
                                                <item.icon size={18} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-700 group-hover:text-slate-900 text-sm transition-colors">{item.title}</h4>
                                                <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{item.statLabel}</div>
                                            </div>
                                            <div className="ml-auto text-xs font-bold text-slate-300 group-hover:text-slate-500 transition-colors">
                                                {item.id}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                            <div className="relative min-h-[380px]">
                                <AnimatePresence mode="wait">
                                    {problems.map((item, index) => {
                                        if (index !== activeIndex) return null;
                                        const colors = colorVariants[item.color];

                                        return (
                                            <motion.div
                                                key={item.id}
                                                initial={{ opacity: 0, x: -50 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 50 }}
                                                transition={{ duration: 0.4, ease: "circOut" }}
                                                className={`bg-white rounded-md p-10 border ${colors.border} shadow-2xl ${colors.glow} relative overflow-hidden h-full`}
                                            >
                                                <div className={`absolute top-0 right-0 w-64 h-64 ${colors.bg} rounded-md blur-3xl opacity-40`} />

                                                <div className="relative z-10">
                                                    <div className="flex items-start justify-between mb-8">
                                                        <div className={`w-16 h-16 rounded-md ${colors.icon} flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300`}>
                                                            <item.icon size={32} strokeWidth={2} />
                                                        </div>
                                                        <span className="font-mono text-6xl font-bold text-slate-100 select-none">
                                                            {item.id}
                                                        </span>
                                                    </div>

                                                    <h3 className="text-3xl font-bold text-slate-900 mb-4 tracking-tight">
                                                        {item.title}
                                                    </h3>
                                                    <p className="text-slate-500 text-lg leading-relaxed mb-8">
                                                        {item.desc}
                                                    </p>

                                                    <div className="flex items-center gap-4 pt-6 border-t border-slate-100">
                                                        <div className={`text-5xl font-bold ${colors.stat} tracking-tight`}>
                                                            {item.stat}
                                                        </div>
                                                        <div className="text-sm font-mono text-slate-400 uppercase tracking-wider bg-slate-50 px-3 py-1.5 rounded-md">
                                                            {item.statLabel}
                                                        </div>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default ProblemSection;
