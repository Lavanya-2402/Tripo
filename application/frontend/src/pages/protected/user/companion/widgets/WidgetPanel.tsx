// WidgetPanel.tsx
import React, { useMemo } from 'react';
import { Layers } from 'lucide-react';
import { useChatStore } from '@/stores/chatStore';
import SmartWidget, { detectWidgetType } from './SmartWidget';
import { AgentActivity, ItinerarySafety } from './PlannerExperience';
import type { ItineraryStop } from './PlannerExperience';
import type { TableData } from './shared';

// ─── Helper: parse tableData from raw message content ────────────────────────
function parseTableData(content: string): TableData | null {
    if (!content.trim().startsWith('{')) return null;
    try {
        const parsed = JSON.parse(content.trim());
        if (parsed.tableData?.headers?.length && parsed.tableData?.rows?.length) {
            return parsed.tableData as TableData;
        }
    } catch {
        // not JSON
    }
    return null;
}

// ─── Widget type label map ────────────────────────────────────────────────────
const WIDGET_LABELS: Record<string, string> = {
    flight: 'Flights',
    accommodation: 'Stays',
    train: 'Trains',
    bus: 'Buses',
    cab: 'Cabs',
    car_rental: 'Car Rentals',
    attraction: 'Attractions',
    conceptual_plan: 'Trip Plan',
    itinerary: 'Itinerary',
    replanning: 'Revised Plan',
    weather: 'Weather',
    packing: 'Packing',
    booking: 'Booking',
    profile: 'Profile',
    budget: 'Budget',
    notification: 'Alerts',
    generic: 'Data',
};

export default function WidgetPanel() {
    const messages = useChatStore(s => s.messages);
    const sending = useChatStore(s => s.sending);
    const activeStage = useChatStore(s => s.activeStage);
    const citationsCount = useChatStore(s => s.citationsCount);

    /**
     * Build a Map<widgetType → tableData> by walking messages in order.
     * Later messages of the same type overwrite earlier ones,
     * so each slot always shows the LATEST data for that type.
     */
    const widgetSlots = useMemo(() => {
        const slots = new Map<string, TableData>();
        for (const msg of messages) {
            if (msg.role !== 'assistant') continue;
            const td = parseTableData(msg.content);
            if (!td) continue;
            const type = detectWidgetType(td.headers);
            slots.set(type, td); // overwrite same type with latest
        }
        return slots;
    }, [messages]);

    // Parse itinerary widget for ItinerarySafety check
    const itineraryStops = useMemo<ItineraryStop[]>(() => {
        const itineraryWidget = widgetSlots.get('itinerary');
        if (!itineraryWidget) return [];

        return itineraryWidget.rows.map((row, i) => {
            const timeCol = row[0] || '';
            let day = 1;
            let timeStr = timeCol;

            // Guess Day if formatted as "Day 1, 09:00 AM" or similar
            if (timeCol.toLowerCase().includes('day')) {
                const dayMatch = timeCol.match(/day\s*(\d+)/i);
                if (dayMatch) {
                    day = parseInt(dayMatch[1]) || 1;
                }
                const timeParts = timeCol.split(',');
                if (timeParts.length > 1) {
                    timeStr = timeParts[1].trim();
                }
            }

            return {
                id: `stop-${i}`,
                day,
                time: timeStr,
                category: 'activity',
                title: row[1] || 'Activity',
                location: row[2] || '',
                notes: row[3] || ''
            };
        });
    }, [widgetSlots]);

    const hasNoWidgets = widgetSlots.size === 0;

    if (hasNoWidgets && !sending) {
        return (
            <div className="h-full flex flex-col items-center justify-center gap-4 bg-slate-50/60 p-8">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center">
                    <Layers size={20} className="text-slate-400" />
                </div>
                <div className="text-center">
                    <div className="text-sm font-bold text-slate-500">No widgets yet</div>
                    <div className="text-xs text-slate-400 mt-1 max-w-[200px] leading-relaxed">
                        Ask for flights, hotels, itinerary, weather and widgets will appear here.
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col bg-slate-50">
            {/* Panel Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200 flex-shrink-0">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold text-slate-700">
                        {widgetSlots.size} active {widgetSlots.size === 1 ? 'widget' : 'widgets'}
                    </span>
                </div>
                {/* Widget type chips */}
                <div className="flex items-center gap-1 flex-wrap justify-end max-w-[60%]">
                    {[...widgetSlots.keys()].map(type => (
                        <span
                            key={type}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200"
                        >
                            {WIDGET_LABELS[type] || type}
                        </span>
                    ))}
                </div>
            </div>

            {/* Content Slots scrolling container */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">
                {/* 1. Live agent activity (collaboration checkrail) */}
                <AgentActivity 
                    stage={activeStage || ''} 
                    busy={sending} 
                    citations={citationsCount} 
                />

                {/* 2. Itinerary safety timing conflict flags */}
                {itineraryStops.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                        <ItinerarySafety stops={itineraryStops} />
                    </div>
                )}

                {/* 3. Render all active widgets */}
                {[...widgetSlots.entries()].map(([type, tableData]) => (
                    <div
                        key={type}
                        className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs"
                    >
                        {/* Slot label */}
                        <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                                {WIDGET_LABELS[type] || type}
                            </span>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        </div>
                        {/* Widget content */}
                        <div className="p-4">
                            <SmartWidget tableData={tableData} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
