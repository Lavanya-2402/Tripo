import React from 'react';
import { CheckCircle } from 'lucide-react';
import { SectionLabel, StatusBadge } from './shared';

export default function BookingWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={CheckCircle} label="Booking Summary" />
            <div className="bg-white border border-emerald-200 rounded-xl overflow-hidden">
                <div className="bg-emerald-50 px-3.5 py-2.5 border-b border-emerald-100 flex items-center gap-2">
                    <CheckCircle size={13} className="text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-700">Booking Confirmation</span>
                </div>
                <div className="divide-y divide-slate-50">
                    {rows.map((row, i) => (
                        <div key={i} className="flex items-center justify-between px-3.5 py-3">
                            <div>
                                <div className="text-xs font-bold text-slate-700">{row[0]}</div>
                                <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]}</div>
                            </div>
                            <StatusBadge text={row[2]} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
