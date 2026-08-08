import React, { useState } from 'react';
import {
    FileText, Link2,
    Plane, Hotel, Train, Bus, Car, MapPin, Calendar,
    CloudRain, Package, ShoppingBag, Bell, Wallet, User,
    Navigation, Star, Clock, ArrowRight, AlertTriangle,
    CheckCircle, AlertCircle, Info, ChevronDown, ChevronUp,
    Download
} from 'lucide-react';
import MessageLink from './MessageLink';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TableData {
    headers: string[];
    rows: string[][];
}

interface AgentMessageProps {
    id: string;
    text?: string;
    tableData?: TableData;
    links?: { href: string; label: string; description?: string }[];
    pdfFile?: string;
    widgets?: any[];
}

// ─── Widget Detector ──────────────────────────────────────────────────────────

function detectWidgetType(headers: string[]): string {
    const h = headers.map(s => s.toLowerCase());
    const join = h.join('|');

    if (join.includes('flight') || join.includes('airline') || join.includes('departure / arrival')) return 'flight';
    if (join.includes('property name') || join.includes('star rating') || join.includes('price / night')) return 'accommodation';
    if (join.includes('train') || (join.includes('route') && join.includes('departure') && join.includes('arrival') && join.includes('duration'))) return 'train';
    if (join.includes('operator') && join.includes('route') && join.includes('departure')) return 'bus';
    if (join.includes('provider / service') || join.includes('pickup')) return 'cab';
    if (join.includes('vehicle class') || join.includes('transmission')) return 'car_rental';
    if (join.includes('attraction') || join.includes('opening hours') || join.includes('avg. rating')) return 'attraction';
    if (join.includes('stop #') || join.includes('recommended stay') || join.includes('inter-city transit')) return 'conceptual_plan';
    if (join.includes('day/time') && join.includes('activity') && join.includes('location') && join.includes('notes')) return 'itinerary';
    if (join.includes('original activity') || join.includes('adjustment reason')) return 'replanning';
    if (join.includes('precipitation') || join.includes('risk') || join.includes('role') && join.includes('max temp')) return 'weather';
    if (join.includes('category') && join.includes('item') && join.includes('qty') && join.includes('day relevance')) return 'packing';
    if (join.includes('booking item') || join.includes('status') && join.includes('details') && headers.length === 3) return 'booking';
    if (join.includes('preference category')) return 'profile';
    if (join.includes('category') && join.includes('cost') && join.includes('status')) return 'budget';
    if (join.includes('alert type') || join.includes('severity') && join.includes('recommended action')) return 'notification';

    return 'generic';
}

// ─── Shared Helpers ───────────────────────────────────────────────────────────

function SectionLabel({ icon: Icon, label }: { icon: any; label: string }) {
    return (
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            <Icon size={12} className="text-slate-400" />
            <span>{label}</span>
        </div>
    );
}

function RiskBadge({ text }: { text: string }) {
    const t = text.toLowerCase();
    if (t.includes('⚠️') || t.includes('high') || t.includes('storm') || t.includes('cyclone') || t.includes('danger')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">{text}</span>;
    }
    if (t.includes('moderate') || t.includes('rain') || t.includes('fog') || t.includes('delay')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">{text}</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">{text}</span>;
}

function StatusBadge({ text }: { text: string }) {
    const t = text.toLowerCase();
    if (t.includes('confirmed') || t.includes('✅') || t.includes('within') || t.includes('clear')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">{text}</span>;
    }
    if (t.includes('⚠️') || t.includes('over') || t.includes('alert') || t.includes('high')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">{text}</span>;
    }
    if (t.includes('pending') || t.includes('awaiting') || t.includes('moderate')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">{text}</span>;
    }
    return <span className="text-slate-700 text-xs font-medium">{text}</span>;
}

// ─── Widget Components ────────────────────────────────────────────────────────

// 1. FLIGHT WIDGET
function FlightWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Plane} label="Available Flights" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center justify-between hover:border-blue-300 hover:shadow-sm transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                                <Plane size={14} className="text-blue-500" />
                            </div>
                            <div>
                                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">{row[0]}</div>
                                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800 mt-0.5">
                                    <span>{row[1]?.split('->')[0]?.trim()}</span>
                                    <ArrowRight size={12} className="text-slate-400" />
                                    <span>{row[1]?.split('->')[1]?.trim()}</span>
                                </div>
                                {row[2] && <div className="text-[10px] text-slate-400 mt-0.5 font-medium">{row[2]}</div>}
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-base font-extrabold text-emerald-600">{row[3]}</div>
                            <div className="text-[10px] text-slate-400 font-medium">per person</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// 2. ACCOMMODATION WIDGET
function AccommodationWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Hotel} label="Available Stays" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-violet-300 hover:shadow-sm transition-all">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center flex-shrink-0">
                                    <Hotel size={14} className="text-violet-500" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                    <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]} · {row[3]}</div>
                                    {row[4] && <div className="text-[10px] text-slate-500 mt-1 font-medium">{row[4]}</div>}
                                </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                                <div className="text-base font-extrabold text-emerald-600">{row[2]}</div>
                                <div className="text-[10px] text-slate-400 font-medium">per night</div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// 3. TRAIN WIDGET
function TrainWidget({ rows }: { rows: string[][] }) {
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

// 4. BUS WIDGET
function BusWidget({ rows }: { rows: string[][] }) {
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
                                    <div className="text-[11px] text-slate-500 mt-0.5 font-medium">{row[2]} → {row[3]} · {row[4]}</div>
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

// 5. CAB WIDGET
function CabWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Navigation} label="Cab / Taxi Options" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-yellow-300 hover:shadow-sm transition-all">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-yellow-50 border border-yellow-100 flex items-center justify-center">
                                    <Navigation size={14} className="text-yellow-600" />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                    <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row[1]} · {row[3]}</div>
                                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">{row[2]}</div>
                                </div>
                            </div>
                            <div className="text-base font-extrabold text-emerald-600">{row[4]}</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// 6. CAR RENTAL WIDGET
function CarRentalWidget({ rows }: { rows: string[][] }) {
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

// 7. ATTRACTION WIDGET
function AttractionWidget({ rows }: { rows: string[][] }) {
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
                                        {row[3] && <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5"><Clock size={9} />{row[3]}</div>}
                                    </div>
                                    {row[4] && <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500 flex-shrink-0"><Star size={11} fill="currentColor" />{row[4]}</div>}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// 8. CONCEPTUAL PLAN WIDGET
function ConceptualPlanWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Navigation} label="Trip Route Plan" />
            <div className="relative">
                <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-200 z-0" />
                <div className="space-y-2 relative z-10">
                    {rows.map((row, i) => (
                        <div key={i} className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-extrabold flex-shrink-0 border-2 border-white shadow-sm">
                                {row[0]}
                            </div>
                            <div className="bg-white border border-slate-200 rounded-xl p-3 flex-1 hover:border-blue-200 hover:shadow-sm transition-all">
                                <div className="text-sm font-bold text-slate-800">{row[1]}</div>
                                <div className="flex items-center gap-2 mt-1">
                                    {row[2] && <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500"><Clock size={9} />{row[2]}</span>}
                                    {row[3] && <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400"><ArrowRight size={9} />{row[3]}</span>}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// 9. ITINERARY WIDGET
function ItineraryWidget({ rows }: { rows: string[][] }) {
    const [expanded, setExpanded] = useState<number | null>(0);
    return (
        <div className="space-y-2">
            <SectionLabel icon={Calendar} label="Day-by-Day Itinerary" />
            <div className="space-y-1.5">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-emerald-200 transition-all">
                        <button
                            className="w-full flex items-center justify-between p-3 text-left"
                            onClick={() => setExpanded(expanded === i ? null : i)}
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-6 h-6 rounded-md bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                                    <Calendar size={11} className="text-emerald-600" />
                                </div>
                                <div className="text-xs font-bold text-slate-700">{row[0]}</div>
                                <div className="text-xs font-semibold text-slate-600">{row[1]}</div>
                            </div>
                            {expanded === i ? <ChevronUp size={13} className="text-slate-400" /> : <ChevronDown size={13} className="text-slate-400" />}
                        </button>
                        {expanded === i && (
                            <div className="px-3 pb-3 pt-0 space-y-1.5 border-t border-slate-100">
                                {row[2] && <div className="flex items-center gap-1.5 text-[11px] text-slate-500"><MapPin size={10} className="text-slate-400" />{row[2]}</div>}
                                {row[3] && <div className="text-[11px] text-slate-400 font-medium">{row[3]}</div>}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

// 10. REPLANNING WIDGET
function ReplanningWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Calendar} label="Revised Itinerary" />
            <div className="space-y-2">
                {rows.map((row, i) => (
                    <div key={i} className="bg-white border border-amber-200 rounded-xl p-3.5 hover:shadow-sm transition-all">
                        <div className="flex items-start gap-3">
                            <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center flex-shrink-0">
                                <Calendar size={12} className="text-amber-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-[10px] font-bold text-slate-400 uppercase">{row[0]}</div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-xs text-slate-500 line-through">{row[1]}</span>
                                    <ArrowRight size={10} className="text-amber-400 flex-shrink-0" />
                                    <span className="text-xs font-bold text-slate-800">{row[2]}</span>
                                </div>
                                {row[3] && <div className="text-[10px] text-amber-600 font-medium mt-0.5">↳ {row[3]}</div>}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// 11. WEATHER WIDGET
function WeatherWidget({ rows }: { rows: string[][] }) {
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
                                        {isOrigin ? <Navigation size={12} className="text-blue-500" /> : <MapPin size={12} className="text-emerald-500" />}
                                    </div>
                                    <div>
                                        <div className="text-sm font-bold text-slate-800">{row[0]}</div>
                                        <div className={`text-[10px] font-bold uppercase tracking-wide mt-0.5 ${isOrigin ? 'text-blue-500' : 'text-emerald-500'}`}>{row[1]}</div>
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

// 12. PACKING ADVISORY WIDGET
function PackingWidget({ rows }: { rows: string[][] }) {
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
                                    <div className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex-shrink-0">{row[2]}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// 13. BOOKING CONFIRMATION WIDGET
function BookingWidget({ rows }: { rows: string[][] }) {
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

// 14. PROFILE WIDGET
function ProfileWidget({ rows }: { rows: string[][] }) {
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

// 15. BUDGET WIDGET
function BudgetWidget({ rows }: { rows: string[][] }) {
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

// 16. NOTIFICATION / ALERT WIDGET
function NotificationWidget({ rows }: { rows: string[][] }) {
    return (
        <div className="space-y-2">
            <SectionLabel icon={Bell} label="Active Alerts" />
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
                                        <RiskBadge text={row[1]} />
                                    </div>
                                    {row[2] && <div className="text-[10px] text-slate-500 font-medium mt-0.5">{row[2]}</div>}
                                    {row[3] && <div className="text-[11px] text-slate-700 mt-1">{row[3]}</div>}
                                    {row[4] && <div className="text-[11px] font-semibold text-slate-600 mt-1.5 flex items-center gap-1"><ArrowRight size={10} />{row[4]}</div>}
                                </div>
                            </div>
                        </div>
                    );
                })}
                {rows.length === 0 && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center gap-2.5">
                        <CheckCircle size={14} className="text-emerald-500" />
                        <span className="text-xs font-semibold text-emerald-700">All clear — no active disruptions detected.</span>
                    </div>
                )}
            </div>
        </div>
    );
}

// 17. GENERIC TABLE FALLBACK
function GenericTableWidget({ tableData }: { tableData: TableData }) {
    return (
        <div className="overflow-x-auto border border-slate-200/90 rounded-xl bg-slate-50/50 shadow-2xs custom-scrollbar">
            <table className="w-full border-collapse text-left text-xs min-w-full">
                <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold">
                        {tableData.headers.map((hdr, hIdx) => (
                            <th key={hIdx} className="p-3 font-bold uppercase tracking-wider text-[10px] whitespace-nowrap">{hdr}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                    {tableData.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/80 transition-colors">
                            {row.map((cell, cIdx) => (
                                <td key={cIdx} className="p-3 text-slate-700 font-medium whitespace-nowrap">{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// ─── Widget Router ────────────────────────────────────────────────────────────

function SmartWidget({ tableData }: { tableData: TableData }) {
    const type = detectWidgetType(tableData.headers);
    switch (type) {
        case 'flight':         return <FlightWidget rows={tableData.rows} />;
        case 'accommodation':  return <AccommodationWidget rows={tableData.rows} />;
        case 'train':          return <TrainWidget rows={tableData.rows} />;
        case 'bus':            return <BusWidget rows={tableData.rows} />;
        case 'cab':            return <CabWidget rows={tableData.rows} />;
        case 'car_rental':     return <CarRentalWidget rows={tableData.rows} />;
        case 'attraction':     return <AttractionWidget rows={tableData.rows} />;
        case 'conceptual_plan':return <ConceptualPlanWidget rows={tableData.rows} />;
        case 'itinerary':      return <ItineraryWidget rows={tableData.rows} />;
        case 'replanning':     return <ReplanningWidget rows={tableData.rows} />;
        case 'weather':        return <WeatherWidget rows={tableData.rows} />;
        case 'packing':        return <PackingWidget rows={tableData.rows} />;
        case 'booking':        return <BookingWidget rows={tableData.rows} />;
        case 'profile':        return <ProfileWidget rows={tableData.rows} />;
        case 'budget':         return <BudgetWidget rows={tableData.rows} />;
        case 'notification':   return <NotificationWidget rows={tableData.rows} />;
        default:               return <GenericTableWidget tableData={tableData} />;
    }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AgentMessage({
    id, text, tableData, links, pdfFile, widgets
}: AgentMessageProps) {
    const hasText   = Boolean(text?.trim());
    const hasTable  = Boolean(tableData?.headers?.length && tableData?.rows?.length);
    const hasLinks  = Boolean(links?.length);
    const hasPdf    = Boolean(pdfFile);

    return (
        <div className="w-fit max-w-full space-y-2 self-start">
            <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-none p-4 sm:p-5 shadow-xs space-y-4 w-fit max-w-full">

                {/* 1. Main Text */}
                {hasText && (
                    <div className="text-slate-800 text-sm leading-relaxed font-normal whitespace-pre-wrap break-words">
                        {text}
                    </div>
                )}

                {/* 2. Smart Widget (auto-detected from tableData.headers) */}
                {hasTable && tableData && (
                    <SmartWidget tableData={tableData} />
                )}

                {/* 3. Legacy Widgets (map, flight_card) */}
                {widgets && widgets.length > 0 && (
                    <div className="space-y-3 pt-1 w-full">
                        {widgets.map((widget, wIdx) => {
                            if (widget.type === 'map') {
                                return (
                                    <div key={wIdx} className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 flex flex-col gap-2 max-w-sm w-full">
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                            <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                                            <span>Map Location: {widget.title || 'Target'}</span>
                                        </div>
                                        <div className="text-[10px] text-slate-400 font-mono">Lat: {widget.lat} / Lng: {widget.lng}</div>
                                        <div className="h-28 bg-slate-100 rounded-lg border border-slate-200/60 flex items-center justify-center text-xs text-slate-400 select-none font-medium">
                                            🗺️ [ Map Display: {widget.lat}, {widget.lng} ]
                                        </div>
                                    </div>
                                );
                            }
                            return null;
                        })}
                    </div>
                )}

                {/* 4. PDF Download Chip */}
                {hasPdf && pdfFile && (
                    <a 
                        href={pdfFile.startsWith('http') || pdfFile.startsWith('/') ? pdfFile : `/api/v1/storage/view/${pdfFile}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex"
                    >
                        <div className="bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 transition-all rounded-xl py-2 px-3.5 flex items-center gap-2.5 text-xs text-slate-600 font-bold cursor-pointer group">
                            <FileText size={14} className="text-rose-500" />
                            <span>{pdfFile.split('/').pop() || 'itinerary.pdf'}</span>
                            <Download size={11} className="text-slate-400 group-hover:text-slate-600 transition-colors" />
                        </div>
                    </a>
                )}

                {/* 5. Links / Sources */}
                {hasLinks && links && (
                    <div className="space-y-2 pt-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            <Link2 size={12} className="text-slate-400" />
                            <span>Sources &amp; References</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                            {links.map((link, idx) => (
                                <MessageLink key={idx} href={link.href} label={link.label} description={link.description} />
                            ))}
                        </div>
                    </div>
                )}


            </div>
        </div>
    );
}
