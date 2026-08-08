import React, { useState } from 'react';
import {
    MapPin,
    Clock,
    ChevronRight,
    Map,
    AlertTriangle,
    Zap,
    ShieldAlert,
    X,
    Loader2
} from 'lucide-react';
import { useTravelStore, type DisruptionAlert } from '@/stores/travelStore';

interface ItineraryItem {
    time: string;
    activity: string;
    type: 'food' | 'attraction' | 'stay' | 'transit';
    location: string;
}

interface DayPlan {
    day: string;
    date: string;
    items: ItineraryItem[];
}

interface ItineraryPanelProps {
    title: string;
    onClose: () => void;
}

// ---------------------------------------------------------------------------
// Disruption Conflict Modal
// ---------------------------------------------------------------------------
interface DisruptionModalProps {
    alerts: DisruptionAlert[];
    itineraryId: string;
    onClose: () => void;
}

function DisruptionModal({ alerts, itineraryId, onClose }: DisruptionModalProps) {
    const { replanItinerary, replanning } = useTravelStore();
    const [replanningId, setReplanningId] = useState<string | null>(null);

    const handleReplan = async (alertId: string) => {
        setReplanningId(alertId);
        await replanItinerary(itineraryId, alertId);
        setReplanningId(null);
        onClose();
    };

    const severityStyles = (severity: string) => {
        switch (severity.toLowerCase()) {
            case 'critical': return 'bg-red-50 border-red-200 text-red-700';
            case 'high':     return 'bg-orange-50 border-orange-200 text-orange-700';
            case 'medium':   return 'bg-amber-50 border-amber-200 text-amber-700';
            default:         return 'bg-slate-50 border-slate-200 text-slate-600';
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-red-50">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-md bg-red-100 border border-red-200 flex items-center justify-center text-red-600">
                            <ShieldAlert size={16} />
                        </div>
                        <div>
                            <h3 className="text-sm font-extrabold text-slate-900">Travel Disruptions Detected</h3>
                            <p className="text-[10px] text-red-600 font-semibold">{alerts.length} alert{alerts.length !== 1 ? 's' : ''} need your attention</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="h-7 w-7 rounded-md hover:bg-red-100 flex items-center justify-center text-slate-500 transition-colors cursor-pointer">
                        <X size={14} />
                    </button>
                </div>

                {/* Alerts List */}
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {alerts.map((alert) => (
                        <div key={alert.id} className="px-5 py-4 space-y-3">
                            <div className={`flex items-start gap-2.5 p-3 rounded-md border ${severityStyles(alert.severity)}`}>
                                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[10px] font-extrabold uppercase">{alert.severity}</span>
                                        <span className="text-[10px] font-bold opacity-60">·</span>
                                        <span className="text-[10px] font-bold capitalize">{alert.disruption_type.replace(/_/g, ' ')}</span>
                                    </div>
                                    <p className="text-xs font-semibold mt-0.5 leading-snug">{alert.description}</p>
                                </div>
                            </div>

                            {alert.replan_suggested && (
                                <button
                                    onClick={() => handleReplan(alert.id)}
                                    disabled={replanningId === alert.id || replanning}
                                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white rounded-md text-xs font-bold transition-colors cursor-pointer select-none"
                                >
                                    {replanningId === alert.id ? (
                                        <>
                                            <Loader2 size={13} className="animate-spin" />
                                            AI Re-planning…
                                        </>
                                    ) : (
                                        <>
                                            <Zap size={13} />
                                            Auto Re-plan with AI
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100">
                    <button onClick={onClose} className="text-xs font-bold text-slate-500 hover:text-slate-850 transition-colors cursor-pointer">
                        Dismiss & handle manually
                    </button>
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main ItineraryPanel
// ---------------------------------------------------------------------------
export default function ItineraryPanel({ title, onClose }: ItineraryPanelProps) {
    const { activeItinerary, disruptions, checkingDisruptions, checkDisruptions, clearDisruptions } = useTravelStore();
    const [showDisruptionModal, setShowDisruptionModal] = useState(false);

    const handleCheckDisruptions = async () => {
        if (!activeItinerary) return;
        const alerts = await checkDisruptions(activeItinerary.id);
        if (alerts.length > 0) {
            setShowDisruptionModal(true);
        }
    };

    const handleCloseModal = () => {
        setShowDisruptionModal(false);
        clearDisruptions();
    };

    // Curated fallback mock itinerary timeline if no itinerary is selected or active
    const mockDays: DayPlan[] = [
        {
            day: "Day 1",
            date: "Saturday",
            items: [
                { time: "09:00 AM", activity: "Breakfast at La Parisienne", type: "food", location: "Marais District" },
                { time: "11:30 AM", activity: "Jardin du Luxembourg Walk", type: "attraction", location: "Saint-Germain" },
                { time: "03:00 PM", activity: "Coffee & macarons at Café de Flore", type: "food", location: "Saint-Germain" },
                { time: "07:30 PM", activity: "Dinner at Le Comptoir de La Relais", type: "food", location: "Odeon" }
            ]
        },
        {
            day: "Day 2",
            date: "Sunday",
            items: [
                { time: "10:00 AM", activity: "Louvre Museum Highlights Tour", type: "attraction", location: "Rue de Rivoli" },
                { time: "02:00 PM", activity: "Vintage Shopping & Gallery Crawl", type: "attraction", location: "Le Marais" },
                { time: "06:00 PM", activity: "Sunset view from Arc de Triomphe", type: "attraction", location: "Champs-Élysées" }
            ]
        }
    ];

    // Compute dynamic timeline from activeItinerary
    const getDays = (): DayPlan[] => {
        if (!activeItinerary || !activeItinerary.items || activeItinerary.items.length === 0) {
            return mockDays;
        }

        const items = activeItinerary.items;
        const daysMap: { [key: number]: any[] } = {};

        items.forEach((item: any) => {
            const dayNum = item.day || 1;
            if (!daysMap[dayNum]) {
                daysMap[dayNum] = [];
            }
            daysMap[dayNum].push(item);
        });

        return Object.keys(daysMap)
            .map((dayKey) => {
                const dayNum = Number(dayKey);
                const dayItems = daysMap[dayNum];

                return {
                    day: `Day ${dayNum}`,
                    date: `Timeline Plan`,
                    items: dayItems.map((item: any) => {
                        let cat: 'food' | 'attraction' | 'stay' | 'transit' = 'attraction';
                        const catLower = item.category?.toLowerCase();
                        if (catLower?.includes('food') || catLower?.includes('restaurant') || catLower?.includes('eat')) {
                            cat = 'food';
                        } else if (catLower?.includes('hotel') || catLower?.includes('stay') || catLower?.includes('accommodation')) {
                            cat = 'stay';
                        } else if (catLower?.includes('flight') || catLower?.includes('transit') || catLower?.includes('transport')) {
                            cat = 'transit';
                        }

                        return {
                            time: item.time_slot || (item.start_time ? item.start_time.slice(0, 5) : "All Day"),
                            activity: item.title,
                            type: cat,
                            location: item.location || 'Location Pending'
                        };
                    })
                };
            })
            .sort((a, b) => a.day.localeCompare(b.day, undefined, { numeric: true }));
    };

    const days = getDays();

    const getTypeStyles = (type: string) => {
        switch (type) {
            case 'food':        return 'bg-amber-50 text-amber-700 border-amber-100';
            case 'attraction':  return 'bg-emerald-50 text-emerald-700 border-emerald-100';
            case 'stay':        return 'bg-blue-50 text-blue-700 border-blue-100';
            case 'transit':     return 'bg-purple-50 text-purple-700 border-purple-100';
            default:            return 'bg-slate-50 text-slate-700 border-slate-100';
        }
    };

    return (
        <>
            {/* Disruption conflict modal */}
            {showDisruptionModal && disruptions.length > 0 && activeItinerary && (
                <DisruptionModal
                    alerts={disruptions}
                    itineraryId={activeItinerary.id}
                    onClose={handleCloseModal}
                />
            )}

            <div className="h-full flex flex-col bg-white overflow-hidden font-sans">

                {/* Inline disruption badge strip (when alerts exist but modal is closed) */}
                {disruptions.length > 0 && !showDisruptionModal && (
                    <button
                        onClick={() => setShowDisruptionModal(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-red-50 border-b border-red-100 text-red-700 w-full text-left hover:bg-red-100 transition-colors cursor-pointer"
                    >
                        <AlertTriangle size={12} className="shrink-0" />
                        <span className="text-[10px] font-bold flex-1">
                            {disruptions.length} disruption{disruptions.length !== 1 ? 's' : ''} detected — click to review
                        </span>
                        <ChevronRight size={12} />
                    </button>
                )}

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar">
                    {/* Visual Map Placeholder Card */}
                    <div className="relative h-44 rounded-md border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center shrink-0">
                        <div className="absolute inset-0 bg-[#e3f2fd]/60 opacity-80" style={{
                            backgroundImage: 'radial-gradient(#90caf9 1.5px, transparent 1.5px)',
                            backgroundSize: '16px 16px'
                        }}></div>
                        <div className="absolute top-8 left-10 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-brand-200/50 animate-bounce"></div>
                        <div className="absolute top-20 left-44 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-brand-200/50"></div>
                        <div className="absolute top-28 left-20 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-brand-200/50"></div>

                        <svg className="absolute inset-0 h-full w-full pointer-events-none">
                            <path d="M 40,32 Q 130,80 176,80 T 80,112" fill="none" stroke="#113F67" strokeWidth="2.5" strokeDasharray="5,5" />
                        </svg>

                        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs py-1.5 px-3 rounded-md border border-slate-200 shadow-sm flex items-center gap-2 text-xs font-bold text-slate-700">
                            <Map size={13} className="text-brand-500 animate-spin" style={{ animationDuration: '6s' }} />
                            <span>Live Route Alignment</span>
                        </div>
                    </div>

                    {/* Day Timelines */}
                    <div className="space-y-6">
                        {days.map((dayPlan, dayIdx) => (
                            <div key={dayIdx} className="space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                                    <h3 className="text-xs font-extrabold text-slate-900 tracking-wider uppercase flex items-center gap-1.5">
                                        <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse"></span>
                                        {dayPlan.day}
                                    </h3>
                                    <span className="text-[11px] text-slate-400 font-bold">{dayPlan.date}</span>
                                </div>

                                <div className="relative pl-4 space-y-4 border-l border-slate-250 ml-1.5">
                                    {dayPlan.items.map((item, itemIdx) => (
                                        <div key={itemIdx} className="relative group">
                                            {/* Timeline Dot */}
                                            <div className="absolute -left-[21.5px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-slate-300 group-hover:bg-brand-500 transition-colors"></div>

                                            <div className="flex items-start justify-between gap-2">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[11px] text-slate-400 font-bold flex items-center gap-0.5">
                                                            <Clock size={11} />
                                                            {item.time}
                                                        </span>
                                                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md border font-semibold ${getTypeStyles(item.type)}`}>
                                                            {item.type}
                                                        </span>
                                                    </div>
                                                    <h4 className="text-xs font-bold text-slate-800 leading-tight group-hover:text-brand-600 transition-colors">
                                                        {item.activity}
                                                    </h4>
                                                    <p className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                                                        <MapPin size={9} />
                                                        {item.location}
                                                    </p>
                                                </div>
                                                <ChevronRight size={14} className="text-slate-300 group-hover:text-slate-550 transition-colors shrink-0 mt-0.5" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}
