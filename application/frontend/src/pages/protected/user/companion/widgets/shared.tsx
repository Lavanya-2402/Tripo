import React from 'react';
import { ArrowRight, Clock, MapPin, Star } from 'lucide-react';

// ─── Shared Types ─────────────────────────────────────────────────────────────
export interface TableData {
    headers: string[];
    rows: string[][];
}

// ─── Shared UI Atoms ──────────────────────────────────────────────────────────
export function SectionLabel({ icon: Icon, label }: { icon: any; label: string }) {
    return (
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            <Icon size={12} className="text-slate-400" />
            <span>{label}</span>
        </div>
    );
}

export function RiskBadge({ text }: { text: string }) {
    const t = text.toLowerCase();
    if (t.includes('⚠️') || t.includes('high') || t.includes('storm') || t.includes('cyclone') || t.includes('danger')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">{text}</span>;
    }
    if (t.includes('moderate') || t.includes('rain') || t.includes('fog') || t.includes('delay')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">{text}</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">{text}</span>;
}

export function StatusBadge({ text }: { text: string }) {
    const t = text.toLowerCase();
    if (t.includes('confirmed') || t.includes('✅') || t.includes('within') || t.includes('clear')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">{text}</span>;
    }
    if (t.includes('⚠️') || t.includes('over') || t.includes('alert') || t.includes('high')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">{text}</span>;
    }
    if (t.includes('pending') || t.includes('awaiting') || t.includes('moderate')) {
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">{text}</span>;
    }
    return <span className="text-slate-700 text-xs font-medium">{text}</span>;
}

export function RouteArrow() {
    return <ArrowRight size={10} className="text-slate-400 flex-shrink-0" />;
}
