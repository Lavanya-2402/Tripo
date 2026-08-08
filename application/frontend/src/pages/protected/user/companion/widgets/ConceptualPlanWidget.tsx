import React from 'react';
import { Navigation, ArrowRight, Clock } from 'lucide-react';
import { SectionLabel } from './shared';

export default function ConceptualPlanWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Navigation} label="Trip Route Plan" />
            <div className="relative">
                <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-200 z-0" />
                <div className="space-y-2 relative z-10">
                    {rows.map((row, i) => (
                        <div key={i} className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-extrabold flex-shrink-0 border-2 border-white shadow-sm">
                                {row[0]}
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-3 flex-1 hover:border-blue-200 hover:shadow-sm transition-all">
                                <div className="text-sm font-bold text-slate-800">{row[1]}</div>
                                <div className="flex items-center gap-2 mt-1">
                                    {row[2] && (
                                        <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                                            <Clock size={9} />{row[2]}
                                        </span>
                                    )}
                                    {row[3] && (
                                        <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                                            <ArrowRight size={9} />{row[3]}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
