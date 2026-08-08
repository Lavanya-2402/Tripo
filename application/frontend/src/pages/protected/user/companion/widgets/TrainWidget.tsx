import React from 'react';
import { Train, ArrowRight } from 'lucide-react';
import { SectionLabel } from './shared';

export default function TrainWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Train} label="Train Options" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-orange-300 hover:shadow-sm transition-all">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center">
                                    <Train size={14} className="text-orange-500" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                                        <span className="font-medium">{row[2]}</span>
                                        <ArrowRight size={10} />
                                        <span className="font-medium">{row[3]}</span>
                                        {row[4] && <span className="text-slate-400">· {row[4]}</span>}
                                    </div>
                                </div>
                            </div>
                            <div className="text-base font-extrabold text-emerald-600">{row[5] || row[4]}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
