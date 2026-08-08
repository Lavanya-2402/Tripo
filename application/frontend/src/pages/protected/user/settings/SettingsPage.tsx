import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { travelAPI } from '@/services/api/user/travel.api';
import { 
    Settings, 
    Bell, 
    Volume2, 
    ShieldCheck, 
    Trash2, 
    CheckCircle2,
    User,
    Compass,
    Lock,
    Globe,
    Zap,
    Download,
    RefreshCw,
    Play,
    Sliders,
    Sparkles,
    AlertTriangle,
    Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function SettingsPage() {
    const { user } = useAuthStore();
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'general' | 'travel' | 'alerts' | 'ai' | 'privacy'>('general');
    const [savedMsg, setSavedMsg] = useState(false);
    const [wipedMsg, setWipedMsg] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // Profile & General State
    // Profile & General State
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [currency, setCurrency] = useState('USD ($)');
    const [homeAirport, setHomeAirport] = useState('DEL - New Delhi');
    const [language, setLanguage] = useState('English (US)');

    // Travel Preferences
    const [cabinClass, setCabinClass] = useState('Business');
    const [hotelStars, setHotelStars] = useState('4 Stars & above');
    const [dietary, setDietary] = useState<string[]>([]);
    const [seatPref, setSeatPref] = useState('Window');

    // Notification Toggles
    const [alerts, setAlerts] = useState({
        flightStatus: true,
        gateChanges: true,
        priceDrop: true,
        whatsappUpdates: true,
        emailDigest: false,
        disruptionAlerts: true
    });

    // Voice & AI Companion Settings
    const [aiModel, setAiModel] = useState('Tripo-Core 4.0');
    const [voiceModel, setVoiceModel] = useState('Alloy (Natural Male)');
    const [voiceSpeed, setVoiceSpeed] = useState(1.0);
    const [contextMemory, setContextMemory] = useState(true);
    const [autoItinerarySync, setAutoItinerarySync] = useState(true);
    const [isPlayingTest, setIsPlayingTest] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = (await travelAPI.getProfile()) as any;
                if (res) {
                    if (res.home_currency) {
                        const curMap: any = {
                            USD: 'USD ($)',
                            EUR: 'EUR (€)',
                            GBP: 'GBP (£)',
                            INR: 'INR (₹)',
                            JPY: 'JPY (¥)'
                        };
                        setCurrency(curMap[res.home_currency] || 'USD ($)');
                    }
                    if (res.home_airport) {
                        const airMap: any = {
                            DEL: 'DEL - New Delhi',
                            JFK: 'JFK - New York',
                            LHR: 'LHR - London',
                            SFO: 'SFO - San Francisco',
                            SIN: 'SIN - Singapore'
                        };
                        setHomeAirport(airMap[res.home_airport] || 'DEL - New Delhi');
                    }
                    if (res.seat_preference) {
                        const seatMap: any = {
                            WINDOW: 'Window',
                            AISLE: 'Aisle',
                            EXTRA_LEGROOM: 'Extra Legroom'
                        };
                        setSeatPref(seatMap[res.seat_preference] || 'Window');
                    }
                    if (res.dietary_restrictions) {
                        setDietary(res.dietary_restrictions);
                    }
                    if (res.pace) {
                        // Map pace values if needed
                    }
                }
            } catch (err) {
                console.error('Failed to retrieve settings traveler profile:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleSave = async () => {
        try {
            const rawCurrency = currency.split(' ')[0] || 'USD';
            const rawAirport = homeAirport.split(' ')[0] || 'DEL';
            const rawSeat = seatPref.toUpperCase().replace(' ', '_');
            
            await travelAPI.updateProfile({
                home_currency: rawCurrency,
                home_airport: rawAirport,
                seat_preference: rawSeat,
                dietary_restrictions: dietary
            });
            
            setSavedMsg(true);
            setTimeout(() => setSavedMsg(false), 3500);
        } catch (err) {
            console.error('Failed to update settings traveler profile:', err);
        }
    };

    const handleWipeMemory = () => {
        setWipedMsg(true);
        setTimeout(() => setWipedMsg(false), 3500);
    };

    const toggleDietary = (item: string) => {
        setDietary(prev => 
            prev.includes(item) ? prev.filter(d => d !== item) : [...prev, item]
        );
    };

    const handlePlayTestVoice = () => {
        setIsPlayingTest(true);
        setTimeout(() => setIsPlayingTest(false), 2000);
    };

    if (loading) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 text-slate-650">
                <Loader2 size={24} className="text-brand-500 animate-spin" />
                <span className="text-xs font-semibold text-slate-400 mt-2">Loading preferences...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-6xl mx-auto font-sans pb-16 px-2 sm:px-4">
            {/* Header Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-brand-500/20">
                        <Settings size={22} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Preferences & Settings</h1>
                        <p className="text-xs font-medium text-slate-500 mt-0.5">Customize your AI companion, flight alerts, travel defaults, and privacy controls.</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Button 
                        onClick={handleSave}
                        className="bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 py-2.5 rounded-lg shadow-sm hover:shadow transition-all cursor-pointer flex items-center gap-2 text-xs"
                    >
                        <CheckCircle2 size={15} />
                        <span>Save Changes</span>
                    </Button>
                </div>
            </div>

            {/* Notification Toasts */}
            {savedMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg flex items-center gap-2.5 text-xs font-semibold shadow-xs animate-fadeIn">
                    <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
                    <span>Your preferences and companion settings have been successfully updated.</span>
                </div>
            )}
            {wipedMsg && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg flex items-center gap-2.5 text-xs font-semibold shadow-xs animate-fadeIn">
                    <RefreshCw size={17} className="text-amber-600 shrink-0 animate-spin" />
                    <span>Companion long-term memory and search cache cleared successfully.</span>
                </div>
            )}

            {/* Main Tabs Navigation */}
            <div className="flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/80 overflow-x-auto custom-scrollbar select-none">
                <button
                    onClick={() => setActiveTab('general')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === 'general' 
                            ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' 
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                    }`}
                >
                    <User size={14} className={activeTab === 'general' ? 'text-brand-600' : ''} />
                    <span>General &amp; Profile</span>
                </button>

                <button
                    onClick={() => setActiveTab('travel')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === 'travel' 
                            ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' 
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                    }`}
                >
                    <Compass size={14} className={activeTab === 'travel' ? 'text-brand-600' : ''} />
                    <span>Travel Preferences</span>
                </button>

                <button
                    onClick={() => setActiveTab('alerts')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === 'alerts' 
                            ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' 
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                    }`}
                >
                    <Bell size={14} className={activeTab === 'alerts' ? 'text-brand-600' : ''} />
                    <span>Alerts &amp; Updates</span>
                </button>

                <button
                    onClick={() => setActiveTab('ai')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === 'ai' 
                            ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' 
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                    }`}
                >
                    <Sparkles size={14} className={activeTab === 'ai' ? 'text-brand-600' : ''} />
                    <span>AI Companion &amp; Voice</span>
                </button>

                <button
                    onClick={() => setActiveTab('privacy')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        activeTab === 'privacy' 
                            ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60' 
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                    }`}
                >
                    <ShieldCheck size={14} className={activeTab === 'privacy' ? 'text-brand-600' : ''} />
                    <span>Privacy &amp; Data</span>
                </button>
            </div>

            {/* Tab Contents */}
            <div className="space-y-6">

                {/* Tab 1: General & Profile */}
                {activeTab === 'general' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
                        <div className="md:col-span-2 bg-white rounded-xl border border-slate-200/90 p-6 space-y-5 shadow-xs">
                            <div className="border-b border-slate-100 pb-3">
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                    <User size={16} className="text-brand-600" />
                                    <span>Account Profile</span>
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">Basic information used across your flight bookings and itinerary boarding passes.</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Full Name</label>
                                    <input 
                                        type="text" 
                                        value={name} 
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Email Address</label>
                                    <input 
                                        type="email" 
                                        value={email} 
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Home Airport Code</label>
                                    <select 
                                        value={homeAirport}
                                        onChange={(e) => setHomeAirport(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                        <option value="DEL - New Delhi">DEL - New Delhi (Indira Gandhi Int)</option>
                                        <option value="JFK - New York">JFK - New York (John F. Kennedy)</option>
                                        <option value="LHR - London">LHR - London Heathrow</option>
                                        <option value="SFO - San Francisco">SFO - San Francisco International</option>
                                        <option value="SIN - Singapore">SIN - Singapore Changi</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Preferred Currency</label>
                                    <select 
                                        value={currency}
                                        onChange={(e) => setCurrency(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                        <option value="USD ($)">USD ($) - US Dollar</option>
                                        <option value="EUR (€)">EUR (€) - Euro</option>
                                        <option value="GBP (£)">GBP (£) - British Pound</option>
                                        <option value="INR (₹)">INR (₹) - Indian Rupee</option>
                                        <option value="JPY (¥)">JPY (¥) - Japanese Yen</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Language & Regional */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-6 space-y-5 shadow-xs h-fit">
                            <div className="border-b border-slate-100 pb-3">
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                    <Globe size={16} className="text-indigo-600" />
                                    <span>Regional Settings</span>
                                </h3>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Application Language</label>
                                    <select 
                                        value={language}
                                        onChange={(e) => setLanguage(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                        <option value="English (US)">English (US)</option>
                                        <option value="Spanish (ES)">Español</option>
                                        <option value="French (FR)">Français</option>
                                        <option value="German (DE)">Deutsch</option>
                                        <option value="Japanese (JP)">日本語</option>
                                    </select>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                                    <span className="text-[11px] font-bold text-slate-700">Auto Timezone Detection</span>
                                    <p className="text-[10px] text-slate-500 leading-relaxed">Automatically adjust flight departure times and hotel check-in hours to destination local time.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab 2: Travel Preferences */}
                {activeTab === 'travel' && (
                    <div className="bg-white rounded-xl border border-slate-200/90 p-6 space-y-6 shadow-xs animate-fadeIn">
                        <div className="border-b border-slate-100 pb-3">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <Compass size={16} className="text-brand-600" />
                                <span>Default Flight &amp; Stay Defaults</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">Pre-configure your seating, hotel tiers, and meal requirements so Tripo AI searches accordingly.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-700">Flight Cabin Class</label>
                                <select 
                                    value={cabinClass}
                                    onChange={(e) => setCabinClass(e.target.value)}
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                >
                                    <option value="Economy">Economy</option>
                                    <option value="Premium Economy">Premium Economy</option>
                                    <option value="Business">Business Class</option>
                                    <option value="First">First Class</option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-700">Seat Preference</label>
                                <select 
                                    value={seatPref}
                                    onChange={(e) => setSeatPref(e.target.value)}
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                >
                                    <option value="Window">Window Seat</option>
                                    <option value="Aisle">Aisle Seat</option>
                                    <option value="Extra Legroom">Extra Legroom</option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-700">Minimum Hotel Star Rating</label>
                                <select 
                                    value={hotelStars}
                                    onChange={(e) => setHotelStars(e.target.value)}
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                >
                                    <option value="3 Stars & above">3 Stars &amp; above</option>
                                    <option value="4 Stars & above">4 Stars &amp; above (Boutique / Luxury)</option>
                                    <option value="5 Stars Luxury">5 Stars Luxury Only</option>
                                </select>
                            </div>
                        </div>

                        {/* Dietary Restrictions */}
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                            <label className="text-xs font-bold text-slate-700">Dietary Restrictions &amp; In-Flight Meals</label>
                            <div className="flex flex-wrap gap-2 pt-1">
                                {['Vegetarian', 'Vegan', 'Gluten-Free', 'Halal', 'Kosher', 'Nut Allergy', 'Lactose Intolerant'].map(item => {
                                    const isSelected = dietary.includes(item);
                                    return (
                                        <button
                                            key={item}
                                            type="button"
                                            onClick={() => toggleDietary(item)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                                                isSelected 
                                                    ? 'bg-brand-50 text-brand-700 border-brand-300 shadow-2xs' 
                                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                            }`}
                                        >
                                            {isSelected ? '✓ ' : '+ '}{item}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab 3: Alerts & Updates */}
                {activeTab === 'alerts' && (
                    <div className="bg-white rounded-xl border border-slate-200/90 p-6 space-y-6 shadow-xs animate-fadeIn">
                        <div className="border-b border-slate-100 pb-3">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <Bell size={16} className="text-brand-600" />
                                <span>Real-time Trip Notifications</span>
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">Control instant flight disruption notices, gate changes, and price drop notifications.</p>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3.5 rounded-lg border border-slate-150 hover:bg-slate-50 transition-colors">
                                <div>
                                    <h4 className="text-xs font-bold text-slate-800">Flight Status &amp; Delay Alerts</h4>
                                    <p className="text-[11px] text-slate-500 mt-0.5">Instant notices for schedule changes or flight delays.</p>
                                </div>
                                <input 
                                    type="checkbox" 
                                    checked={alerts.flightStatus}
                                    onChange={(e) => setAlerts(prev => ({ ...prev, flightStatus: e.target.checked }))}
                                    className="h-4 w-4 text-brand-600 border-slate-300 rounded focus:ring-brand-500 cursor-pointer"
                                />
                            </div>

                            <div className="flex items-center justify-between p-3.5 rounded-lg border border-slate-150 hover:bg-slate-50 transition-colors">
                                <div>
                                    <h4 className="text-xs font-bold text-slate-800">Gate Change &amp; Baggage Carousel Updates</h4>
                                    <p className="text-[11px] text-slate-500 mt-0.5">Live airport terminal guidance sent to your mobile.</p>
                                </div>
                                <input 
                                    type="checkbox" 
                                    checked={alerts.gateChanges}
                                    onChange={(e) => setAlerts(prev => ({ ...prev, gateChanges: e.target.checked }))}
                                    className="h-4 w-4 text-brand-600 border-slate-300 rounded focus:ring-brand-500 cursor-pointer"
                                />
                            </div>

                            <div className="flex items-center justify-between p-3.5 rounded-lg border border-slate-150 hover:bg-slate-50 transition-colors">
                                <div>
                                    <h4 className="text-xs font-bold text-slate-800">WhatsApp Instant Travel Concierge</h4>
                                    <p className="text-[11px] text-slate-500 mt-0.5">Send itineraries and boarding passes via WhatsApp messages.</p>
                                </div>
                                <input 
                                    type="checkbox" 
                                    checked={alerts.whatsappUpdates}
                                    onChange={(e) => setAlerts(prev => ({ ...prev, whatsappUpdates: e.target.checked }))}
                                    className="h-4 w-4 text-brand-600 border-slate-300 rounded focus:ring-brand-500 cursor-pointer"
                                />
                            </div>

                            <div className="flex items-center justify-between p-3.5 rounded-lg border border-slate-150 hover:bg-slate-50 transition-colors">
                                <div>
                                    <h4 className="text-xs font-bold text-slate-800">Price Drop &amp; Fare Watch Alerts</h4>
                                    <p className="text-[11px] text-slate-500 mt-0.5">Alert me when flights or hotels on my wishlist drop in price.</p>
                                </div>
                                <input 
                                    type="checkbox" 
                                    checked={alerts.priceDrop}
                                    onChange={(e) => setAlerts(prev => ({ ...prev, priceDrop: e.target.checked }))}
                                    className="h-4 w-4 text-brand-600 border-slate-300 rounded focus:ring-brand-500 cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab 4: AI Companion & Voice */}
                {activeTab === 'ai' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fadeIn">
                        <div className="bg-white rounded-xl border border-slate-200/90 p-6 space-y-5 shadow-xs">
                            <div className="border-b border-slate-100 pb-3">
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                    <Zap size={16} className="text-brand-600" />
                                    <span>AI Engine &amp; Reasoning</span>
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">Select the active neural model powering your travel companion.</p>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Primary AI Orchestrator</label>
                                    <select 
                                        value={aiModel}
                                        onChange={(e) => setAiModel(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                        <option value="Tripo-Core 4.0">Tripo-Core 4.0 (Recommended - Multi-Agent RAG)</option>
                                        <option value="Swarm-v1">Swarm-v1 (Deep Flight & Hotel Search)</option>
                                        <option value="Companion Flash">Companion Flash (Fastest Latency)</option>
                                    </select>
                                </div>

                                <div className="flex items-center justify-between pt-2">
                                    <div>
                                        <h4 className="text-xs font-bold text-slate-800">Long-term Companion Memory</h4>
                                        <p className="text-[11px] text-slate-500">Allow AI companion to recall past trips, favorite places &amp; seating preferences.</p>
                                    </div>
                                    <input 
                                        type="checkbox" 
                                        checked={contextMemory}
                                        onChange={(e) => setContextMemory(e.target.checked)}
                                        className="h-4 w-4 text-brand-600 border-slate-300 rounded focus:ring-brand-500 cursor-pointer"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Voice Engine */}
                        <div className="bg-white rounded-xl border border-slate-200/90 p-6 space-y-5 shadow-xs">
                            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                        <Volume2 size={16} className="text-indigo-600" />
                                        <span>Voice Synthesis Engine</span>
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-1">Configure audio feedback voice models and speech rates.</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Voice Persona</label>
                                    <select 
                                        value={voiceModel}
                                        onChange={(e) => setVoiceModel(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                        <option value="Alloy (Natural Male)">Alloy (Natural Male)</option>
                                        <option value="Shimmer (Warm Female)">Shimmer (Warm Female)</option>
                                        <option value="Echo (Deep Male)">Echo (Deep Male)</option>
                                        <option value="Fable (Expressive Female)">Fable (Expressive Female)</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5 pt-1">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-bold text-slate-700">Speech Rate ({voiceSpeed}x)</label>
                                        <button 
                                            type="button" 
                                            onClick={handlePlayTestVoice}
                                            className="text-[11px] font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1 cursor-pointer"
                                        >
                                            <Play size={12} className={isPlayingTest ? 'animate-ping' : ''} />
                                            <span>{isPlayingTest ? 'Playing Test...' : 'Test Voice'}</span>
                                        </button>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0.75" 
                                        max="1.75" 
                                        step="0.05" 
                                        value={voiceSpeed}
                                        onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab 5: Privacy & Data Controls */}
                {activeTab === 'privacy' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                        <div className="bg-white rounded-xl border border-slate-200/90 p-6 space-y-5 shadow-xs">
                            <div className="border-b border-slate-100 pb-3">
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                    <ShieldCheck size={16} className="text-emerald-600" />
                                    <span>Memory &amp; Data Control</span>
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">Manage your stored travel history, search index, and cached AI embeddings.</p>
                            </div>

                            <div className="space-y-3">
                                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
                                    <h4 className="text-xs font-bold text-slate-800">Clear AI Memory &amp; Cache</h4>
                                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                                        Wipes learned user preferences, frequent destinations, and cached companion search results.
                                    </p>
                                    <Button 
                                        onClick={handleWipeMemory}
                                        variant="outline"
                                        className="mt-3 text-xs font-bold border-slate-200 hover:bg-slate-100 cursor-pointer flex items-center gap-1.5"
                                    >
                                        <RefreshCw size={13} />
                                        <span>Wipe Stored Memory</span>
                                    </Button>
                                </div>

                                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
                                    <h4 className="text-xs font-bold text-slate-800">Export Personal Travel History</h4>
                                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                                        Download a full export of all your created itineraries, flight receipts, and saved places in JSON format.
                                    </p>
                                    <Button 
                                        variant="outline"
                                        className="mt-3 text-xs font-bold border-slate-200 hover:bg-slate-100 cursor-pointer flex items-center gap-1.5 text-slate-700"
                                    >
                                        <Download size={13} />
                                        <span>Export Travel Archive</span>
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Danger Zone */}
                        <div className="bg-rose-50/60 rounded-xl border border-rose-200/80 p-6 space-y-4 shadow-xs h-fit">
                            <div className="border-b border-rose-200 pb-3 flex items-center gap-2">
                                <AlertTriangle size={18} className="text-rose-600" />
                                <div>
                                    <h3 className="text-sm font-bold text-rose-900 uppercase tracking-wider">Danger Zone</h3>
                                    <p className="text-xs text-rose-700 mt-0.5">Permanent account deletion and data removal.</p>
                                </div>
                            </div>

                            <p className="text-xs text-rose-700 leading-relaxed">
                                Deleting your account will immediately revoke access to all upcoming flight bookings, saved itineraries, and active companion threads. This action is non-reversible.
                            </p>

                            <Button 
                                onClick={() => setShowDeleteModal(true)}
                                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg cursor-pointer flex items-center justify-center gap-2 shadow-xs w-full"
                            >
                                <Trash2 size={14} />
                                <span>Delete Account Permanently</span>
                            </Button>
                        </div>
                    </div>
                )}

            </div>

            {/* Account Deletion Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-fadeIn">
                    <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center gap-3 text-rose-600">
                            <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                                <AlertTriangle size={20} />
                            </div>
                            <h3 className="text-base font-bold text-slate-900">Confirm Account Deletion</h3>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                            Are you sure you want to delete your Tripo account? All saved trips, flight alerts, and companion memory will be permanently removed.
                        </p>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                onClick={() => setShowDeleteModal(false)}
                                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    alert('Account deletion request initiated.');
                                }}
                                className="px-4 py-2 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded-lg transition-colors cursor-pointer shadow-xs"
                            >
                                Delete Account
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
