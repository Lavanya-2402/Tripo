// MyTripsPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Map,
    Plus,
    Search,
    History,
    MapPin,
    Plane,
    CalendarDays,
    Clock3,
    QrCode,
    ChevronRight,
    Loader2,
    AlertTriangle,
    RefreshCw,
    ShieldAlert,
    Zap,
    X,
    TrendingUp,
    Compass,
    Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/routes/routes';
import { useTravelStore } from '@/stores/travelStore';
import { TripHistory } from '@/components/weave/TripHistory';
import axiosInstance from '@/services/axios.config';
import type { Trip as WeaveTrip } from '@/types/travelTypes';

interface ItineraryTrip {
    id: string;
    title: string;
    origin: string;
    destination: string;
    startDate: string;
    endDate: string;
    stopsCount: number;
    status: 'Confirmed' | 'Draft' | 'Past Trip';
    reference?: string;
    voucher?: string;
    flight?: string;
    estimatedCost?: string;
    spentAmount?: string;
    travelers?: number;
}

export default function MyTripsPage() {
    const navigate = useNavigate();
    const { 
        itineraries, 
        fetchItineraries, 
        loading, 
        checkDisruptions, 
        disruptions, 
        replanItinerary, 
        replanning, 
        clearDisruptions 
    } = useTravelStore();

    const [activeTab, setActiveTab] = useState<'upcoming' | 'drafts' | 'past'>('upcoming');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTrip, setSelectedTrip] = useState<string | null>(null);
    const [checkingTripId, setCheckingTripId] = useState<string | null>(null);
    const [disruptionTripId, setDisruptionTripId] = useState<string | null>(null);
    const [replanningAlertId, setReplanningAlertId] = useState<string | null>(null);

    // Adapt global request client configuration to axiosInstance
    const requestAdapter = async (input: RequestInfo | URL, init?: RequestInit) => {
        const headers: any = {};
        if (init?.headers) {
            Object.entries(init.headers).forEach(([k, v]) => {
                headers[k] = v;
            });
        }
        
        const method = (init?.method || 'GET').toLowerCase();
        const urlStr = typeof input === 'string' ? input : (input as any).url || String(input);
        const relativeUrl = urlStr.replace(/https?:\/\/[^\/]+/i, '').replace('/api/v1', '');
        
        let res;
        if (method === 'post') {
            res = await axiosInstance.post(relativeUrl, init?.body ? JSON.parse(init.body as string) : {}, { headers });
        } else {
            res = await axiosInstance.get(relativeUrl, { headers });
        }
        
        return new Response(JSON.stringify(res), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    };

    const adaptTrip = (iti: any): WeaveTrip => {
        return {
            id: iti.id,
            destination: iti.destination,
            origin: iti.origin || 'Delhi',
            country: iti.country || 'India',
            startDate: iti.departure_date,
            endDate: iti.return_date || iti.departure_date,
            travelers: iti.travelers_count || 1,
            budget: iti.total_budget_usd || 1000,
            spent: iti.spent_amount_usd || 0,
            weather: { temperature: 24, condition: 'Clear', rainChance: 0 },
            stops: (iti.items || []).map((x: any, i: number) => ({
                id: x.id || `stop-${i}`, 
                day: x.day || 1, 
                time: x.time || '10:00 AM', 
                title: x.title, 
                subtitle: x.description || 'Sight', 
                category: 'activity' as const, 
                status: 'confirmed' as const, 
                location: { lat: 0, lng: 0 }
            })),
            source: 'Tripo Coordinated Plan',
            dataMode: 'stale',
            refreshedAt: new Date().toISOString(),
            providers: [],
            offers: [],
            weatherSource: 'synthetic',
            relevanceScore: 0.9,
            providerWarnings: [],
            agentTrace: []
        };
    };

    useEffect(() => {
        fetchItineraries();
    }, [fetchItineraries]);

    const handleCheckDisruptions = async (tripId: string) => {
        setCheckingTripId(tripId);
        const alerts = await checkDisruptions(tripId);
        setCheckingTripId(null);
        if (alerts && alerts.length > 0) {
            setDisruptionTripId(tripId);
        }
    };

    const handleReplan = async (itineraryId: string, alertId: string) => {
        setReplanningAlertId(alertId);
        await replanItinerary(itineraryId, alertId);
        setReplanningAlertId(null);
        setDisruptionTripId(null);
        clearDisruptions();
    };

    // Map backend itineraries to high-fidelity list models
    const trips = useMemo<ItineraryTrip[]>(() => {
        return itineraries.map((iti: any) => {
            const start = new Date(iti.departure_date);
            const end = iti.return_date ? new Date(iti.return_date) : null;
            
            const startStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            const endStr = end ? end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
            
            let status: 'Confirmed' | 'Draft' | 'Past Trip' = 'Draft';
            if (iti.status?.toLowerCase() === 'confirmed' || iti.status?.toLowerCase() === 'active') {
                status = 'Confirmed';
            } else if (iti.status?.toLowerCase() === 'past') {
                status = 'Past Trip';
            }

            const flightItem = iti.items?.find((item: any) => 
                item.category?.toLowerCase() === 'flight' || 
                item.category?.toLowerCase() === 'transit'
            );

            return {
                id: iti.id,
                title: iti.title || `Trip to ${iti.destination}`,
                origin: iti.origin || 'Delhi',
                destination: iti.destination,
                startDate: startStr,
                endDate: endStr || 'Flexible',
                stopsCount: iti.items?.length || 0,
                status: status,
                estimatedCost: iti.total_budget_usd ? `$${iti.total_budget_usd}` : undefined,
                spentAmount: iti.spent_amount_usd ? `$${iti.spent_amount_usd}` : '$0',
                travelers: iti.travelers_count || 1,
                reference: iti.id.slice(0, 8).toUpperCase(),
                voucher: `QR-${iti.id.slice(0, 6).toUpperCase()}`,
                flight: flightItem ? flightItem.title : undefined
            };
        });
    }, [itineraries]);

    const stats = useMemo(() => {
        const total = trips.length;
        const upcoming = trips.filter(t => t.status === 'Confirmed').length;
        const drafts = trips.filter(t => t.status === 'Draft').length;
        const totalBudget = itineraries.reduce((sum, iti) => sum + (iti.total_budget_usd || 0), 0);
        return { total, upcoming, drafts, totalBudget };
    }, [trips, itineraries]);

    // Filter logic
    const filteredTrips = useMemo(() => {
        return trips.filter(trip => {
            const matchesSearch = trip.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                trip.destination.toLowerCase().includes(searchQuery.toLowerCase());
            
            if (!matchesSearch) return false;
            
            if (activeTab === 'upcoming') return trip.status === 'Confirmed';
            if (activeTab === 'drafts') return trip.status === 'Draft';
            return trip.status === 'Past Trip';
        });
    }, [trips, searchQuery, activeTab]);

    const handleOpenJourney = (id: string) => {
        navigate(`/journey/${id}`);
    };

    if (loading && itineraries.length === 0) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 text-slate-650">
                <Loader2 size={24} className="text-brand-500 animate-spin" />
                <span className="text-xs font-semibold text-slate-400 mt-2">Loading journeys...</span>
            </div>
        );
    }

    return (
        <div className="h-full w-full overflow-y-auto no-scrollbar pb-16 font-sans">
            {/* Disruption Conflict Modal */}
            {disruptionTripId && disruptions.length > 0 && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn border border-slate-100">
                        <div className="flex items-center justify-between px-5 py-4 bg-rose-50 border-b border-rose-100">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-lg bg-rose-100 flex items-center justify-center text-rose-600">
                                    <ShieldAlert size={16} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-extrabold text-slate-900 leading-tight">Delays & Warnings Identified</h3>
                                    <p className="text-[10px] text-rose-600 font-semibold">{disruptions.length} alert{disruptions.length !== 1 ? 's' : ''} detected</p>
                                </div>
                            </div>
                            <button
                                onClick={() => { setDisruptionTripId(null); clearDisruptions(); }}
                                className="h-7 w-7 rounded-lg hover:bg-rose-100 flex items-center justify-center text-rose-500 transition-colors cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        </div>

                        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto p-2">
                            {disruptions.map((alert) => (
                                <div key={alert.id} className="p-3 space-y-3">
                                    <div className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-100 bg-rose-50/20 text-rose-700">
                                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                                        <div className="text-left">
                                            <span className="text-[9px] font-extrabold uppercase tracking-wide bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded-md">{alert.severity}</span>
                                            <p className="text-xs font-semibold mt-1.5 leading-snug">{alert.description}</p>
                                        </div>
                                    </div>
                                    {alert.replan_suggested && (
                                        <button
                                            onClick={() => handleReplan(disruptionTripId, alert.id)}
                                            disabled={replanningAlertId === alert.id || replanning}
                                            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer border-none"
                                        >
                                            {replanningAlertId === alert.id ? (
                                                <><Loader2 size={13} className="animate-spin" /> Replanning...</>
                                            ) : (
                                                <><Zap size={13} /> Resolve Automatically with AI</>
                                            )}
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-6 max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center shrink-0">
                            <Map size={20} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Saved Journeys</h1>
                            <p className="text-xs text-slate-500 font-semibold leading-relaxed mt-0.5">Previous itineraries and active trip plans monitored in real-time.</p>
                        </div>
                    </div>
                    <Button 
                        onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION)}
                        className="bg-brand-650 hover:bg-brand-700 text-white font-semibold px-4 py-2.5 rounded-lg cursor-pointer flex items-center gap-2 text-xs border-none"
                    >
                        <Plus size={14} />
                        Plan New Journey
                    </Button>
                </div>

                {/* Dashboard Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between shadow-xs">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Journeys</span>
                            <span className="text-2xl font-extrabold text-slate-800">{stats.total}</span>
                        </div>
                        <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                            <Compass size={18} />
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between shadow-xs">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Upcoming Active</span>
                            <span className="text-2xl font-extrabold text-brand-600">{stats.upcoming}</span>
                        </div>
                        <div className="h-10 w-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-500">
                            <Plane size={18} />
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between shadow-xs">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Unconfirmed Drafts</span>
                            <span className="text-2xl font-extrabold text-amber-600">{stats.drafts}</span>
                        </div>
                        <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500">
                            <Sparkles size={18} />
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between shadow-xs">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Coordinated Budget</span>
                            <span className="text-2xl font-extrabold text-emerald-600">${stats.totalBudget.toLocaleString()}</span>
                        </div>
                        <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500">
                            <TrendingUp size={18} />
                        </div>
                    </div>
                </div>

                {/* Filter Tabs & Search Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-0.5 pt-2">
                    <div className="flex gap-1.5 p-0.5 bg-slate-100 rounded-lg w-fit">
                        <button
                            onClick={() => { setActiveTab('upcoming'); setSelectedTrip(null); }}
                            className={`py-1.5 px-3.5 text-xs font-bold rounded-md transition-all cursor-pointer select-none
                                ${activeTab === 'upcoming' 
                                    ? 'bg-white text-slate-800 shadow-xs' 
                                    : 'text-slate-500 hover:text-slate-800'
                                }`}
                        >
                            Active Trips ({trips.filter(t => t.status === 'Confirmed').length})
                        </button>
                        <button
                            onClick={() => { setActiveTab('drafts'); setSelectedTrip(null); }}
                            className={`py-1.5 px-3.5 text-xs font-bold rounded-md transition-all cursor-pointer select-none
                                ${activeTab === 'drafts' 
                                    ? 'bg-white text-slate-800 shadow-xs' 
                                    : 'text-slate-500 hover:text-slate-800'
                                }`}
                        >
                            Drafts ({trips.filter(t => t.status === 'Draft').length})
                        </button>
                        <button
                            onClick={() => { setActiveTab('past'); setSelectedTrip(null); }}
                            className={`py-1.5 px-3.5 text-xs font-bold rounded-md transition-all cursor-pointer select-none
                                ${activeTab === 'past' 
                                    ? 'bg-white text-slate-800 shadow-xs' 
                                    : 'text-slate-500 hover:text-slate-800'
                                }`}
                        >
                            History ({trips.filter(t => t.status === 'Past Trip').length})
                        </button>
                    </div>
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search saved trips..."
                            className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:border-brand-500 transition-colors font-semibold"
                        />
                    </div>
                </div>

                {/* Empty State */}
                {activeTab !== 'past' && filteredTrips.length === 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="h-12 w-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                            <History size={20} />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">No journeys matching filter</h3>
                            <p className="text-xs text-slate-500 font-semibold max-w-sm mt-0.5">Try searching for a different destination or create a new plan with the AI Companion.</p>
                        </div>
                        <Button 
                            onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION)}
                            className="h-9 px-4 bg-brand-50 hover:bg-brand-100 text-brand-650 rounded-lg text-xs font-bold border-none"
                        >
                            Start AI Plan
                        </Button>
                    </div>
                )}

                {/* Trips Grid / History view */}
                {activeTab === 'past' ? (
                    <TripHistory 
                        request={requestAdapter} 
                        apiBase="/api/v1" 
                        adaptTrip={adaptTrip} 
                        onOpen={(t) => handleOpenJourney(t.id)} 
                    />
                ) : filteredTrips.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                        {filteredTrips.map((trip) => (
                            <div 
                                key={trip.id} 
                                className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-brand-200 transition-colors flex flex-col justify-between gap-4 group shadow-xs"
                            >
                                <div className="space-y-3 text-left">
                                    {/* Top Badging */}
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`px-2.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wide border
                                            ${trip.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                                              'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                            {trip.status}
                                        </span>
                                        {trip.reference && (
                                            <span className="text-[10px] text-slate-400 font-mono font-bold select-none">ID: {trip.reference}</span>
                                        )}
                                        {trip.estimatedCost && (
                                            <span className="text-[10px] text-brand-600 font-bold select-none">Budget: {trip.estimatedCost}</span>
                                        )}
                                    </div>

                                    {/* Destination Info block */}
                                    <div className="flex gap-3">
                                        <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500 group-hover:text-brand-600 group-hover:border-brand-100 transition-colors shrink-0">
                                            <MapPin size={16} />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-bold text-slate-900 leading-snug truncate">{trip.title}</h3>
                                            <p className="text-[10px] text-slate-450 font-semibold truncate mt-0.5">{trip.origin} → {trip.destination} · {trip.travelers} traveler{trip.travelers !== 1 ? 's' : ''}</p>
                                        </div>
                                    </div>

                                    {/* Custom flight details if available */}
                                    {trip.flight && (
                                        <div className="flex items-center gap-2 text-[10px] text-slate-550 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                            <Plane size={13} className="text-brand-500" />
                                            <span>Flight: <strong className="font-semibold text-slate-700">{trip.flight}</strong></span>
                                        </div>
                                    )}
                                </div>

                                {/* Details Row & Open Journey Link */}
                                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-4">
                                    <div className="flex gap-3 text-[10px] text-slate-450 font-bold">
                                        <div className="flex items-center gap-1">
                                            <CalendarDays size={13} className="text-slate-400" />
                                            <span>{trip.startDate}</span>
                                        </div>
                                        <span className="opacity-40">|</span>
                                        <div className="flex items-center gap-1">
                                            <Clock3 size={13} className="text-slate-400" />
                                            <span>{trip.stopsCount} stops</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {trip.status === 'Confirmed' && (
                                            <button
                                                onClick={() => setSelectedTrip(selectedTrip === trip.id ? null : trip.id)}
                                                className="h-8 text-[10px] font-bold px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-250 text-slate-700 rounded-lg cursor-pointer flex items-center gap-1 transition-colors select-none"
                                            >
                                                <QrCode size={13} />
                                                Pass
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleCheckDisruptions(trip.id)}
                                            disabled={checkingTripId === trip.id}
                                            title="Check for flight delays & disruptions"
                                            className="h-8 text-[10px] font-bold px-2.5 bg-amber-50 hover:bg-amber-100 border border-amber-100 text-amber-700 rounded-lg cursor-pointer flex items-center gap-1 transition-colors select-none disabled:opacity-60"
                                        >
                                            {checkingTripId === trip.id ? (
                                                <Loader2 size={13} className="animate-spin" />
                                            ) : (
                                                <RefreshCw size={13} />
                                            )}
                                            Alerts
                                        </button>
                                        <button
                                            onClick={() => handleOpenJourney(trip.id)}
                                            className="h-8 text-[10px] font-bold px-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg cursor-pointer flex items-center gap-1 transition-colors select-none"
                                        >
                                            <span>Open Itinerary</span>
                                            <ChevronRight size={13} className="transition-transform duration-150 group-hover:translate-x-1" />
                                        </button>
                                    </div>
                                </div>

                                {/* Digital Boarding Pass overlay */}
                                {selectedTrip === trip.id && (
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col items-center space-y-2 animate-fadeIn mt-2 text-center w-full">
                                        <div className="h-28 w-28 bg-slate-200 border-2 border-white rounded-lg flex items-center justify-center font-mono text-[9px] text-slate-500 shadow-inner">
                                            [VOUCHER BARCODE]
                                        </div>
                                        <span className="text-[10px] font-mono font-bold text-slate-700 bg-slate-200/50 px-2 py-0.5 rounded">{trip.voucher}</span>
                                        <p className="text-[9px] text-slate-400 font-semibold leading-relaxed">Show barcode to flight check-in and hotel desks.</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
