import React from 'react'
import { MessageSquareText, Cpu, Zap, Compass, type LucideIcon } from 'lucide-react'
import { LANDING_PAGE_SECTIONS } from '@/routes/routes'

interface StepProps {
    number: string;
    title: string;
    subtitle: string;
    icon: LucideIcon;
    delay: number;
}

const Step: React.FC<StepProps> = ({ number, title, subtitle, icon: Icon, delay }) => (
    <div className="relative flex flex-col items-center text-center space-y-2 group animate-in fade-in slide-in-from-bottom-6 duration-500" style={{ animationDelay: `${delay}ms` }}>
        <div className="w-11 h-11 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-700 group-hover:text-brand-600 group-hover:border-brand-300 transition-all duration-200 shadow-xs z-10 relative">
            <Icon size={18} />
            <div className="absolute -top-2 -right-2 w-5 h-5 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-mono font-bold text-slate-700 group-hover:text-brand-700 transition-colors">
                {number}
            </div>
        </div>
        <div>
            <h3 className="text-sm font-bold text-slate-900 mb-0.5">{title}</h3>
            <p className="text-[11px] text-slate-500 max-w-[170px] mx-auto leading-tight">{subtitle}</p>
        </div>
    </div>
)

const Connector = () => (
    <div className="hidden md:block flex-1 h-px bg-slate-200 mx-3 relative top-[-26px]">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-300 to-transparent opacity-50" />
    </div>
)

const HowItWorks: React.FC = () => {
    return (
        <section id={LANDING_PAGE_SECTIONS.HOW_IT_WORKS} className="relative w-full flex flex-col justify-center py-8 md:py-10 bg-slate-50 overflow-hidden text-slate-900 border-t border-slate-200">
            {/* Background Grid */}
            <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>

            <div className="w-full mx-auto relative z-10">

                <div className="text-center mb-6 md:mb-8">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-slate-200 bg-white text-[9px] font-mono tracking-widest uppercase text-slate-600 mb-1.5 shadow-xs font-semibold">
                        Multi-Agent Architecture
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 mb-1.5">
                        How Tripo Works
                    </h2>
                    <p className="text-slate-500 max-w-xl mx-auto text-xs md:text-sm leading-relaxed">
                        From conversational prompt to a living, self-healing travel itinerary.
                    </p>
                </div>

                <div className="max-w-5xl mx-auto">
                    {/* Steps Row */}
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-1">

                        <Step
                            number="01"
                            title="Conversational Dialogue"
                            subtitle="Text or voice input extracted by the Dialogue Agent."
                            icon={MessageSquareText}
                            delay={0}
                        />

                        <Connector />

                        <Step
                            number="02"
                            title="Orchestrator Routing"
                            subtitle="Decomposes request into sub-tasks for specialist agents."
                            icon={Cpu}
                            delay={150}
                        />

                        <Connector />

                        <Step
                            number="03"
                            title="Parallel Specialist Search"
                            subtitle="Flight, Hotel, POI, Weather & Budget agents execute."
                            icon={Zap}
                            delay={300}
                        />

                        <Connector />

                        <Step
                            number="04"
                            title="Living Itinerary"
                            subtitle="Synthesizes plan with real-time disruption monitoring."
                            icon={Compass}
                            delay={450}
                        />

                    </div>

                    {/* Stats / Metrics Bottom Bar */}
                    <div className="mt-6 md:mt-8 grid grid-cols-2 md:grid-cols-4 gap-2.5">
                        {[
                            { label: "Planning Time", val: "< 28 mins" },
                            { label: "Specialist Agents", val: "6 Active" },
                            { label: "Disruption SLA", val: "< 60s Re-Plan" },
                            { label: "LLM Orchestrator", val: "Gemini 2.5" },
                        ].map((stat, idx) => (
                            <div key={idx} className="p-3 rounded-md bg-white border border-slate-200 text-center shadow-xs">
                                <div className="text-base sm:text-lg font-bold text-slate-900 mb-0.5">{stat.val}</div>
                                <div className="text-[9px] font-mono uppercase text-slate-500 tracking-wider font-semibold">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </section>
    )
}

export default HowItWorks
