import React from 'react'
import { Check, Sparkles } from 'lucide-react'

const Pricing: React.FC = () => {
    return (
        <section id="pricing" className="relative w-full py-24 bg-slate-50 text-slate-900 border-t border-slate-200">
            <div className="w-full max-w-screen-2xl mx-auto px-6">
                <div className="text-center mb-16">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-brand-500/30 bg-brand-50 text-[10px] font-mono tracking-widest uppercase text-brand-600 mb-6 font-semibold">
                        Transparent Travel Planning
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-slate-900 mb-4">
                        Simple, Flexible Pricing
                    </h2>
                    <p className="text-slate-600 max-w-2xl mx-auto text-lg">
                        Start for free with core multi-agent itinerary creation. Upgrade for real-time disruption auto-replanning.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                    {/* Free Plan */}
                    <div className="p-8 bg-white border border-slate-200 rounded-md shadow-sm flex flex-col justify-between">
                        <div>
                            <div className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Free Starter</div>
                            <div className="text-4xl font-black text-slate-900 mb-4">$0 <span className="text-sm font-normal text-slate-500">/ forever</span></div>
                            <p className="text-sm text-slate-600 mb-6">Perfect for individual trip planning and basic itineraries.</p>
                            <ul className="space-y-3 text-sm text-slate-700 font-medium">
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Multi-agent itinerary generator
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> OpenTripMap POI & attraction discovery
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Weather forecasts via Open-Meteo
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Up to 3 active trips
                                </li>
                            </ul>
                        </div>
                        <button className="mt-8 w-full py-3 rounded-md border border-slate-200 text-slate-800 font-bold hover:bg-slate-50 transition-colors cursor-pointer">
                            Get Started Free
                        </button>
                    </div>

                    {/* Pro Plan */}
                    <div className="p-8 bg-white border-2 border-brand-500 rounded-md shadow-md relative flex flex-col justify-between">
                        <div className="absolute -top-3.5 right-6 bg-brand-600 text-white text-[10px] font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-md shadow-sm flex items-center gap-1">
                            <Sparkles size={12} /> Popular
                        </div>
                        <div>
                            <div className="text-xs font-mono font-bold text-brand-600 uppercase tracking-wider mb-2">Tripo Pro</div>
                            <div className="text-4xl font-black text-slate-900 mb-4">$12 <span className="text-sm font-normal text-slate-500">/ month</span></div>
                            <p className="text-sm text-slate-600 mb-6">For frequent travelers who need real-time disruption monitoring.</p>
                            <ul className="space-y-3 text-sm text-slate-700 font-medium">
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Everything in Free Plan
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> <b>Living Itinerary:</b> Real-time flight & weather auto-replanning
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Voice-enabled assistant (Web Speech API)
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Group travel preference fusion & budget split
                                </li>
                                <li className="flex items-center gap-2">
                                    <Check size={16} className="text-brand-600" /> Unlimited active trips & memory profile
                                </li>
                            </ul>
                        </div>
                        <button className="mt-8 w-full py-3 rounded-md bg-brand-600 text-white font-bold hover:bg-brand-700 transition-colors shadow-sm cursor-pointer">
                            Upgrade to Pro
                        </button>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Pricing
