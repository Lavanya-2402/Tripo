import React from 'react';
import { Wallet } from 'lucide-react';
import { SectionLabel, StatusBadge } from './shared';

export default function BudgetWidget({ rows }: { rows: string[][] }) {
    const total = rows.reduce((sum, r) => {
        const val = parseFloat(r[2]?.replace(/[^0-9.]/g, '') || '0');
        return sum + (isNaN(val) ? 0 : val);
    }, 0);

    return (
        <div className="space-y-2">
            <SectionLabel icon={Wallet} label="Trip Budget Tracker" />
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="divide-y divide-slate-50">
                    {rows.map((row, i) => (
                        <div key={i} className="flex items-center justify-between px-3.5 py-2.5">
                            <div>
                                <div className="text-xs font-bold text-slate-700">{row[0]}</div>
                                {row[1] && <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]}</div>}
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-slate-800">{row[2]}</span>
                                <StatusBadge text={row[3]} />
                            </div>
                        </div>
                    ))}
                </div>
                {total > 0 && (
                    <div className="px-3.5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-600">Total Confirmed Spend</span>
                        <span className="text-sm font-extrabold text-slate-900">${total.toFixed(2)}</span>
                    </div>
                )}
            </div>
        </div>
    );
}
