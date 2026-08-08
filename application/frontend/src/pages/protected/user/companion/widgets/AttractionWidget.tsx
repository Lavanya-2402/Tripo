import React from 'react';
import { MapPin, Clock, Star } from 'lucide-react';
import { SectionLabel } from './shared';

export default function AttractionWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={MapPin} label="Attractions & Activities" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-pink-300 hover:shadow-sm transition-all">
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-pink-50 border border-pink-100 flex items-center justify-center flex-shrink-0">
                                <MapPin size={14} className="text-pink-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]} · {row[2]}</div>
                                        {row[3] && (
                                            <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                                                <Clock size={9} />{row[3]}
                                            </div>
                                        )}
                                    </div>
                                    {row[4] && (
                                        <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500 flex-shrink-0">
                                            <Star size={11} fill="currentColor" />{row[4]}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
