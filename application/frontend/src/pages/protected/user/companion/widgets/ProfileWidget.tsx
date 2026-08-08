import React from 'react';
import { User } from 'lucide-react';
import { SectionLabel } from './shared';

export default function ProfileWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={User} label="Traveler Profile" />
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="divide-y divide-slate-50">
                    {rows.map((row, i) => (
                        <div key={i} className="flex items-center justify-between px-3.5 py-2.5">
                            <span className="text-[11px] font-semibold text-slate-500">{row[0]}</span>
                            <span className="text-[11px] font-bold text-slate-800">{row[1]}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
