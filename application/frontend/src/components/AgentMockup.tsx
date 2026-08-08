import React from 'react'
import { Sparkles, Bot, Plane, Hotel, MapPin, CloudSun, ArrowRight } from 'lucide-react'

const AgentMockup: React.FC = () => {
    return (
        <div className="w-full h-full bg-white rounded-md border border-slate-200 shadow-xl p-6 flex flex-col justify-between overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-md bg-brand-500 text-white flex items-center justify-center shadow-md">
                        <Sparkles size={16} />
                    </div>
                    <div>
                        <div className="text-sm font-bold text-slate-900">Tripo Orchestrator Agent</div>
                        <div className="text-[10px] font-mono text-brand-600 font-semibold">Active Session • Multi-Agent Mesh</div>
                    </div>
                </div>
                <span className="text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-md font-semibold">
                    Gemini 2.5 Flash
                </span>
            </div>

            {/* Conversation / Agent Swarm Display */}
            <div className="flex-1 my-4 space-y-3 overflow-y-auto pr-1">
                {/* User Message */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-md p-3 text-xs text-slate-700">
                    <span className="font-bold text-slate-900">User:</span> "Plan a 5-day trip to Paris for 2 people with a relaxed pace, under $2,000 total budget."
                </div>

                {/* Orchestrator Decomposing */}
                <div className="bg-brand-50/50 border border-brand-100 rounded-md p-3 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 text-brand-700 font-bold text-[11px]">
                        <Bot size={14} /> Orchestrator Routing Sub-tasks:
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                        <div className="flex items-center gap-1 bg-white p-1.5 rounded border border-brand-200 text-slate-700">
                            <Plane size={12} className="text-blue-500" /> Flight Agent: Searching CDG/ORY
                        </div>
                        <div className="flex items-center gap-1 bg-white p-1.5 rounded border border-brand-200 text-slate-700">
                            <Hotel size={12} className="text-amber-500" /> Hotel Agent: 4-Star Boutique
                        </div>
                        <div className="flex items-center gap-1 bg-white p-1.5 rounded border border-brand-200 text-slate-700">
                            <MapPin size={12} className="text-emerald-500" /> POI Agent: OpenTripMap
                        </div>
                        <div className="flex items-center gap-1 bg-white p-1.5 rounded border border-brand-200 text-slate-700">
                            <CloudSun size={12} className="text-purple-500" /> Weather: Open-Meteo
                        </div>
                    </div>
                </div>

                {/* Living Itinerary Preview */}
                <div className="bg-white border border-slate-200 rounded-md p-3 text-xs shadow-xs space-y-1.5">
                    <div className="flex items-center justify-between text-slate-900 font-bold text-[11px]">
                        <span>Generated Itinerary • Paris</span>
                        <span className="text-brand-600 text-[10px] font-mono font-semibold">$1,840 Total</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                        • Day 1: Louvre Museum & Seine Sunset Cruise<br />
                        • Day 2: Montmartre Walk & Le Train Bleu<br />
                        • Real-time Disruption Monitor: <span className="text-brand-600 font-semibold">Active</span>
                    </div>
                </div>
            </div>

            {/* Bottom Input Simulation */}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                <div className="flex-1 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs text-slate-400 font-mono">
                    Ask Tripo to adapt itinerary or re-plan...
                </div>
                <button className="p-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 transition-colors">
                    <ArrowRight size={14} />
                </button>
            </div>
        </div>
    )
}

export default AgentMockup
