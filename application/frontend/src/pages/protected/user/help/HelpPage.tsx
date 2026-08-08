import React, { useState } from 'react';
import { 
    HelpCircle, 
    BookOpen, 
    MessageCircle, 
    Search, 
    ChevronDown, 
    ChevronUp, 
    PhoneCall, 
    FileText, 
    Send, 
    CheckCircle2, 
    Activity, 
    LifeBuoy,
    ExternalLink,
    Sparkles,
    ShieldAlert,
    Clock,
    X
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface FAQItem {
    id: string;
    question: string;
    answer: string;
    category: 'companion' | 'flights' | 'hotels' | 'billing';
}

const FAQ_DATA: FAQItem[] = [
    {
        id: 'faq-1',
        category: 'companion',
        question: 'How does the AI Travel Companion create my trip itinerary?',
        answer: 'The Tripo AI Companion combines real-time flight vectors, hotel inventory, weather forecasts, and local attraction APIs. Simply describe your destination, budget, or preferred activities in plain English and it generates a complete day-by-day itinerary.'
    },
    {
        id: 'faq-2',
        category: 'flights',
        question: 'What happens if my flight is delayed or canceled?',
        answer: 'If you have turned on Real-Time Alerts in your Settings, Tripo will automatically detect gate changes and delays from airline systems. It will notify you via in-app alert or WhatsApp and suggest alternative flight connections.'
    },
    {
        id: 'faq-3',
        category: 'hotels',
        question: 'Can I modify or cancel a hotel booking made through Tripo?',
        answer: 'Yes! Navigate to My Trips, select your active itinerary, and click "Manage Booking". Cancellations made within the hotel’s free cancellation window will be automatically refunded.'
    },
    {
        id: 'faq-4',
        category: 'companion',
        question: 'How do I save itineraries for offline access?',
        answer: 'In the Companion Workspace or My Trips page, click the Export button. You can download a mobile-friendly PDF or offline JSON summary containing all your flight tickets and hotel check-in vouchers.'
    },
    {
        id: 'faq-5',
        category: 'billing',
        question: 'Are there any hidden service fees when booking flights?',
        answer: 'No. Tripo displays transparent, all-inclusive pricing including taxes and carrier fees upfront before you confirm any booking.'
    },
    {
        id: 'faq-6',
        category: 'companion',
        question: 'Can I share my itinerary with family or co-travelers?',
        answer: 'Absolutely! Each generated itinerary has a "Share Link" button in the Workspace top bar. Anyone with the link can view your interactive trip map and flight schedule.'
    }
];

export default function HelpPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [expandedFaqId, setExpandedFaqId] = useState<string | null>('faq-1');
    const [showContactModal, setShowContactModal] = useState(false);
    const [ticketSent, setTicketSent] = useState(false);

    // Support Form State
    const [ticketSubject, setTicketSubject] = useState('');
    const [ticketCategory, setTicketCategory] = useState('Flight Booking');
    const [ticketMessage, setTicketMessage] = useState('');

    const filteredFaqs = FAQ_DATA.filter(faq => {
        const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
        const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const toggleFaq = (id: string) => {
        setExpandedFaqId(prev => prev === id ? null : id);
    };

    const handleSendTicket = (e: React.FormEvent) => {
        e.preventDefault();
        setTicketSent(true);
        setTimeout(() => {
            setTicketSent(false);
            setShowContactModal(false);
            setTicketSubject('');
            setTicketMessage('');
        }, 2500);
    };

    return (
        <div className="space-y-8 max-w-6xl mx-auto font-sans pb-16 px-2 sm:px-4">
            {/* Header Hero Banner */}
            <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-brand-950 to-indigo-950 rounded-2xl p-8 text-white shadow-lg border border-slate-800">
                <div className="relative z-10 max-w-2xl space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-bold uppercase tracking-wider">
                        <LifeBuoy size={14} />
                        <span>Tripo Concierge Support</span>
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
                        How can we help with your trip today?
                    </h1>
                    <p className="text-sm text-slate-300 leading-relaxed font-normal">
                        Search our knowledge base for flight guides, AI companion prompts, booking modifications, or reach our 24/7 support team.
                    </p>

                    {/* Search Input Bar */}
                    <div className="relative pt-2">
                        <Search size={18} className="absolute left-4 top-5 text-slate-400" />
                        <input 
                            type="text" 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search flight delays, hotel refunds, companion prompts..."
                            className="w-full pl-11 pr-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-sm font-semibold text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white/15 transition-all shadow-inner"
                        />
                    </div>

                    {/* Quick Search Suggestions */}
                    <div className="flex items-center gap-2 flex-wrap pt-1 text-xs">
                        <span className="text-slate-400 font-medium">Popular:</span>
                        {['Flight Delays', 'Hotel Cancellation', 'Export Itinerary', 'WhatsApp Alerts'].map(term => (
                            <button
                                key={term}
                                onClick={() => setSearchQuery(term)}
                                className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-semibold transition-colors cursor-pointer border border-white/10"
                            >
                                {term}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* Decorative background glow */}
                <div className="absolute -right-12 -bottom-12 w-80 h-80 rounded-full bg-brand-600/20 blur-3xl pointer-events-none" />
            </div>

            {/* Quick Action Channels Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs hover:border-brand-300 hover:shadow-md transition-all space-y-3 group">
                    <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <BookOpen size={20} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors">Knowledge Base</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">Detailed documentation &amp; user guides for booking flights and stays.</p>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all space-y-3 group">
                    <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <Sparkles size={20} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">24/7 AI Companion Chat</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">Ask your companion assistant to instantly resolve itinerary issues.</p>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all space-y-3 group cursor-pointer" onClick={() => setShowContactModal(true)}>
                    <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <MessageCircle size={20} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Submit Support Ticket</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">Get direct assistance from our human travel concierge team.</p>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs hover:border-rose-300 hover:shadow-md transition-all space-y-3 group">
                    <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <PhoneCall size={20} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-rose-600 transition-colors">Urgent Travel Hotline</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">Priority phone assistance for ongoing active trip disruptions.</p>
                    </div>
                </div>
            </div>

            {/* FAQs Section */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 space-y-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                            <HelpCircle size={18} className="text-brand-600" />
                            <span>Frequently Asked Questions</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">Find answers to common questions about AI travel planning and bookings.</p>
                    </div>

                    {/* Category Tabs */}
                    <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-lg border border-slate-200/80 text-xs font-bold select-none overflow-x-auto custom-scrollbar">
                        <button 
                            onClick={() => setSelectedCategory('all')}
                            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${selectedCategory === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            All
                        </button>
                        <button 
                            onClick={() => setSelectedCategory('companion')}
                            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${selectedCategory === 'companion' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            AI Companion
                        </button>
                        <button 
                            onClick={() => setSelectedCategory('flights')}
                            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${selectedCategory === 'flights' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            Flights
                        </button>
                        <button 
                            onClick={() => setSelectedCategory('hotels')}
                            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${selectedCategory === 'hotels' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            Hotels
                        </button>
                        <button 
                            onClick={() => setSelectedCategory('billing')}
                            className={`px-3 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${selectedCategory === 'billing' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'}`}
                        >
                            Billing
                        </button>
                    </div>
                </div>

                {/* FAQ Accordion List */}
                <div className="space-y-3">
                    {filteredFaqs.length === 0 ? (
                        <div className="text-center py-12 space-y-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                            <HelpCircle size={28} className="mx-auto text-slate-400" />
                            <p className="text-sm font-semibold text-slate-700">No matching questions found.</p>
                            <p className="text-xs text-slate-500">Try adjusting your search filter or select another category.</p>
                        </div>
                    ) : (
                        filteredFaqs.map(faq => {
                            const isExpanded = expandedFaqId === faq.id;
                            return (
                                <div 
                                    key={faq.id}
                                    className={`rounded-xl border transition-all overflow-hidden ${
                                        isExpanded 
                                            ? 'border-brand-200 bg-brand-50/20 shadow-xs' 
                                            : 'border-slate-200/80 bg-white hover:border-slate-300'
                                    }`}
                                >
                                    <button
                                        onClick={() => toggleFaq(faq.id)}
                                        className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer select-none"
                                    >
                                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                                            {faq.question}
                                        </span>
                                        <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </div>
                                    </button>
                                    
                                    {isExpanded && (
                                        <div className="px-4 pb-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-brand-100/40 animate-fadeIn">
                                            <p className="pt-3">{faq.answer}</p>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* System Status Indicators */}
            <div className="bg-slate-900 rounded-2xl p-6 text-white space-y-4 shadow-md border border-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                        <Activity size={18} className="text-emerald-400" />
                        <h3 className="text-sm font-bold tracking-tight">System Status &amp; Service Health</h3>
                    </div>
                    <span className="text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        All Systems Operational
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-slate-300">
                            <span className="font-bold">Flight Vector RAG</span>
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        </div>
                        <p className="text-[10px] text-slate-400">Response time: 140ms (99.99%)</p>
                    </div>

                    <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-slate-300">
                            <span className="font-bold">Hotel API Gateway</span>
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        </div>
                        <p className="text-[10px] text-slate-400">Response time: 210ms (100%)</p>
                    </div>

                    <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-slate-300">
                            <span className="font-bold">AI Companion Engine</span>
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        </div>
                        <p className="text-[10px] text-slate-400">Uptime: 99.98% (Active)</p>
                    </div>
                </div>
            </div>

            {/* Contact Support Ticket Modal */}
            {showContactModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fadeIn">
                    <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <div className="h-8 w-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
                                    <MessageCircle size={18} />
                                </div>
                                <h3 className="text-base font-bold text-slate-900">Submit Support Request</h3>
                            </div>
                            <button 
                                onClick={() => setShowContactModal(false)}
                                className="h-7 w-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {ticketSent ? (
                            <div className="py-8 text-center space-y-3 animate-fadeIn">
                                <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                                    <CheckCircle2 size={24} />
                                </div>
                                <h4 className="text-base font-bold text-slate-900">Ticket Submitted Successfully!</h4>
                                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                                    Our support team has received your ticket. A confirmation has been sent to your email.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleSendTicket} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Subject</label>
                                    <input 
                                        type="text" 
                                        required
                                        value={ticketSubject}
                                        onChange={(e) => setTicketSubject(e.target.value)}
                                        placeholder="e.g. Flight delay refund inquiry"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Topic / Category</label>
                                    <select 
                                        value={ticketCategory}
                                        onChange={(e) => setTicketCategory(e.target.value)}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
                                    >
                                        <option value="Flight Booking">Flight Booking &amp; Seat Change</option>
                                        <option value="Hotel Stay">Hotel Booking &amp; Check-in</option>
                                        <option value="AI Companion">AI Companion Prompt Issue</option>
                                        <option value="Billing">Billing &amp; Payment Refund</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-700">Message Details</label>
                                    <textarea 
                                        required
                                        rows={4}
                                        value={ticketMessage}
                                        onChange={(e) => setTicketMessage(e.target.value)}
                                        placeholder="Describe your question or issue in detail..."
                                        className="w-full rounded-lg border border-slate-200 p-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                                    />
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowContactModal(false)}
                                        className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <Button 
                                        type="submit"
                                        className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer shadow-xs flex items-center gap-1.5"
                                    >
                                        <Send size={13} />
                                        <span>Send Request</span>
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
