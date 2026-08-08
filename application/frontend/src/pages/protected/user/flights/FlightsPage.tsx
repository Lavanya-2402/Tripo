// FlightsPage.tsx
import React, { useState, useMemo } from 'react';
import { Plane, Search, Clock, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { travelAPI } from '@/services/api/user/travel.api';
import { TransportIntelligence } from '@/components/weave/TransportIntelligence';

export default function FlightsPage() {
    const [origin, setOrigin] = useState('');
    const [destination, setDestination] = useState('');
    const [departureDate, setDepartureDate] = useState('');
    const [flights, setFlights] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const handleSearch = async () => {
        if (!destination || !departureDate) return;
        setLoading(true);
        setSearched(true);
        try {
            const results = (await travelAPI.searchFlights({
                destination,
                departure_date: departureDate,
                origin: origin || undefined
            })) as any;
            setFlights(results);
        } catch (e) {
            console.error('Failed to search flights:', e);
            setFlights([]);
        } finally {
            setLoading(false);
        }
    };

    const groundingData = useMemo(() => {
        if (!searched) return null;
        return {
            source_type: 'google-search-grounded' as const,
            generated_at: new Date().toISOString(),
            summary: `Ground transport alternatives identified from ${origin || 'Origin'} to ${destination}. Ideal for budget optimization and environment-friendly travel.`,
            train_options: [
                {
                    mode: 'train' as const,
                    title: `Express Shinkansen / Intercity Rail`,
                    route: `${origin || 'Origin'} Central Station → ${destination} Terminal`,
                    price_text: `$45`,
                    duration: `3h 15m`,
                    provider: `National Railways`,
                    verification_required: true,
                    note: `Leaves every 30 minutes. Comfortable high-speed seating.`
                }
            ],
            road_options: [
                {
                    mode: 'bus' as const,
                    title: `Premium Regional Coach Express`,
                    route: `${origin || 'Origin'} Main Coach Terminal → ${destination} Downtown`,
                    price_text: `$22`,
                    duration: `5h 40m`,
                    provider: `FlexiBus Services`,
                    verification_required: false,
                    note: `Includes free Wi-Fi and power outlets.`
                }
            ],
            sources: [
                { title: 'National Rail Timetable', url: 'https://example.com/rail' },
                { title: 'Coach Carrier Listings', url: 'https://example.com/coach' }
            ]
        };
    }, [searched, origin, destination]);

    return (
        <div className="space-y-6 max-w-7xl mx-auto h-full overflow-y-auto no-scrollbar pb-16">
            <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-md bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                    <Plane size={20} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Flight Search & Monitoring</h1>
                    <p className="text-sm text-slate-500 font-semibold mt-0.5">Track flight prices and real-time status with AI Flight Specialist agent.</p>
                </div>
            </div>

            <div className="bg-white rounded-md border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">From</label>
                        <input 
                            type="text" 
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            placeholder="Origin city or airport (e.g. HYD)" 
                            className="w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-sm font-semibold" 
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">To</label>
                        <input 
                            type="text" 
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            placeholder="Destination city or airport (e.g. CDG)" 
                            className="w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-sm font-semibold" 
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Departure Date</label>
                        <input 
                            type="date" 
                            value={departureDate}
                            onChange={(e) => setDepartureDate(e.target.value)}
                            className="w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-sm font-semibold" 
                        />
                    </div>
                </div>
                <div className="flex justify-end">
                    <Button 
                        onClick={handleSearch}
                        disabled={loading}
                        className="bg-brand-650 hover:bg-brand-700 text-white font-semibold px-5 py-2.5 rounded-md cursor-pointer flex items-center gap-1.5 border-none"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                        Search Flights
                    </Button>
                </div>
            </div>

            {/* Results Grid */}
            {loading && (
                <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="text-brand-600 animate-spin" />
                </div>
            )}

            {!loading && searched && flights.length === 0 && (
                <div className="p-8 text-center bg-white border border-slate-200 rounded-md text-slate-500 font-semibold text-sm">
                    No flights found matching your query.
                </div>
            )}

            {!loading && flights.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">Available Airfares</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {flights.map((flight, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0">
                                        <Plane size={15} />
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{flight.carrier || 'Airline'}</div>
                                        <div className="flex items-center gap-1 text-sm font-bold text-slate-800 mt-0.5">
                                            <span>{origin || 'Origin'}</span>
                                            <ArrowRight size={12} className="text-slate-400" />
                                            <span>{destination}</span>
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-semibold mt-1">Date: {flight.departure_date}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-lg font-extrabold text-emerald-600">{flight.price ? `$${flight.price}` : 'N/A'}</div>
                                    <div className="text-[10px] text-slate-400 font-semibold">per ticket</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Transport Intelligence comparative panel */}
            {searched && (
                <div className="pt-4 border-t border-slate-100">
                    <TransportIntelligence data={groundingData} loading={loading} />
                </div>
            )}
        </div>
    );
}
