import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plane,
    Compass,
    CloudSun,
    MapPin,
    ArrowRight,
    RefreshCw,
    WalletCards,
    ShieldCheck,
    Bookmark,
    Radio,
    Waypoints,
    CalendarClock,
    ChevronRight,
    Search,
    Map,
    Hotel,
    Utensils
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useAuthStore } from '@/stores/authStore';
import { useTravelStore } from '@/stores/travelStore';
import { travelAPI } from '@/services/api/user/travel.api';
import { ROUTES } from '@/routes/routes';
import { TripAiSearch } from '@/components/weave/TripAiSearch';
import axiosInstance from '@/services/axios.config';

interface TravelOffer {
    id: string;
    kind: 'flight' | 'hotel';
    provider: string;
    title: string;
    duration: string;
    price: number;
    availability: number;
    score: number;
    source: 'live' | 'synthetic' | 'fallback';
    refundable: boolean;
}

interface DestinationPlace {
    id: string;
    name: string;
    category: 'hotel' | 'attraction' | 'restaurant';
    address?: string;
    detail?: string;
}

export default function HomePage() {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const userName = user?.name || user?.email?.split('@')[0] || 'Traveler';

    const { itineraries, fetchItineraries } = useTravelStore();
    const [weatherTemp, setWeatherTemp] = useState(22);
    const [weatherCond, setWeatherCond] = useState('Sunny, clear skies');

    useEffect(() => {
        fetchItineraries();
    }, [fetchItineraries]);

    // Compute active trip properties
    const activeItinerary = itineraries[0];

    const trip = {
        destination: activeItinerary ? activeItinerary.destination : 'Paris',
        startDate: activeItinerary ? new Date(activeItinerary.departure_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Aug 14',
        endDate: activeItinerary?.return_date ? new Date(activeItinerary.return_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Aug 19',
        travelers: activeItinerary ? activeItinerary.travelers : 2,
        weather: { temperature: weatherTemp, condition: weatherCond, rainChance: 10 },
        stopsCount: activeItinerary?.items?.length || 12,
        spent: activeItinerary?.spent_usd || 85200,
        source: 'Live supplier inventory + Open-Meteo',
        dataMode: 'live'
    };

    useEffect(() => {
        const fetchWeather = async () => {
            if (activeItinerary) {
                try {
                    const startStr = activeItinerary.departure_date;
                    const endStr = activeItinerary.return_date || activeItinerary.departure_date;
                    const forecast = (await travelAPI.getWeather(activeItinerary.destination, startStr, endStr)) as any;
                    if (forecast && forecast.length > 0) {
                        setWeatherTemp(forecast[0].temp_high_c);
                        setWeatherCond(forecast[0].condition);
                    }
                } catch (e) {
                    console.error('Failed to fetch dashboard weather:', e);
                }
            }
        };
        fetchWeather();
    }, [activeItinerary]);

    // Replan bar simulation states
    const [replanRunning, setReplanRunning] = useState(false);
    const [replanSeconds, setReplanSeconds] = useState(0);
    const [replanLastMs, setReplanLastMs] = useState<number | null>(null);
    const [replanStatus, setReplanStatus] = useState('');

    // Explore places categories
    const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
    const [placeFilter, setPlaceFilter] = useState<'hotel' | 'attraction' | 'restaurant'>('hotel');

    // Simulate Replan timer effect
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (replanRunning) {
            const start = performance.now();
            interval = setInterval(() => {
                const elapsed = (performance.now() - start) / 1000;
                if (elapsed >= 8.6) {
                    setReplanRunning(false);
                    setReplanLastMs(8600);
                    setReplanSeconds(8.6);
                    setReplanStatus('Successfully synchronized multi-agent constraints in 8.6s!');
                    clearInterval(interval);
                } else {
                    setReplanSeconds(elapsed);
                }
            }, 100);
        }
        return () => clearInterval(interval);
    }, [replanRunning]);

    const handleReplan = () => {
        setReplanRunning(true);
        setReplanSeconds(0);
        setReplanLastMs(null);
        setReplanStatus('Agents coordinating updated schedule...');
    };

    // Mock offer list
    const offers: TravelOffer[] = [
        { id: 'f1', kind: 'flight', provider: 'Air France', title: 'AF 225 - Economy Direct', duration: '9h 45m', price: 42000, availability: 4, score: 0.98, source: 'live', refundable: true },
        { id: 'f2', kind: 'flight', provider: 'Emirates', title: 'EK 543 - Business Class', duration: '12h 10m', price: 112000, availability: 2, score: 0.91, source: 'live', refundable: true },
        { id: 'h1', kind: 'hotel', provider: 'Hotel Lutetia', title: 'Superior Classic Room', duration: '3 nights', price: 28500, availability: 1, score: 0.95, source: 'live', refundable: false },
        { id: 'h2', kind: 'hotel', provider: 'Caron de Beaumarchais', title: 'Double Heritage Room', duration: '3 nights', price: 14700, availability: 3, score: 0.88, source: 'fallback', refundable: true }
    ];

    // Mock places list
    const places: DestinationPlace[] = [
        { id: 'p1', name: 'Hotel Lutetia', category: 'hotel', address: '45 Boulevard Raspail', detail: '5 stars · Art Deco classic' },
        { id: 'p2', name: 'Hotel Caron de Beaumarchais', category: 'hotel', address: '12 Rue Vieille-du-Temple', detail: '3 stars · 18th-century theme' },
        { id: 'p3', name: 'Louvre Museum', category: 'attraction', address: 'Rue de Rivoli', detail: 'Highlights: Mona Lisa, Winged Victory' },
        { id: 'p4', name: 'Jardin du Luxembourg', category: 'attraction', address: '6th Arrondissement', detail: 'French gardens, fountains' },
        { id: 'p5', name: 'Le Comptoir de La Relais', category: 'restaurant', address: '9 Carrefour de l\'Odéon', detail: 'Cuisine: Classic French Bistro' },
        { id: 'p6', name: 'Café de Flore', category: 'restaurant', address: '172 Boulevard Saint-Germain', detail: 'Cuisine: Coffee, pastries, historic café' }
    ];

    const quickActions = [
        {
            label: 'Plan a weekend trip',
            desc: 'Get quick weekend trip ideas',
            icon: Compass,
            bgColor: 'bg-brand-50/40 hover:bg-brand-50',
            borderColor: 'border-slate-200 hover:border-brand-300',
            iconColor: 'text-brand-650 bg-brand-100/50',
            action: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION)
        },
        {
            label: 'Check flight status',
            desc: 'Check if your flight is on time',
            icon: Plane,
            bgColor: 'bg-blue-50/40 hover:bg-blue-50',
            borderColor: 'border-slate-200 hover:border-blue-300',
            iconColor: 'text-blue-650 bg-blue-100/50',
            action: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION + '?q=flight status')
        },
        {
            label: 'Find restaurants nearby',
            desc: 'Find good places to eat near you',
            icon: MapPin,
            bgColor: 'bg-emerald-50/40 hover:bg-emerald-50',
            borderColor: 'border-slate-200 hover:border-emerald-300',
            iconColor: 'text-emerald-650 bg-emerald-100/50',
            action: () => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION + '?q=restaurants')
        },
    ];

    const suggestions = [
        'Plan a seven-day trip within my budget',
        'Compare live flight and hotel options',
        'Build a quieter, accessible itinerary',
        'Explain the sources behind recommendations'
    ];

    const formatMoney = (val: number) => {
        return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
    };

    return (
        <div className="space-y-6  mx-auto font-sans h-full overflow-y-auto custom-scrollbar bg-white">
            {/* Greeting & Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                        Good day, <span className="text-brand-600">{userName}</span>
                    </h1>
                    <p className="text-slate-555 text-xs mt-0.5 font-medium">Your travel helper is ready. Everything looks clear.</p>
                </div>
            </div>

            {/* Compact Active Trip Banner */}
            <div className="relative overflow-hidden bg-slate-900 text-white p-5 rounded-md border border-slate-800">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] uppercase tracking-wider font-extrabold bg-brand-600/20 text-brand-400 px-2 py-0.5 rounded-md border border-brand-500/20">Active Journey</span>
                            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Live Supplier Mode</span>
                        </div>
                        <h2 className="text-lg md:text-xl font-bold tracking-tight">Flight to {trip.destination} in 3 days</h2>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400 font-semibold">
                            <span className="flex items-center gap-1.5">
                                <CloudSun size={14} className="text-brand-400" />
                                {trip.weather.temperature}°C · {trip.weather.condition}
                            </span>
                            <span className="text-slate-700 hidden sm:inline">•</span>
                            <span className="flex items-center gap-1.5">
                                <CalendarClock size={14} className="text-slate-400" />
                                {trip.startDate} to {trip.endDate}
                            </span>
                            <span className="text-slate-700 hidden sm:inline">•</span>
                            <span className="flex items-center gap-1.5">
                                <MapPin size={14} className="text-slate-400" />
                                Charles de Gaulle (CDG)
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
                        <Button
                            onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.MY_TRIPS)}
                            className="bg-brand-600 hover:bg-brand-500 text-white font-bold px-4 py-2 rounded-md cursor-pointer text-xs border-none"
                        >
                            View Itinerary
                            <ArrowRight size={13} className="ml-1.5" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Quick Action Shortcuts */}
            <div className="space-y-3">
                <SectionHeader title="Quick Actions" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {quickActions.map((action, idx) => (
                        <button
                            key={idx}
                            onClick={action.action}
                            className={`flex items-center justify-between gap-4 p-4 rounded-md border transition-all duration-200 cursor-pointer text-left w-full hover:-translate-y-0.5 bg-white border-slate-200/80 hover:border-slate-300`}
                        >
                            <div className="space-y-0.5 min-w-0 flex-1">
                                <h4 className="text-sm font-bold text-slate-800 truncate">{action.label}</h4>
                                <p className="text-xs text-slate-500 truncate">{action.desc}</p>
                            </div>
                            <div className={`p-2.5 rounded-md shrink-0 flex items-center justify-center ${action.iconColor}`}>
                                <action.icon size={18} />
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Real-time Re-plan Responsiveness Widget */}
            <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-md bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0">
                            <RefreshCw size={15} className={replanRunning ? 'animate-spin' : ''} />
                        </div>
                        <div>
                            <h3 className="text-xs font-bold text-slate-800">Real-time Re-plan</h3>
                            <p className="text-[10px] text-slate-400 font-semibold leading-none mt-0.5">Target: fully plan updated route in under 60 seconds</p>
                        </div>
                    </div>
                    <button
                        onClick={handleReplan}
                        disabled={replanRunning}
                        className="text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-250 py-1.5 px-3 rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {replanRunning ? 'Re-planning...' : 'Re-plan now'}
                    </button>
                </div>

                {(replanRunning || replanLastMs !== null) && (
                    <div className="space-y-2 pt-1 border-t border-slate-50">
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-brand-600 transition-all duration-200 rounded-full"
                                style={{ width: `${replanRunning ? Math.min(100, (replanSeconds / 60) * 100) : 100}%` }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-bold">
                            <div className="text-slate-700">
                                <span>{replanRunning ? `${replanSeconds.toFixed(1)}s` : `${(replanLastMs! / 1000).toFixed(1)}s`}</span>
                                <span className="text-slate-450 font-semibold"> / 60.0s target</span>
                            </div>
                            {!replanRunning && replanLastMs && (
                                <span className="text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-100 font-extrabold">Within target</span>
                            )}
                        </div>
                    </div>
                )}
                {replanStatus && (
                    <p className="text-[10px] text-slate-500 font-semibold">{replanStatus}</p>
                )}
            </div>

            {/* Trip Signals (Dashboard State Feed) */}
            <div className="space-y-3">
                <SectionHeader title="Trip Signals" />
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                    <div className="bg-white border border-slate-200 rounded-md p-3.5 flex items-start gap-3">
                        <div className="p-2 rounded-md bg-sky-50 text-sky-600 shrink-0">
                            <Radio size={14} />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-[11px] font-bold text-slate-700 truncate">Agent stream live</h4>
                            <p className="text-[9px] text-slate-400 font-medium leading-relaxed mt-0.5">Status events arrive in real-time</p>
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-3.5 flex items-start gap-3">
                        <div className="p-2 rounded-md bg-amber-50 text-amber-600 shrink-0">
                            <CloudSun size={14} />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-[11px] font-bold text-slate-700 truncate">{trip.weather.temperature}°C · {trip.destination}</h4>
                            <p className="text-[9px] text-slate-400 font-medium leading-relaxed mt-0.5">Forecast source: Open-Meteo</p>
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-3.5 flex items-start gap-3">
                        <div className="p-2 rounded-md bg-brand-50 text-brand-600 shrink-0">
                            <Waypoints size={14} />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-[11px] font-bold text-slate-700 truncate">{trip.stopsCount} planned activities</h4>
                            <p className="text-[9px] text-slate-400 font-medium leading-relaxed mt-0.5">{trip.source}</p>
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-3.5 flex items-start gap-3">
                        <div className="p-2 rounded-md bg-purple-50 text-purple-600 shrink-0">
                            <ShieldCheck size={14} />
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-[11px] font-bold text-slate-700 truncate">No active alerts</h4>
                            <p className="text-[9px] text-slate-400 font-medium leading-relaxed mt-0.5">All clear · CDG airport operating normal</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Offer Marketplace */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <SectionHeader title="Supplier Offers Layer" />
                    <span className="text-[10px] font-bold bg-white text-slate-550 border border-slate-200 px-2 py-0.5 rounded-md">Live availability</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Flights Column */}
                    <div className="space-y-2.5">
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-1">Flights</h3>
                        <div className="space-y-2">
                            {offers.filter(o => o.kind === 'flight').map(offer => (
                                <div key={offer.id} className="bg-white border border-slate-200/90 rounded-md p-4 flex flex-col justify-between gap-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="text-sm font-bold text-slate-800 leading-snug">{offer.title}</h4>
                                            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{offer.provider} · {offer.duration} · {offer.availability} left</p>
                                        </div>
                                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border uppercase
                                            ${offer.source === 'live' ? 'bg-sky-50 text-sky-600 border-sky-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                            {offer.source}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-slate-50 pt-2.5">
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-sm font-extrabold text-slate-800">{formatMoney(offer.price)}</span>
                                            <span className="text-[10px] text-slate-400 font-semibold">{Math.round(offer.score * 100)}% match</span>
                                        </div>
                                        <button className="text-[10px] font-bold text-brand-600 hover:text-brand-700 bg-brand-50/50 hover:bg-brand-50 border border-brand-100 py-1.5 px-3 rounded-md transition-colors cursor-pointer">
                                            Simulate Hold
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Hotels Column */}
                    <div className="space-y-2.5">
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-1">Hotels</h3>
                        <div className="space-y-2">
                            {offers.filter(o => o.kind === 'hotel').map(offer => (
                                <div key={offer.id} className="bg-white border border-slate-200/90 rounded-md p-4 flex flex-col justify-between gap-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="text-sm font-bold text-slate-800 leading-snug">{offer.title}</h4>
                                            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{offer.provider} · {offer.duration} · {offer.availability} left</p>
                                        </div>
                                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border uppercase
                                            ${offer.source === 'live' ? 'bg-sky-50 text-sky-600 border-sky-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                            {offer.source}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-slate-50 pt-2.5">
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-sm font-extrabold text-slate-800">{formatMoney(offer.price)}</span>
                                            <span className="text-[10px] text-slate-400 font-semibold">{Math.round(offer.score * 100)}% match</span>
                                        </div>
                                        <button className="text-[10px] font-bold text-brand-600 hover:text-brand-700 bg-brand-50/50 hover:bg-brand-50 border border-brand-100 py-1.5 px-3 rounded-md transition-colors cursor-pointer">
                                            Simulate Hold
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Explore Nearby (Places) */}
            <div className="space-y-3">
                <SectionHeader title="Explore Nearby" />
                <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
                    {/* Place Filter Tabs */}
                    <div className="flex gap-1.5 p-0.5 bg-slate-100 rounded-md self-start w-fit">
                        <button
                            onClick={() => { setPlaceFilter('hotel'); setSelectedPlaceId(null); }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${placeFilter === 'hotel' ? 'bg-white text-slate-850' : 'text-slate-500 hover:text-slate-850'}`}
                        >
                            Hotels
                        </button>
                        <button
                            onClick={() => { setPlaceFilter('attraction'); setSelectedPlaceId(null); }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${placeFilter === 'attraction' ? 'bg-white text-slate-850' : 'text-slate-500 hover:text-slate-850'}`}
                        >
                            Things to do
                        </button>
                        <button
                            onClick={() => { setPlaceFilter('restaurant'); setSelectedPlaceId(null); }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer ${placeFilter === 'restaurant' ? 'bg-white text-slate-850' : 'text-slate-500 hover:text-slate-850'}`}
                        >
                            Restaurants
                        </button>
                    </div>

                    {/* Places Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {places.filter(p => p.category === placeFilter).map(place => (
                            <div
                                key={place.id}
                                onClick={() => setSelectedPlaceId(place.id)}
                                className={`p-4 rounded-md border text-left cursor-pointer transition-all duration-150 flex items-start justify-between gap-3
                                    ${selectedPlaceId === place.id
                                        ? 'border-brand-500 bg-brand-50/10'
                                        : 'border-slate-200 hover:border-slate-300 bg-slate-50/20'
                                    }`}
                            >
                                <div className="space-y-1">
                                    <h4 className="text-xs font-bold text-slate-800">{place.name}</h4>
                                    <p className="text-[10px] text-slate-400 font-semibold">{place.address}</p>
                                    <p className="text-[10px] text-slate-500 font-medium leading-relaxed pt-0.5">{place.detail}</p>
                                </div>
                                <div className="shrink-0 flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-brand-600 transition-colors">
                                    <span>Focus</span>
                                    <ChevronRight size={12} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Suggested AI Prompts */}
            <div className="space-y-3">
                <SectionHeader title="Ask the AI Companion" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {suggestions.map((prompt, idx) => (
                        <button
                            key={idx}
                            onClick={() => navigate(ROUTES.PROTECTED_ROUTES.USERS.COMPANION + `?q=${encodeURIComponent(prompt)}`)}
                            className="w-full text-left p-3.5 rounded-md border border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/10 transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 text-xs font-semibold text-slate-700 hover:text-brand-700"
                        >
                            <span>{prompt}</span>
                            <ChevronRight size={13} className="text-slate-350 shrink-0" />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
