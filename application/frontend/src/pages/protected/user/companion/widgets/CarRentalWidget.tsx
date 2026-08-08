import React from 'react';
import { Car } from 'lucide-react';
import { SectionLabel } from './shared';

export default function CarRentalWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Car} label="Car Rental Options" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-indigo-300 hover:shadow-sm transition-all">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                                    <Car size={14} className="text-indigo-500" />
                                </div>
                                <div>
                                    <div className="text-[10px] font-bold text-slate-400 uppercase">{row[0]}</div>
                                    <div className="text-sm font-bold text-slate-800">{row[2]}</div>
                                    <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]} · {row[4]}</div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-base font-extrabold text-emerald-600">{row[3]}</div>
                                <div className="text-[10px] text-slate-400 font-medium">per day</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
