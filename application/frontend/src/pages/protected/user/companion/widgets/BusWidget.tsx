import React from 'react';
import { Bus } from 'lucide-react';
import { SectionLabel } from './shared';

export default function BusWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Bus} label="Bus / Coach Options" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-teal-300 hover:shadow-sm transition-all">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center">
                                    <Bus size={14} className="text-teal-500" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                    <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                                        {row[2]} → {row[3]} · {row[4]}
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
