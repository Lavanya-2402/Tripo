import React, { useState } from 'react';
import { Building, Search, Star, MapPin, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { travelAPI } from '@/services/api/user/travel.api';

export default function HotelsPage() {
    const [city, setCity] = useState('');
    const [checkin, setCheckin] = useState('');
    const [guests, setGuests] = useState(2);
    const [hotels, setHotels] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const handleSearch = async () => {
        if (!city) return;
        setLoading(true);
        setSearched(true);
        try {
            const results = (await travelAPI.searchHotels({
                city,
                checkin: checkin || undefined
            })) as any;
            setHotels(results);
        } catch (e) {
            console.error('Failed to search hotels:', e);
            setHotels([]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto h-full overflow-y-auto no-scrollbar">
            <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-md bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center">
                    <Building size={20} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Hotels & Accommodations</h1>
                    <p className="text-sm text-slate-500">Discover boutique hotels and stays curated to your travel preferences.</p>
                </div>
            </div>

            <div className="bg-white rounded-md border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Location</label>
                        <input 
                            type="text" 
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="City or region (e.g. Paris)" 
                            className="w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-sm" 
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Check-in Date</label>
                        <input 
                            type="date" 
                            value={checkin}
                            onChange={(e) => setCheckin(e.target.value)}
                            className="w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-sm" 
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Guests</label>
                        <input 
                            type="number" 
                            value={guests}
                            onChange={(e) => setGuests(Number(e.target.value))}
                            className="w-full rounded-md border border-slate-200 px-3.5 py-2.5 text-sm" 
                        />
                    </div>
                </div>
                <div className="flex justify-end">
                    <Button 
                        onClick={handleSearch}
                        disabled={loading}
                        className="bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 py-2.5 rounded-md cursor-pointer flex items-center gap-1.5"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                        Search Hotels
                    </Button>
                </div>
            </div>

            {/* Results Grid */}
            {loading && (
                <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="text-brand-600 animate-spin" />
                </div>
            )}

            {!loading && searched && hotels.length === 0 && (
                <div className="p-8 text-center bg-white border border-slate-200 rounded-md text-slate-500 font-semibold text-sm">
                    No hotels found matching your query.
                </div>
            )}

            {!loading && hotels.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-lg font-bold text-slate-800">Found Accommodations ({hotels.length})</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {hotels.map((h: any) => (
                            <div key={h.hotel_id} className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between gap-4 hover:border-brand-200 transition-colors">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-extrabold text-slate-900 truncate">{h.name}</h3>
                                        <div className="flex items-center gap-0.5 text-amber-500">
                                            <Star size={13} fill="currentColor" />
                                            <span className="text-xs font-bold text-slate-700">{h.star_rating}</span>
                                        </div>
                                    </div>
                                    <p className="text-[11px] text-slate-450 font-semibold flex items-center gap-1">
                                        <MapPin size={11} />
                                        {h.address}, {h.city}
                                    </p>
                                    <div className="flex flex-wrap gap-1">
                                        {h.amenities?.map((amenity: string, idx: number) => (
                                            <span key={idx} className="bg-slate-100 border border-slate-200/50 text-slate-600 text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                                                {amenity}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                                        Rating: <strong className="text-brand-600">{h.user_rating} / 10</strong>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-sm font-extrabold text-slate-900">${h.price_per_night_usd}</span>
                                        <span className="text-[9px] text-slate-450 font-bold uppercase block">/ night</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
