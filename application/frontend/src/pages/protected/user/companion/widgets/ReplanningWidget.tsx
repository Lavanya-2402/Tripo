import React from 'react';
import { Calendar, ArrowRight } from 'lucide-react';
import { SectionLabel } from './shared';

export default function ReplanningWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Calendar} label="Revised Itinerary" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-amber-200 rounded-xl p-3.5 hover:shadow-sm transition-all">
                        <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0">
                                <Calendar size={12} className="text-amber-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[10px] font-bold text-slate-400 uppercase">{row[0]}</div>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    <span className="text-xs text-slate-500 line-through">{row[1]}</span>
                                    <ArrowRight size={10} className="text-amber-400 flex-shrink-0" />
                                    <span className="text-xs font-bold text-slate-800">{row[2]}</span>
                                </div>
                                {row[3] && (
                                    <div className="text-[10px] text-amber-600 font-medium mt-0.5">↳ {row[3]}</div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
