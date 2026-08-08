import React, { useState, useEffect } from 'react';
import { 
    User, 
    Sparkles, 
    CreditCard, 
    ShieldCheck, 
    Award, 
    CheckCircle2,
    Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { travelAPI } from '@/services/api/user/travel.api';

export default function ProfilePage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savedMsg, setSavedMsg] = useState(false);
    
    // Form fields
    const [homeAirport, setHomeAirport] = useState('');
    const [seatPref, setSeatPref] = useState('window');
    const [budget, setBudget] = useState('mid-range');
    const [preferredHotels, setPreferredHotels] = useState('');
    const [foodAllergies, setFoodAllergies] = useState('');

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const profile = (await travelAPI.getProfile()) as any;
                if (profile) {
                    setHomeAirport(profile.home_airport || '');
                    setSeatPref(profile.seat_preference || 'window');
                    setBudget(profile.budget_tier || 'mid-range');
                    setPreferredHotels(profile.preferred_airlines?.join(', ') || '');
                    setFoodAllergies(profile.dietary_restrictions?.join(', ') || '');
                }
            } catch (e) {
                console.error('Failed to load profile:', e);
            } finally {
                setLoading(false);
            }
        };
        loadProfile();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        try {
            await travelAPI.updateProfile({
                home_airport: homeAirport,
                seat_preference: seatPref,
                budget_tier: budget,
                preferred_airlines: preferredHotels.split(',').map(s => s.trim()).filter(Boolean),
                dietary_restrictions: foodAllergies.split(',').map(s => s.trim()).filter(Boolean)
            });
            setSavedMsg(true);
            setTimeout(() => setSavedMsg(false), 3000);
        } catch (e) {
            console.error('Failed to save profile:', e);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="h-full w-full flex items-center justify-center bg-white">
                <Loader2 size={24} className="text-brand-650 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-5xl mx-auto font-sans h-full overflow-y-auto custom-scrollbar">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-md bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center">
                        <User size={20} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Profile & Travel Preferences</h1>
                        <p className="text-sm text-slate-500">Manage your traveler information used to plan your trips.</p>
                    </div>
                </div>
                <Button 
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-brand-600 hover:bg-brand-550 text-white font-semibold px-4 py-2.5 rounded-md cursor-pointer flex items-center gap-2 border-none"
                >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    Save Settings
                </Button>
            </div>

            {savedMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-md flex items-center gap-2 text-sm animate-fadeIn">
                    <CheckCircle2 size={16} className="text-emerald-650" />
                    <span>Settings successfully saved!</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Columns 1 & 2: Preferences */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Your Preferences */}
                    <div className="bg-white border border-slate-200/80 rounded-md p-6 space-y-4 shadow-xs">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                            Your Preferences
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-700">Home Airport</label>
                                <Input 
                                    value={homeAirport}
                                    onChange={(e) => setHomeAirport(e.target.value)}
                                    placeholder="e.g. JFK"
                                    className="rounded-md border-slate-200" 
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-700">Seat Preference</label>
                                <select 
                                    value={seatPref}
                                    onChange={(e) => setSeatPref(e.target.value)}
                                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm bg-white text-slate-800"
                                >
                                    <option value="window">Window</option>
                                    <option value="aisle">Aisle</option>
                                    <option value="no-pref">No Preference</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-700">Preferred Hotels/Airlines</label>
                                <Input 
                                    value={preferredHotels}
                                    onChange={(e) => setPreferredHotels(e.target.value)}
                                    placeholder="e.g. Marriott, Hyatt"
                                    className="rounded-md border-slate-200" 
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-700">Food Allergies / Dietary</label>
                                <Input 
                                    value={foodAllergies}
                                    onChange={(e) => setFoodAllergies(e.target.value)}
                                    placeholder="e.g. Peanut Allergy"
                                    className="rounded-md border-slate-200" 
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700">Trip Budget level</label>
                            <div className="flex gap-2">
                                {['economy', 'mid-range', 'luxury'].map((type) => (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => setBudget(type)}
                                        className={`flex-1 py-2 text-xs font-bold border rounded-md capitalize transition-all cursor-pointer ${
                                            budget === type 
                                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs' 
                                                : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-50'
                                        }`}
                                    >
                                        {type}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Loyalty & Rewards */}
                    <div className="bg-white border border-slate-200/80 rounded-md p-6 space-y-4 shadow-xs">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                            <Award size={16} className="text-brand-600" />
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Loyalty & Rewards
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-700">Delta SkyMiles #</label>
                                <Input defaultValue="SKY-890214-A" className="rounded-md border-slate-200" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-700">Marriott Bonvoy #</label>
                                <Input defaultValue="MR-77402-B" className="rounded-md border-slate-200" />
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-md">
                            <div className="space-y-0.5">
                                <h4 className="text-xs font-bold text-slate-900">Airport security speed pass</h4>
                                <p className="text-[10px] text-slate-505">Apply speed pass status to flight bookings.</p>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                                ACTIVE: 88022
                            </span>
                        </div>
                    </div>
                </div>

                {/* Column 3: Billing & Security */}
                <div className="space-y-6">
                    {/* Card details */}
                    <div className="bg-white border border-slate-200/80 rounded-md p-6 space-y-4 shadow-xs">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                            <CreditCard size={16} className="text-brand-650" />
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Payment Methods
                            </h3>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-md border border-slate-150 flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-700">Visa ending in 4242</span>
                            <span className="text-slate-400">Expires 12/28</span>
                        </div>
                    </div>

                    {/* MFA settings */}
                    <div className="bg-white border border-slate-200/80 rounded-md p-6 space-y-4 shadow-xs">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                            <ShieldCheck size={16} className="text-brand-650" />
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Security
                            </h3>
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <h4 className="text-xs font-bold text-slate-900">Two-Factor Auth (2FA)</h4>
                                <p className="text-[10px] text-slate-505">Secures profile changes.</p>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md">
                                ENABLED
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
