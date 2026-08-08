// JourneyPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { JourneyExperience } from '@/components/weave/JourneyExperience';
import { useTravelStore } from '@/stores/travelStore';
import type { Trip, DestinationPlace, JourneyTab, OfferSortMode, ItineraryStop } from '@/types/travelTypes';

export default function JourneyPage() {
    const { tripId } = useParams<{ tripId: string }>();
    const navigate = useNavigate();
    const { itineraries, fetchItineraries, loading } = useTravelStore();

    const [selectedStop, setSelectedStop] = useState<string>('');
    const [selectedPlace, setSelectedPlace] = useState<string>('');

    useEffect(() => {
        fetchItineraries();
    }, [fetchItineraries]);

    const activeItinerary = useMemo(() => {
        if (!tripId || itineraries.length === 0) return null;
        return itineraries.find((iti: any) => iti.id === tripId);
    }, [itineraries, tripId]);

    const tripData = useMemo<Trip | null>(() => {
        if (!activeItinerary) return null;
        
        const mappedStops: ItineraryStop[] = (activeItinerary.items || []).map((item: any, index: number) => {
            return {
                id: item.id || `stop-${index}`,
                day: item.day || 1,
                time: item.time || '10:00 AM',
                title: item.title || 'Sightseeing',
                subtitle: item.description || item.category || 'Details',
                category: (['flight', 'stay', 'food', 'activity', 'transfer'].includes(item.category?.toLowerCase()) 
                    ? item.category.toLowerCase() 
                    : 'activity') as ItineraryStop['category'],
                status: 'confirmed',
                location: {
                    lat: Number(item.latitude) || 15.2993, // default Goa coords fallback
                    lng: Number(item.longitude) || 74.1240
                },
                price: item.cost_usd ? Number(item.cost_usd) : undefined,
                duration: item.duration || '2h',
                confirmation: item.id.slice(0, 8).toUpperCase()
            };
        });

        return {
            id: activeItinerary.id,
            destination: activeItinerary.destination,
            country: activeItinerary.country || 'India',
            startDate: activeItinerary.departure_date,
            endDate: activeItinerary.return_date || activeItinerary.departure_date,
            travelers: activeItinerary.travelers_count || 1,
            budget: activeItinerary.total_budget_usd || 1000,
            spent: activeItinerary.spent_amount_usd || 0,
            weather: { temperature: 28, condition: 'Sunny & Clear', rainChance: 5 },
            stops: mappedStops,
            source: 'Tripo Coordinated Plan',
            dataMode: 'live',
            refreshedAt: new Date().toISOString(),
            providers: [],
            offers: [],
            weatherSource: 'open-meteo',
            relevanceScore: 0.96,
            providerWarnings: [],
            agentTrace: []
        };
    }, [activeItinerary]);

    // Mock attractions/restaurants for maps rendering
    const placesData = useMemo<DestinationPlace[]>(() => {
        if (!tripData) return [];
        return [
            {
                id: 'place-1',
                name: 'Popular Local Café',
                category: 'cafe',
                latitude: (tripData.stops[0]?.location.lat || 15.2993) + 0.002,
                longitude: (tripData.stops[0]?.location.lng || 74.1240) - 0.003,
                address: 'Near main beach road',
                rating: 4.6,
                source: 'openstreetmap',
                metadata: { cuisine: 'Indo-Western' }
            },
            {
                id: 'place-2',
                name: 'Scenic Viewpoint Point',
                category: 'attraction',
                latitude: (tripData.stops[0]?.location.lat || 15.2993) - 0.004,
                longitude: (tripData.stops[0]?.location.lng || 74.1240) + 0.005,
                address: 'Sunset cliff summit',
                rating: 4.8,
                source: 'openstreetmap',
                metadata: {}
            }
        ];
    }, [tripData]);

    const destinationCenter = useMemo(() => {
        if (!tripData || tripData.stops.length === 0) return null;
        return {
            lat: tripData.stops[0].location.lat,
            lng: tripData.stops[0].location.lng
        };
    }, [tripData]);

    if (loading) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-900 text-slate-100">
                <Loader2 size={24} className="text-violet-500 animate-spin" />
                <span className="text-xs text-slate-400 font-bold mt-3 animate-pulse">Loading experience...</span>
            </div>
        );
    }

    if (!tripData) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-900 text-slate-100 p-6 text-center">
                <ArrowLeft 
                    onClick={() => navigate('/my-trips')}
                    className="absolute top-6 left-6 text-slate-400 hover:text-white cursor-pointer transition-colors"
                />
                <h3 className="text-sm font-bold text-red-400">Itinerary Not Found</h3>
                <p className="text-xs text-slate-500 max-w-sm mt-1 font-semibold leading-relaxed">
                    The requested trip could not be loaded. Please ensure you have created this trip with the AI companion first.
                </p>
            </div>
        );
    }

    return (
        <div className="h-screen w-screen bg-slate-950 text-slate-100 overflow-y-auto no-scrollbar font-sans relative">
            <header className="flex items-center gap-4 p-4 border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
                <button
                    onClick={() => navigate('/my-trips')}
                    className="p-2 hover:bg-slate-900 border border-slate-900 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                    <ArrowLeft size={16} />
                </button>
                <div>
                    <span className="text-[9px] font-bold text-violet-400 uppercase tracking-widest leading-none block">Journey View</span>
                    <h2 className="text-sm font-extrabold text-white mt-0.5">{tripData.destination} Itinerary</h2>
                </div>
            </header>
            
            <div className="p-6 max-w-6xl mx-auto">
                <JourneyExperience 
                    trip={tripData}
                    places={placesData}
                    selectedStop={selectedStop}
                    selectedPlace={selectedPlace}
                    destinationCenter={destinationCenter}
                    currentLocation={null}
                    mapsGrounding={null}
                    mapsLoading={false}
                    transport={null}
                    transportLoading={false}
                    onSelectStop={setSelectedStop}
                    onSelectPlace={setSelectedPlace}
                    onRefresh={() => {}}
                    refreshing={false}
                    lastRefreshedAt={new Date()}
                    onNewTrip={() => navigate('/home')}
                />
            </div>
        </div>
    );
}
