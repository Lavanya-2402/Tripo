// WishlistPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { travelAPI } from '@/services/api/user/travel.api';
import { 
    Heart, 
    Sparkles, 
    Compass, 
    MapPin, 
    Star, 
    Bookmark,
    ArrowUpRight,
    Plus,
    X,
    Building,
    Utensils,
    Calendar,
    Search,
    ChevronRight,
    Check
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/routes/routes';

interface CuratedIdea {
    title: string;
    desc: string;
    season: string;
    tag: string;
    img: string;
    duration: string;
    promptText: string;
}

interface SavedPlace {
    id: string;
    name: string;
    category: 'Hotel' | 'Restaurant' | 'Attraction';
    rating: number;
    location: string;
    price: string;
    img: string;
}

export default function WishlistPage() {
    const navigate = useNavigate();
    const [filter, setFilter] = useState<'all' | 'curated' | 'saved'>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);

    // Form states for new item addition
    const [newName, setNewName] = useState('');
    const [newCategory, setNewCategory] = useState<'Hotel' | 'Restaurant' | 'Attraction'>('Hotel');
    const [newLocation, setNewLocation] = useState('');
    const [newPrice, setNewPrice] = useState('$$');

    const curatedIdeas = useMemo<CuratedIdea[]>(() => [
        {
            title: 'Kyoto Autumn Leaves Tour',
            desc: 'Curated based on your interests in historic shrines, tea ceremonies, and quiet zen gardens.',
            season: 'Fall 2026',
            tag: 'Recommended',
            img: '🍁',
            duration: '7 Days',
            promptText: 'Plan a 7-day tour in Kyoto to see autumn foliage, historic temples, and quiet gardens'
        },
        {
            title: 'Icelandic Northern Lights',
            desc: 'Cozy private glass cottages, geothermal hot springs, and live auroral tracking coordinates.',
            season: 'Winter 2026',
            tag: 'Trending',
            img: '🌌',
            duration: '5 Days',
            promptText: 'Plan a 5-day winter road trip in Iceland to hunt the Northern Lights and soak in hot springs'
        },
        {
            title: 'Amalfi Coast Coastal Hike',
            desc: 'Breathtaking walks through cliffside towns, olive groves, and historic ocean ports.',
            season: 'Summer 2026',
            tag: 'Highly Rated',
            img: '🍋',
            duration: '8 Days',
            promptText: 'Create an 8-day itinerary for hiking along the Amalfi Coast and exploring cliffside towns'
        }
    ], []);

    const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
    const [loading, setLoading] = useState(true);

    const loadWishlist = async () => {
        try {
            const res = (await travelAPI.getWishlist()) as any;
            const mapped = res.map((x: any) => ({
                id: x.id,
                name: x.name,
                category: x.category as any,
                rating: x.rating,
                location: x.location,
                price: x.price_tier,
                img: x.emoji || (x.category === 'Hotel' ? '🏨' : x.category === 'Restaurant' ? '🍣' : '🎡')
            }));
            setSavedPlaces(mapped);
        } catch (err) {
            console.error('Failed to load wishlist:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadWishlist();
    }, []);

    const handlePlanTrip = (promptText: string) => {
        // Navigates to companion chat with prompt preloaded
        navigate(`${ROUTES.PROTECTED_ROUTES.USERS.COMPANION}?q=${encodeURIComponent(promptText)}`);
    };

    const handleRemovePlace = async (id: string) => {
        try {
            await travelAPI.deleteWishlistItem(id);
            setSavedPlaces(prev => prev.filter(p => p.id !== id));
        } catch (err) {
            console.error('Failed to remove wishlist item:', err);
        }
    };

    const handleAddPlaceSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim() || !newLocation.trim()) return;

        const emojiMap = {
            Hotel: '🏨',
            Restaurant: '🍣',
            Attraction: '🎡'
        };

        try {
            const added = (await travelAPI.addWishlistItem({
                name: newName,
                category: newCategory,
                location: newLocation,
                price_tier: newPrice,
                emoji: emojiMap[newCategory],
                rating: 4.5 + Math.random() * 0.5
            })) as any;

            const mapped = {
                id: added.id,
                name: added.name,
                category: added.category as any,
                rating: added.rating,
                location: added.location,
                price: added.price_tier,
                img: added.emoji || emojiMap[newCategory]
            };

            setSavedPlaces(prev => [mapped, ...prev]);
            setNewName('');
            setNewLocation('');
            setShowAddModal(false);
        } catch (err) {
            console.error('Failed to add wishlist item:', err);
        }
    };

    const filteredCurated = useMemo(() => {
        return curatedIdeas.filter(idea => 
            idea.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
            idea.desc.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [curatedIdeas, searchQuery]);

    const filteredSaved = useMemo(() => {
        return savedPlaces.filter(place => 
            place.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
            place.location.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [savedPlaces, searchQuery]);

    const showCurated = filter === 'all' || filter === 'curated';
    const showSaved = filter === 'all' || filter === 'saved';

    return (
        <div className="h-full w-full overflow-y-auto no-scrollbar pb-16 font-sans space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-left">
                    <div className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center shrink-0">
                        <Heart size={20} className="fill-rose-500" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Explore & Discover</h1>
                        <p className="text-xs text-slate-550 font-semibold leading-relaxed mt-0.5">Collect your dream getaways and save spots you want to map out.</p>
                    </div>
                </div>
                <Button 
                    onClick={() => setShowAddModal(true)}
                    className="bg-rose-500 hover:bg-rose-600 text-white font-semibold px-4 py-2.5 rounded-lg cursor-pointer flex items-center gap-2 text-xs border-none"
                >
                    <Plus size={14} />
                    Add Saved Spot
                </Button>
            </div>

            {/* Filters and Search Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-0.5 pt-2">
                <div className="flex gap-1.5 p-0.5 bg-slate-100 rounded-lg w-fit">
                    <button
                        onClick={() => setFilter('all')}
                        className={`py-1.5 px-4 text-xs font-bold rounded-md transition-all cursor-pointer select-none
                            ${filter === 'all' 
                                ? 'bg-white text-slate-800 shadow-xs' 
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                    >
                        Show All
                    </button>
                    <button
                        onClick={() => setFilter('curated')}
                        className={`py-1.5 px-4 text-xs font-bold rounded-md transition-all cursor-pointer select-none
                            ${filter === 'curated' 
                                ? 'bg-white text-slate-800 shadow-xs' 
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                    >
                        Suggested Vacations
                    </button>
                    <button
                        onClick={() => setFilter('saved')}
                        className={`py-1.5 px-4 text-xs font-bold rounded-md transition-all cursor-pointer select-none
                            ${filter === 'saved' 
                                ? 'bg-white text-slate-800 shadow-xs' 
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                    >
                        Saved Spots ({savedPlaces.length})
                    </button>
                </div>

                <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search wishlisted ideas..."
                        className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:border-brand-500 transition-colors font-semibold"
                    />
                </div>
            </div>

            {/* Curated Recommendations */}
            {showCurated && filteredCurated.length > 0 && (
                <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-2 text-left">
                        <Sparkles size={16} className="text-brand-500" />
                        <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">AI Suggested Getaways</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {filteredCurated.map((idea, idx) => (
                            <div 
                                key={idx}
                                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-brand-200 transition-all p-6 flex gap-4 text-left shadow-xs"
                            >
                                <div className="h-14 w-14 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-3xl shrink-0 select-none">
                                    {idea.img}
                                </div>
                                <div className="space-y-2 flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[9px] font-extrabold text-brand-650 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-md uppercase tracking-wide">
                                            {idea.tag}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                            <Calendar size={11} />
                                            {idea.season} ({idea.duration})
                                        </span>
                                    </div>
                                    <h3 className="text-base font-bold text-slate-900 leading-snug">{idea.title}</h3>
                                    <p className="text-xs text-slate-550 leading-relaxed">{idea.desc}</p>
                                    <button 
                                        onClick={() => handlePlanTrip(idea.promptText)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-650 text-[11px] font-bold rounded-lg transition-colors border-none cursor-pointer mt-1"
                                    >
                                        Plan with Companion
                                        <ArrowUpRight size={13} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Saved Places & Wishlists */}
            {showSaved && (
                <div className="space-y-4 pt-4">
                    <div className="flex items-center gap-2 text-left">
                        <Bookmark size={16} className="text-rose-500" />
                        <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Bookmarked Hotels & Landmarks</h2>
                    </div>

                    {filteredSaved.length === 0 ? (
                        <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-slate-400">
                            No bookmarked items found. Click 'Add Saved Spot' to populate details!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredSaved.map((place) => {
                                const CatIcon = place.category === 'Hotel' ? Building : place.category === 'Restaurant' ? Utensils : Compass;
                                return (
                                    <div 
                                        key={place.id}
                                        className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-rose-200 transition-colors p-5 flex flex-col justify-between gap-4 text-left shadow-xs"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[9px] font-extrabold text-slate-450 uppercase tracking-wider flex items-center gap-1">
                                                    <CatIcon size={12} className="text-slate-400" />
                                                    {place.category}
                                                </span>
                                                <div className="flex items-center gap-0.5 text-amber-500 text-xs font-extrabold bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded-md">
                                                    <Star size={11} fill="currentColor" />
                                                    {place.rating.toFixed(1)}
                                                </div>
                                            </div>

                                            <div className="flex gap-3">
                                                <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-2xl shrink-0 select-none">
                                                    {place.img}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="text-sm font-bold text-slate-900 leading-snug truncate">{place.name}</h3>
                                                    <p className="text-[10px] text-slate-500 font-semibold flex items-center gap-1 mt-0.5 truncate">
                                                        <MapPin size={11} className="text-slate-400 shrink-0" />
                                                        {place.location}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-center pt-2.5 border-t border-slate-100">
                                            <span className="text-xs font-mono font-bold text-slate-450">{place.price} tier</span>
                                            <div className="flex items-center gap-1">
                                                <button 
                                                    onClick={() => handlePlanTrip(`Find hotels and restaurants near ${place.name} in ${place.location}`)}
                                                    className="h-7 text-[10px] font-bold px-2 bg-brand-50 hover:bg-brand-100 text-brand-650 rounded-md border-none cursor-pointer flex items-center gap-0.5 transition-colors"
                                                >
                                                    Query AI
                                                </button>
                                                <button 
                                                    onClick={() => handleRemovePlace(place.id)}
                                                    className="h-7 text-[10px] font-bold px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-md border-none cursor-pointer transition-colors"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Add Saved Spot Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn border border-slate-100">
                        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50">
                            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">Bookmark New Spot</h3>
                            <button 
                                onClick={() => setShowAddModal(false)}
                                className="h-7 w-7 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        </div>
                        <form onSubmit={handleAddPlaceSubmit} className="p-5 space-y-4 text-left">
                            <div className="space-y-1">
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Spot Name</label>
                                <input 
                                    type="text" 
                                    required
                                    value={newName} 
                                    onChange={(e) => setNewName(e.target.value)} 
                                    placeholder="e.g. Kyoto Imperial Palace"
                                    className="w-full text-xs font-semibold px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500 transition-colors bg-white text-slate-800"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Category</label>
                                    <select 
                                        value={newCategory} 
                                        onChange={(e) => setNewCategory(e.target.value as any)} 
                                        className="w-full text-xs font-semibold px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500 transition-colors bg-white text-slate-800"
                                    >
                                        <option value="Hotel">Hotel</option>
                                        <option value="Restaurant">Restaurant</option>
                                        <option value="Attraction">Attraction / Landmark</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Price Tier</label>
                                    <select 
                                        value={newPrice} 
                                        onChange={(e) => setNewPrice(e.target.value)} 
                                        className="w-full text-xs font-semibold px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500 transition-colors bg-white text-slate-800"
                                    >
                                        <option value="$">$ (Budget)</option>
                                        <option value="$$">$$ (Moderate)</option>
                                        <option value="$$$">$$$ (Upscale)</option>
                                        <option value="$$$$">$$$$ (Luxury)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Location / City</label>
                                <input 
                                    type="text" 
                                    required
                                    value={newLocation} 
                                    onChange={(e) => setNewLocation(e.target.value)} 
                                    placeholder="e.g. Kyoto, Japan"
                                    className="w-full text-xs font-semibold px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500 transition-colors bg-white text-slate-800"
                                />
                            </div>

                            <div className="pt-2 flex justify-end gap-2">
                                <button 
                                    type="button" 
                                    onClick={() => setShowAddModal(false)}
                                    className="px-4 py-2 border border-slate-200 text-slate-550 text-xs font-bold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer select-none"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer select-none border-none"
                                >
                                    Save Landmark
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
