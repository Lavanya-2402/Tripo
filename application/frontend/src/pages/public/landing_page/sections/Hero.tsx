import React, { useRef, useEffect, useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import ProductMockup from '@/components/ProductMockup';
import { ROUTES } from '@/routes/routes';

// Optimization: Memoize the heavy ProductMockup component
const MemoizedProductMockup = React.memo(ProductMockup);

const TEXT_REVEAL_VARIANTS: Variants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0 }
};

const TAGLINE_CONTAINER_VARIANTS: Variants = {
    hidden: { opacity: 0, x: -100, pointerEvents: "none" },
    visible: {
        opacity: 1,
        x: 0,
        pointerEvents: "auto",
        transition: {
            duration: 0.6,
            ease: "easeOut",
            staggerChildren: 0.15,
            delayChildren: 0.1
        }
    }
};

const Hero: React.FC = () => {
    const sectionRef = useRef<HTMLDivElement | null>(null);
    const mockupRef = useRef<HTMLDivElement | null>(null);
    const progressRef = useRef<number>(0);

    const [isDesktop, setIsDesktop] = useState(() => typeof window !== 'undefined' ? window.innerWidth >= 1024 : false);

    const [sidebarExpanded, setSidebarExpanded] = useState(false);
    const [showTaglines, setShowTaglines] = useState(false);

    useEffect(() => {
        const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
        window.addEventListener('resize', checkDesktop);
        return () => window.removeEventListener('resize', checkDesktop);
    }, []);

    useEffect(() => {
        if (!isDesktop) return;

        let rafId: number;
        const handleScroll = () => {
            if (!sectionRef.current || !mockupRef.current) return;

            const { top, height } = sectionRef.current.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            const end = height - windowHeight;
            const scrollY = -top;

            let progress = scrollY / end;
            progress = Math.max(0, Math.min(1, progress));

            progressRef.current = progress;

            mockupRef.current.style.setProperty('--scroll', progress.toString());

            const shouldExpand = progress > 0.5;
            setSidebarExpanded(prev => {
                if (prev !== shouldExpand) return shouldExpand;
                return prev;
            });

            const shouldShowWrapper = progress > 0.9;
            setShowTaglines(prev => {
                if (prev !== shouldShowWrapper) return shouldShowWrapper;
                return prev;
            });
        };

        const onScroll = () => {
            if (document.body.dataset.navScrolling === 'true') return;
            cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(handleScroll);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            cancelAnimationFrame(rafId);
        };
    }, [isDesktop]);

    return (
        <section id="hero" ref={sectionRef} className=" relative w-full h-auto lg:h-[190vh] bg-slate-50 text-slate-900 overflow-hidden ">
            <div className="relative lg:sticky top-0 pt-4 sm:pt-6 lg:pt-8 flex flex-col justify-start">
                <div className="w-full relative z-10">
                    <div className="flex flex-col lg:flex-row justify-between items-center gap-8 lg:gap-8 w-full">

                        {/* Left Column: Marketing-Focused Application Copy */}
                        <div className="w-full lg:w-6/12 shrink-0 flex flex-col items-start text-left space-y-8">
                            <motion.div
                                initial="hidden"
                                animate="visible"
                                variants={{
                                    visible: { transition: { staggerChildren: 0.2 } }
                                }}
                                className="w-full"
                            >


                                {/* Main Headline */}
                                <motion.h1
                                    variants={{
                                        hidden: { opacity: 0, y: 20 },
                                        visible: { opacity: 1, y: 0 }
                                    }}
                                    className="text-6xl md:text-8xl  font-black leading-[0.9] tracking-tighter mb-8 text-slate-900"
                                >
                                    PLAN LESS. <br />
                                    <span className="relative">
                                        TRAVEL <span className="text-brand-500 hover:text-brand-600 transition-colors">MORE.</span>
                                    </span>
                                </motion.h1>

                                {/* Subtitle Marketing Description */}
                                <motion.p
                                    variants={{
                                        hidden: { opacity: 0, y: 20 },
                                        visible: { opacity: 1, y: 0 }
                                    }}
                                    className="max-w-2xl text-lg text-slate-600 leading-[1.6] font-medium mb-2"
                                >
                                    Say goodbye to the 5-tab travel chaos. Tripo uses a multi-agent AI swarm to curate flights, boutique stays, and local experiences into a living itinerary that <span className="text-slate-900 font-bold">automatically re-plans <span className="hover:text-brand-500 transition-colors">in under 60 seconds</span></span> when disruptions strike.
                                </motion.p>

                                {/* Bottom Tagline */}
                                <motion.div
                                    variants={{
                                        hidden: { opacity: 0, y: 20 },
                                        visible: { opacity: 1, y: 0 }
                                    }}
                                    transition={{ delay: 1.2 }}
                                    className="mb-8"
                                >
                                    <span className="text-slate-500 text-base">Self-healing itineraries. Deep pace personalization. Zero browser tab fatigue.</span>
                                </motion.div>

                                {/* Action Buttons */}
                                <motion.div
                                    variants={{
                                        hidden: { opacity: 0, y: 20 },
                                        visible: { opacity: 1, y: 0 }
                                    }}
                                    className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto mb-8"
                                >
                                    <Button
                                        as={Link}
                                        to={ROUTES.PUBLIC.AUTH.SIGNUP}
                                        size="default"
                                        className="group bg-brand-500 hover:bg-brand-600 text-white font-semibold cursor-pointer shadow-md shadow-brand-500/20 border-none px-4"
                                    >
                                        Start Planning Free
                                        <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
                                    </Button>
                                    <Button
                                        as={Link}
                                        to={ROUTES.PUBLIC.WATCH_DEMO}
                                        variant="outline"
                                        size="default"
                                        className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200 cursor-pointer px-4"
                                    >
                                        <Play className="h-4 w-4 mr-2 transition-transform group-hover:scale-110 text-brand-500" />
                                        Watch How it Works
                                    </Button>
                                </motion.div>
                            </motion.div>
                        </div>

                        {/* Right Column: ProductMockup */}
                        <div
                            ref={mockupRef}
                            className={`w-full lg:w-6/12 mt-10 shrink-0 flex flex-col items-center ${isDesktop ? 'sticky-mockup-wrapper' : 'relative z-0'}`}
                            style={{
                                '--scroll': 0,
                                transformOrigin: 'top right'
                            } as React.CSSProperties}
                        >
                            <style>{`
                                .sticky-mockup-wrapper {
                                    z-index: 10;
                                    width: calc(45% + (var(--scroll) * 25%));
                                    transform: translate(
                                        calc(-5% + (var(--scroll) * -0px)), 
                                        calc(var(--scroll) * 850px)
                                    );
                                    position: absolute;
                                    right: 0;
                                    top: 0;
                                    will-change: transform, width;
                                }
                            `}</style>

                            <div className={`relative w-full flex items-center justify-center transition-all duration-300 ${isDesktop && showTaglines ? 'gap-8' : ''}`}>

                                {/* Left Tagline */}
                                <div className="absolute -left-[280px] xl:-left-[340px] 2xl:-left-[400px] top-1/2 -translate-y-1/2 z-50 hidden xl:block">
                                    <motion.div
                                        initial="hidden"
                                        animate={isDesktop && showTaglines ? "visible" : "hidden"}
                                        variants={TAGLINE_CONTAINER_VARIANTS}
                                    >
                                        <div className="text-left w-[300px] xl:w-[300px] 2xl:w-[420px]">
                                            <div className="text-[2.5rem] xl:text-[2.5rem] 2xl:text-[3.5rem] font-black text-slate-900 leading-[0.85] tracking-tighter mb-6 xl:mb-8 uppercase flex flex-col">
                                                <motion.span variants={TEXT_REVEAL_VARIANTS}>
                                                    <span className="text-brand-500">Smart</span> Planning Beats
                                                </motion.span>
                                                <motion.span variants={TEXT_REVEAL_VARIANTS}>
                                                    Hours Of Manual
                                                </motion.span>
                                                <motion.span variants={TEXT_REVEAL_VARIANTS} className="text-slate-900">
                                                    Tab Effort
                                                </motion.span>
                                            </div>

                                            <motion.div
                                                variants={TEXT_REVEAL_VARIANTS}
                                                className="flex border-l-[3px] border-brand-500 pl-6 ml-1"
                                            >
                                                <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-[280px]">
                                                    Together with multi-agent AI, turn complex trip planning into living, self-healing itineraries.
                                                </p>
                                            </motion.div>

                                            <motion.div
                                                variants={TEXT_REVEAL_VARIANTS}
                                                className="mt-8 ml-1"
                                            >
                                                <Button
                                                    as={Link}
                                                    to={ROUTES.PUBLIC.AUTH.SIGNUP}
                                                    size="lg"
                                                    className="bg-brand-500 hover:bg-brand-600 text-white font-bold border-none"
                                                >
                                                    Start Automating
                                                    <ArrowRight className="h-4 w-4 ml-2" />
                                                </Button>
                                            </motion.div>
                                        </div>
                                    </motion.div>
                                </div>

                                {/* Mockup Container */}
                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 1, delay: 0.3 }}
                                    className="relative w-full shrink-0"
                                >
                                    <div className="w-full relative z-10">
                                        <MemoizedProductMockup progress={sidebarExpanded ? 1 : 0} />
                                    </div>
                                </motion.div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
