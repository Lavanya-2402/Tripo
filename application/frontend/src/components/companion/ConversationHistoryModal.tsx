import React from 'react';
import { X, MessageSquare, Clock, ChevronRight } from 'lucide-react';

interface HistoryItem {
    id: string;
    title: string;
    preview?: string;
    date?: string;
}

interface ConversationHistoryModalProps {
    histories: HistoryItem[];
    onClose: () => void;
    onSelect: (id: string) => void;
}

export default function ConversationHistoryModal({ histories, onClose, onSelect }: ConversationHistoryModalProps) {
    // Enrich mock histories with preview/date for display
    const enriched: HistoryItem[] = histories.map((h, idx) => ({
        ...h,
        preview: [
            "Weekend itinerary for Paris with local food focus...",
            "Flight options and hotel picks for Tokyo trip...",
            "Best trattorias and food spots across Rome...",
            "Beach clubs, tapas bars and Sagrada Família...",
            "Rice terraces, temple stays and surf spots...",
            "Business hotels near Midtown and SoHo dining..."
        ][idx] || "Conversation about travel planning...",
        date: [
            "2 days ago", "3 days ago", "5 days ago",
            "1 week ago", "2 weeks ago", "3 weeks ago"
        ][idx] || "Recently"
    }));

    return (
        <div 
            className="fixed inset-0 z-[100] flex items-center justify-center"
            onClick={onClose}
        >
            {/* Blurred Backdrop */}
            <div className="absolute inset-0 bg-slate-900/10 backdrop-blur-xs" />

            {/* Modal Card */}
            <div
                className="relative bg-white rounded-md border border-slate-200 w-full max-w-4xl mx-4 overflow-hidden font-sans"
                style={{ animation: 'modalSlideIn 0.18s ease-out' }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-md bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600">
                            <MessageSquare size={15} />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">Conversation History</h2>
                            <p className="text-[10px] text-slate-400 font-medium">{enriched.length} saved conversations</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="h-7 w-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X size={15} />
                    </button>
                </div>

                {/* History List */}
                <div className="divide-y divide-slate-50 max-h-[420px] overflow-y-auto custom-scrollbar">
                    {enriched.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => { onSelect(item.id); onClose(); }}
                            className="group w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                            <div className="min-w-0 space-y-0.5">
                                <p className="text-sm font-semibold text-slate-800 group-hover:text-brand-600 transition-colors truncate">
                                    {item.title}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate leading-relaxed">
                                    {item.preview}
                                </p>
                                <div className="flex items-center gap-1 text-[10px] text-slate-350 font-medium pt-0.5">
                                    <Clock size={9} />
                                    <span>{item.date}</span>
                                </div>
                            </div>
                            <ChevronRight size={14} className="text-slate-300 group-hover:text-brand-400 shrink-0 transition-transform duration-150 group-hover:translate-x-1" />
                        </button>
                    ))}
                </div>

                {/* Footer */}
                <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-medium">Click a conversation to continue</span>
                    <button
                        onClick={onClose}
                        className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes modalSlideIn {
                    from { opacity: 0; transform: translateY(-12px) scale(0.97); }
                    to   { opacity: 1; transform: translateY(0)     scale(1);    }
                }
            `}</style>
        </div>
    );
}
