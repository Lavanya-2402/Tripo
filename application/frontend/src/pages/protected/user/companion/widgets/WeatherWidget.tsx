import React from 'react';
import { CloudRain, Navigation, MapPin } from 'lucide-react';
import { SectionLabel, RiskBadge } from './shared';

export default function WeatherWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={CloudRain} label="Multi-Location Forecast" />
            <div className="space-y-2">
                {rows.map((row, i) => {
                    const isOrigin = row[1]?.toLowerCase().includes('origin');
                    return (
                        <div key={i} className={`bg-white border rounded-xl p-3.5 hover:shadow-sm transition-all ${isOrigin ? 'border-blue-200' : 'border-emerald-200'}`}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2.5">
                                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${isOrigin ? 'bg-blue-50 border border-blue-100' : 'bg-emerald-50 border border-emerald-100'}`}>
                                        {isOrigin
                                            ? <Navigation size={12} className="text-blue-500" />
                                            : <MapPin size={12} className="text-emerald-500" />
                                        }
                                    </div>
                                    <div>
                                        <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                        <div className={`text-[10px] font-bold uppercase tracking-wide mt-0.5 ${isOrigin ? 'text-blue-500' : 'text-emerald-500'}`}>
                                            {row[1]}
                                        </div>
                                        {row[2] && <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[2]}</div>}
                                    </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                    <div className="text-sm font-extrabold text-slate-700">{row[3]} / {row[4]}</div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">{row[5]}</div>
                                    {row[6] && <div className="mt-1"><RiskBadge text={row[6]} /></div>}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
