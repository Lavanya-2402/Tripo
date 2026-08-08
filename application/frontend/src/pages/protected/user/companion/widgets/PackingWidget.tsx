import React from 'react';
import { ShoppingBag, Package } from 'lucide-react';
import { SectionLabel } from './shared';

export default function PackingWidget({ rows }: { rows: string[][] }) {
    const categories = [...new Set(rows.map(r => r[0]))];
    return (
        <div className="space-y-3">
            <SectionLabel icon={ShoppingBag} label="Personalized Packing List" />
            {categories.map(cat => {
                const catRows = rows.filter(r => r[0] === cat);
                return (
                    <div key={cat} className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-purple-200 transition-all">
                        <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
                            <Package size={11} className="text-purple-500" />
                            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">{cat}</span>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {catRows.map((row, i) => (
                                <div key={i} className="flex items-center justify-between px-3.5 py-2.5">
                                    <div>
                                        <div className="text-xs font-semibold text-slate-700">{row[1]}</div>
                                        {row[3] && <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[3]}</div>}
                                    </div>
                                    <div className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex-shrink-0">
                                        {row[2]}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
