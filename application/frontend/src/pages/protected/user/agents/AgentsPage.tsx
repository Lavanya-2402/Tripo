import React from 'react';
import { Monitor, Cpu, CheckCircle2 } from 'lucide-react';

export default function AgentsPage() {
    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-md bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center">
                    <Monitor size={20} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">AI Agent Swarm Status</h1>
                    <p className="text-sm text-slate-500">Live operational metrics and execution logs for specialist agents.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {['Dialogue Agent', 'Orchestrator Router', 'Flight Specialist', 'Hotel Specialist', 'POI Specialist', 'Weather Agent'].map((agent, i) => (
                    <div key={i} className="bg-white rounded-md border border-slate-200 p-5 shadow-xs flex items-center gap-4">
                        <div className="h-10 w-10 rounded-md bg-slate-50 border border-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                            <Cpu size={18} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-slate-900">{agent}</h4>
                                <span className="flex h-2 w-2 rounded-md bg-emerald-500" />
                            </div>
                            <p className="text-xs text-slate-500">Status: Active & Monitoring</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
