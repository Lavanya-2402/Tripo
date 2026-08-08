import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Compass, User, Monitor, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { ROUTES } from '@/routes/routes';

export default function WelcomePage() {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const userName = user?.name || user?.email?.split('@')[0] || 'Traveler';

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Header Banner */}
            <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold">
                    <Sparkles size={14} className="text-brand-500" />
                    Account Successfully Created
                </div>
                <h1 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
                    Welcome to Tripo, <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-brand-500">{userName}!</span>
                </h1>
                <p className="text-slate-600 max-w-xl mx-auto text-base md:text-lg leading-relaxed">
                    Your multi-agent AI travel assistant is ready. Here are 3 quick steps to get the most out of your trip planning experience.
                </p>
            </div>

            {/* 3 Quick Start Steps */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div 
                    onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION)}
                    className="group bg-white p-6 rounded-md border border-slate-200 shadow-xs hover:border-brand-300 hover:shadow-md transition-all cursor-pointer space-y-3"
                >
                    <div className="h-10 w-10 rounded-md bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center group-hover:bg-brand-600 group-hover:text-white transition-colors">
                        <Compass size={20} />
                    </div>
                    <div>
                        <span className="text-xs font-mono font-semibold text-brand-600">STEP 1</span>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors">Create First Trip</h3>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">Use the AI Companion to generate a custom trip from a single prompt.</p>
                </div>

                <div 
                    onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.PROFILE)}
                    className="group bg-white p-6 rounded-md border border-slate-200 shadow-xs hover:border-brand-300 hover:shadow-md transition-all cursor-pointer space-y-3"
                >
                    <div className="h-10 w-10 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <User size={20} />
                    </div>
                    <div>
                        <span className="text-xs font-mono font-semibold text-indigo-600">STEP 2</span>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Set Travel Style</h3>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">Configure your travel pace, budget limits, and accommodation preferences.</p>
                </div>

                <div 
                    onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.MY_AGENTS)}
                    className="group bg-white p-6 rounded-md border border-slate-200 shadow-xs hover:border-brand-300 hover:shadow-md transition-all cursor-pointer space-y-3"
                >
                    <div className="h-10 w-10 rounded-md bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <Monitor size={20} />
                    </div>
                    <div>
                        <span className="text-xs font-mono font-semibold text-emerald-600">STEP 3</span>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Agent Swarm</h3>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed">View real-time status of 6 specialist agents monitoring disruptions.</p>
                </div>
            </div>

            {/* Action CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-slate-900 text-white rounded-md shadow-xl gap-4">
                <div className="flex items-center gap-3">
                    <CheckCircle2 size={24} className="text-emerald-400 shrink-0" />
                    <div>
                        <h4 className="text-sm font-bold">Ready to explore?</h4>
                        <p className="text-xs text-slate-400">Jump directly into your personalized home hub.</p>
                    </div>
                </div>
                <Button 
                    onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.HOME)}
                    className="w-full sm:w-auto bg-brand-600 hover:bg-brand-500 text-white font-semibold px-6 py-2.5 rounded-md cursor-pointer"
                >
                    Go to Home Hub
                    <ArrowRight size={16} className="ml-2" />
                </Button>
            </div>
        </div>
    );
}
