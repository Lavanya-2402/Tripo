import React from 'react';
import { Bell, AlertTriangle, AlertCircle, Info, ArrowRight, CheckCircle } from 'lucide-react';
import { SectionLabel, RiskBadge } from './shared';

export default function NotificationWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Bell} label="Active Alerts" />
            {rows.length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2.5">
                    <CheckCircle size={14} className="text-emerald-500" />
                    <span className="text-xs font-semibold text-emerald-700">All clear — no active disruptions detected.</span>
                </div>
            ) : (
                <div className="space-y-2">
                    {rows.map((row, i) => {
                        const severity = row[1]?.toLowerCase();
                        const isHigh = severity?.includes('high') || severity?.includes('critical');
                        const isMed = severity?.includes('moderate') || severity?.includes('medium');
                        return (
                            <div key={i} className={`border rounded-xl p-3.5 hover:shadow-sm transition-all ${isHigh ? 'bg-red-50 border-red-200' : isMed ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                                <div className="flex items-start gap-2.5">
                                    <div className={`mt-0.5 flex-shrink-0 ${isHigh ? 'text-red-500' : isMed ? 'text-amber-500' : 'text-slate-400'}`}>
                                        {isHigh ? <AlertTriangle size={14} /> : isMed ? <AlertCircle size={14} /> : <Info size={14} />}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-xs font-bold text-slate-800">{row[0]}</span>
                                            {row[1] && <RiskBadge text={row[1]} />}
                                        </div>
                                        {row[2] && <div className="text-[10px] text-slate-500 font-medium mt-0.5">{row[2]}</div>}
                                        {row[3] && <div className="text-[11px] text-slate-700 mt-1">{row[3]}</div>}
                                        {row[4] && (
                                            <div className="text-[11px] font-semibold text-slate-600 mt-1.5 flex items-center gap-1">
                                                <ArrowRight size={10} />{row[4]}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
