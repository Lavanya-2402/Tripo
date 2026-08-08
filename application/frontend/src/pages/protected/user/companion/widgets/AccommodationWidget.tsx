import React from 'react';
import { Hotel } from 'lucide-react';
import { SectionLabel } from './shared';

export default function AccommodationWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Hotel} label="Available Stays" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-violet-300 hover:shadow-sm transition-all">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center flex-shrink-0">
                                    <Hotel size={14} className="text-violet-500" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                    <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]} · {row[3]}</div>
                                    {row[4] && <div className="text-[10px] text-slate-500 mt-1 font-medium">{row[4]}</div>}
                                </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <div className="text-base font-extrabold text-emerald-600">{row[2]}</div>
                                <div className="text-[10px] text-slate-400 font-medium">per night</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
