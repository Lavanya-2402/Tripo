import React from 'react';
import { Plane, ArrowRight } from 'lucide-react';
import { SectionLabel } from './shared';

export default function FlightWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Plane} label="Available Flights" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center justify-between hover:border-blue-300 hover:shadow-sm transition-all">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                                <Plane size={14} className="text-blue-500" />
                            </div>
                            <div>
                                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">{row[0]}</div>
                                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800 mt-0.5">
                                    <span>{row[1]?.split('->')[0]?.trim()}</span>
                                    <ArrowRight size={12} className="text-slate-400" />
                                    <span>{row[1]?.split('->')[1]?.trim()}</span>
                                </div>
                                {row[2] && <div className="text-[10px] text-slate-400 mt-0.5 font-medium">{row[2]}</div>}
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-base font-extrabold text-emerald-600">{row[3]}</div>
                            <div className="text-[10px] text-slate-400 font-medium">per person</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
