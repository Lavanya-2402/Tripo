import React, { useState } from 'react';
import { MapPin, ExternalLink, Navigation, ZoomIn, ZoomOut } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface MapWidgetProps {
    /** Location name e.g. "Goa, India" */
    location?: string;
    /** Optional latitude for embedded map */
    lat?: number;
    /** Optional longitude for embedded map */
    lng?: number;
    /** Zoom level 1–18, default 13 */
    zoom?: number;
    /** Label shown in the header */
    title?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function buildEmbedUrl(lat?: number, lng?: number, location?: string, zoom = 13): string {
    if (lat !== undefined && lng !== undefined) {
        return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.05},${lat - 0.05},${lng + 0.05},${lat + 0.05}&layer=mapnik&marker=${lat},${lng}`;
    }
    if (location) {
        const encoded = encodeURIComponent(location);
        return `https://www.openstreetmap.org/export/embed.html?query=${encoded}&layer=mapnik`;
    }
    return '';
}

function buildOpenUrl(lat?: number, lng?: number, location?: string): string {
    if (lat !== undefined && lng !== undefined) {
        return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=13/${lat}/${lng}`;
    }
    if (location) {
        return `https://www.openstreetmap.org/search?query=${encodeURIComponent(location)}`;
    }
    return 'https://www.openstreetmap.org';
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function MapWidget({
    location,
    lat,
    lng,
    zoom = 13,
    title,
}: MapWidgetProps) {
    const [expanded, setExpanded] = useState(false);
    const [currentZoom, setCurrentZoom] = useState(zoom);

    const displayTitle = title || location || (lat && lng ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : 'Location');
    const embedUrl = buildEmbedUrl(lat, lng, location, currentZoom);
    const openUrl = buildOpenUrl(lat, lng, location);

    return (
        <div className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs transition-all ${expanded ? 'w-full max-w-2xl' : 'w-full max-w-md'}`}>

            {/* Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/80">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                        <MapPin size={12} className="text-blue-500" />
                    </div>
                    <div>
                        <div className="text-xs font-bold text-slate-700 leading-tight">{displayTitle}</div>
                        {lat && lng && (
                            <div className="text-[10px] text-slate-400 font-mono">{lat.toFixed(5)}, {lng.toFixed(5)}</div>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    {/* Zoom controls (only visible when embed is showing) */}
                    {embedUrl && (
                        <>
                            <button
                                onClick={() => setCurrentZoom(z => Math.min(18, z + 1))}
                                className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"
                                title="Zoom in"
                            >
                                <ZoomIn size={11} className="text-slate-500" />
                            </button>
                            <button
                                onClick={() => setCurrentZoom(z => Math.max(1, z - 1))}
                                className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"
                                title="Zoom out"
                            >
                                <ZoomOut size={11} className="text-slate-500" />
                            </button>
                        </>
                    )}
                    {/* Expand toggle */}
                    <button
                        onClick={() => setExpanded(e => !e)}
                        className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-colors"
                        title={expanded ? 'Collapse' : 'Expand'}
                    >
                        <Navigation size={11} className="text-slate-500" />
                    </button>
                    {/* Open in OSM */}
                    <a
                        href={openUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center hover:bg-blue-50 hover:border-blue-200 transition-colors"
                        title="Open in OpenStreetMap"
                    >
                        <ExternalLink size={11} className="text-slate-500" />
                    </a>
                </div>
            </div>

            {/* Map Body */}
            <div className={`relative w-full transition-all ${expanded ? 'h-96' : 'h-52'}`}>
                {embedUrl ? (
                    <iframe
                        key={`${embedUrl}-${currentZoom}`}
                        src={embedUrl}
                        title={`Map of ${displayTitle}`}
                        className="w-full h-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                    />
                ) : (
                    /* Placeholder when no coords or location are provided */
                    <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <MapPin size={18} className="text-blue-400" />
                        </div>
                        <span className="text-xs text-slate-400 font-medium">No location data available</span>
                    </div>
                )}

                {/* Subtle gradient overlay at bottom */}
                <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white/30 to-transparent pointer-events-none" />
            </div>

            {/* Footer */}
            <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">© OpenStreetMap contributors</span>
                <a
                    href={openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-semibold text-blue-500 hover:text-blue-700 transition-colors flex items-center gap-0.5"
                >
                    Open full map <ExternalLink size={9} className="ml-0.5" />
                </a>
            </div>
        </div>
    );
}
