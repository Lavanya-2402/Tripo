import React, { useState } from 'react';
import { Clock, MapPin, ChevronRight } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface ItineraryRow {
    dayTime: string;   // e.g. "Day 1 Morning"
    activity: string;  // e.g. "Delhi to Goa Flight (AI-801)"
    location: string;  // e.g. "Indira Gandhi Intl Airport (DEL)"
    notes: string;     // e.g. "transit" | "stay" | "attraction" | "food" | "rest"
}

interface DayGroup {
    label: string;     // "DAY 1"
    items: ItineraryRow[];
}

// ─── Badge config ─────────────────────────────────────────────────────────────
const BADGE_STYLES: Record<string, string> = {
    transit:    'bg-purple-100 text-purple-700 border border-purple-200',
    stay:       'bg-blue-100 text-blue-700 border border-blue-200',
    attraction: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    food:       'bg-amber-100 text-amber-700 border border-amber-200',
    rest:       'bg-slate-100 text-slate-600 border border-slate-200',
    activity:   'bg-pink-100 text-pink-700 border border-pink-200',
};

function CategoryBadge({ label }: { label: string }) {
    const key = label.toLowerCase().trim();
    const style = BADGE_STYLES[key] || 'bg-slate-100 text-slate-600 border border-slate-200';
    return (
        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${style}`}>
            {label}
        </span>
    );
}

// ─── Parse helper ─────────────────────────────────────────────────────────────
function parseRows(rows: string[][]): DayGroup[] {
    const groups: Record<string, ItineraryRow[]> = {};

    for (const row of rows) {
        const dayTime = row[0] || '';
        // Extract day label: "Day 1 Morning" → "DAY 1"
        const dayMatch = dayTime.match(/day\s*(\d+)/i);
        const dayLabel = dayMatch ? `DAY ${dayMatch[1]}` : 'DAY 1';
        // Extract time-of-day: "Morning" | "Afternoon" | "Evening" | "Night"
        const timeMatch = dayTime.match(/(morning|afternoon|evening|night|midday|noon)/i);
        const time = timeMatch ? timeMatch[1] : dayTime.replace(/day\s*\d+/i, '').trim();

        const item: ItineraryRow = {
            dayTime: time || dayTime,
            activity: row[1] || '',
            location: row[2] || '',
            notes: row[3] || '',
        };

        if (!groups[dayLabel]) groups[dayLabel] = [];
        groups[dayLabel].push(item);
    }

    return Object.entries(groups).map(([label, items]) => ({ label, items }));
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ItineraryWidget({ rows }: { rows: string[][] }) {
    const [expanded, setExpanded] = useState<string | null>(null);
    const groups = parseRows(rows);

    const toggle = (key: string) => setExpanded(prev => prev === key ? null : key);

    return (
        <div className="w-full space-y-0 divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
            {groups.map((group, gi) => (
                <div key={gi}>
                    {/* Day Header */}
                    <div className="flex items-center justify-between px-4 py-3 bg-slate-50/80">
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-slate-400" />
                            <span className="text-xs font-extrabold text-slate-700 tracking-wide">{group.label}</span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Timeline Plan</span>
                    </div>

                    {/* Day Items */}
                    <div className="divide-y divide-slate-50">
                        {group.items.map((item, ii) => {
                            const key = `${gi}-${ii}`;
                            const isOpen = expanded === key;
                            return (
                                <button
                                    key={ii}
                                    className="w-full text-left px-4 py-3 hover:bg-slate-50/70 transition-colors group"
                                    onClick={() => toggle(key)}
                                >
                                    {/* Time + Badge row */}
                                    <div className="flex items-center gap-2 mb-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0" />
                                        <Clock size={11} className="text-slate-400" />
                                        <span className="text-[11px] font-semibold text-slate-500">{item.dayTime}</span>
                                        {item.notes && <CategoryBadge label={item.notes} />}
                                    </div>

                                    {/* Activity title */}
                                    <div className="flex items-start justify-between gap-3 pl-5">
                                        <div>
                                            <div className="text-sm font-bold text-slate-800 leading-snug">{item.activity}</div>
                                            {item.location && (
                                                <div className="flex items-center gap-1 mt-1">
                                                    <MapPin size={10} className="text-slate-400 flex-shrink-0" />
                                                    <span className="text-[11px] text-slate-500 font-medium">{item.location}</span>
                                                </div>
                                            )}
                                        </div>
                                        <ChevronRight
                                            size={14}
                                            className={`text-slate-300 group-hover:text-slate-400 flex-shrink-0 mt-0.5 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                                        />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}
