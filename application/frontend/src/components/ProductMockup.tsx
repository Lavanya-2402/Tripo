import React from 'react'
import { Sparkles, MapPin, Calendar, Compass, RefreshCw } from 'lucide-react'

interface ProductMockupProps {
    progress?: number;
    type?: string;
    setType?: (type: string) => void;
    view?: string;
}

export const ProductMockup: React.FC<ProductMockupProps> = () => {
    return (
        <div className="w-full bg-white border border-slate-200 rounded-md p-6 shadow-xl flex flex-col gap-4 text-slate-800 relative overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-md bg-brand-500 flex items-center justify-center text-white shadow-md shadow-brand-500/20">
                        <Sparkles size={16} />
                    </div>
                    <div>
                        <div className="text-xs font-bold text-slate-900">Tokyo 7-Day Expedition</div>
                        <div className="text-[10px] text-slate-400 font-medium">Orchestrated by Tripo Multi-Agent Swarm</div>
                    </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200/60 text-emerald-700 text-[10px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-md bg-emerald-500 animate-pulse"></span>
                    <span>Self-Healing SLA &lt;60s</span>
                </div>
            </div>

            {/* Dynamic Swarm Bar */}
            <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-semibold mb-1">
                        <MapPin size={12} className="text-brand-500" /> Destination
                    </div>
                    <div className="text-xs font-bold text-slate-900">Tokyo & Kyoto</div>
                </div>
                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-semibold mb-1">
                        <Calendar size={12} className="text-brand-500" /> Duration
                    </div>
                    <div className="text-xs font-bold text-slate-900">7 Days / 6 Nights</div>
                </div>
                <div className="p-2.5 rounded-md bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-semibold mb-1">
                        <Compass size={12} className="text-brand-500" /> Pace
                    </div>
                    <div className="text-xs font-bold text-slate-900">Moderate / Cultural</div>
                </div>
            </div>

            {/* Itinerary Preview Card */}
            <div className="bg-slate-900 rounded-md p-4 text-white border border-slate-800 relative overflow-hidden">
                <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-mono font-bold text-brand-300 uppercase tracking-wider">Day 3 :: Shinjuku & Shibuya AI Adaptation</span>
                    <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                        <RefreshCw size={10} className="animate-spin text-brand-400" /> Weather Adjusted
                    </span>
                </div>
                <div className="space-y-2 text-xs text-slate-300">
                    <div className="flex items-center gap-2 p-2 rounded-md bg-white/5 border border-white/10">
                        <span className="text-brand-400 font-mono font-bold">09:00 AM</span>
                        <span>Meiji Shrine & Forest Walk (Rain Contingency Active)</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-md bg-white/5 border border-white/10">
                        <span className="text-brand-400 font-mono font-bold">01:30 PM</span>
                        <span>Shibuya Sky Observation & Omoide Yokocho Dinner</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductMockup;
