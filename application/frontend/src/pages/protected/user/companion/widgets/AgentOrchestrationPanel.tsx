// AgentOrchestrationPanel.tsx
import React from 'react';
import {
  Bot,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Timer,
  CloudSun,
  Hotel,
  MapPin,
  Plane,
  Route,
  Activity
} from 'lucide-react';

export interface AgentTrace {
  agent: string;
  status: 'pending' | 'success' | 'degraded' | 'failed' | 'skipped';
  durationMs: number;
  resultCount: number;
  provider?: string | null;
  note?: string | null;
}

type Props = {
  traces: AgentTrace[];
  busy?: boolean;
};

function agentLabel(agent: string) {
  switch (agent) {
    case 'flight_agent':
    case 'airline_agent':
      return 'Flight Agent';
    case 'hotel_agent':
    case 'accomodation_agent':
      return 'Hotel Agent';
    case 'ground_transport_agent':
      return 'Transport Agent';
    case 'attraction_agent':
      return 'Attraction Agent';
    case 'weather_agent':
      return 'Weather Agent';
    case 'itinerary_agent':
      return 'Itinerary Agent';
    case 'travel_coordinator':
    case 'master_agent':
    case 'router':
      return 'Travel Coordinator';
    case 'booking_agent':
      return 'Booking Agent';
    case 'budget_agent':
      return 'Budget Agent';
    case 'packing_advisory_agent':
      return 'Packing Agent';
    case 'replanning_agent':
      return 'Replanning Agent';
    case 'profile_agent':
      return 'Profile Agent';
    case 'notification_agent':
      return 'Alert Agent';
    default:
      return agent.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
}

function AgentIcon({ agent }: { agent: string }) {
  const a = agent.toLowerCase();
  if (a.includes('flight') || a.includes('airline')) return <Plane size={14} className="text-blue-500" />;
  if (a.includes('hotel') || a.includes('accomodation')) return <Hotel size={14} className="text-emerald-500" />;
  if (a.includes('transport') || a.includes('train') || a.includes('bus') || a.includes('cab')) return <Route size={14} className="text-purple-500" />;
  if (a.includes('attraction') || a.includes('sights')) return <MapPin size={14} className="text-pink-500" />;
  if (a.includes('weather') || a.includes('forecast')) return <CloudSun size={14} className="text-amber-500" />;
  if (a.includes('itinerary') || a.includes('plan')) return <Route size={14} className="text-indigo-500" />;
  if (a.includes('coordinator') || a.includes('router') || a.includes('master')) return <Sparkles size={14} className="text-violet-500" />;
  
  return <Bot size={14} className="text-slate-500" />;
}

function StatusBadge({ status }: { status: AgentTrace['status'] }) {
  switch (status) {
    case 'success':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100 uppercase tracking-wide">
          <CheckCircle2 size={10} /> success
        </span>
      );
    case 'degraded':
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-red-50 text-red-600 border border-red-100 uppercase tracking-wide animate-pulse">
          <AlertTriangle size={10} /> {status}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-50 text-slate-400 border border-slate-100 uppercase tracking-wide">
          pending
        </span>
      );
  }
}

export function AgentOrchestrationPanel({ traces, busy = false }: Props) {
  if (!traces.length && !busy) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/30 h-full">
        <div className="w-12 h-12 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center mb-3">
          <Sparkles className="text-violet-500 animate-pulse" size={20} />
        </div>
        <h3 className="text-xs font-bold text-slate-700">Orchestration Visualizer</h3>
        <p className="text-[10px] text-slate-400 max-w-[200px] mt-1 font-semibold leading-relaxed">
          Send a travel request to see the live multi-agent execution routing and latency metrics.
        </p>
      </div>
    );
  }

  const visible = traces.filter(trace => trace.agent !== 'travel_coordinator' && trace.agent !== 'master_agent');
  const coordinator = traces.find(trace => trace.agent === 'travel_coordinator' || trace.agent === 'master_agent');
  const successful = visible.filter(item => item.status === 'success').length;
  const degraded = visible.filter(item => item.status === 'degraded' || item.status === 'failed').length;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-slate-900 border border-slate-800 rounded-2xl shadow-xl font-sans relative">
      
      {/* Dynamic radial gradient light decoration */}
      <div className="absolute top-0 right-0 w-44 h-44 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm z-10 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <Sparkles size={15} />
          </div>
          <div>
            <span className="text-[9px] font-bold text-violet-400 uppercase tracking-widest leading-none block">Orchestrator</span>
            <h2 className="text-xs font-extrabold text-white mt-0.5">Agent Map</h2>
          </div>
        </div>
        
        {busy ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20 animate-pulse">
            <Activity size={9} className="animate-spin" /> executing...
          </span>
        ) : coordinator ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
            <Timer size={10} /> {Math.round(coordinator.durationMs)} ms
          </span>
        ) : null}
      </header>

      {/* Summary Badges */}
      <div className="flex items-center gap-2 px-4 py-2 bg-slate-950 border-b border-slate-800 flex-shrink-0 z-10 select-none">
        <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/5 px-2 py-0.5 rounded-full border border-emerald-500/10">
          {successful} Done
        </span>
        {degraded > 0 && (
          <span className="text-[9px] font-bold text-red-400 bg-red-500/5 px-2 py-0.5 rounded-full border border-red-500/10">
            {degraded} Failed
          </span>
        )}
        <span className="text-[9px] font-bold text-slate-400 bg-slate-800/40 px-2 py-0.5 rounded-full border border-slate-800 ml-auto">
          {visible.length} Active Node{visible.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Specialist Agents Grid */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {busy && visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <LoaderIcon />
            <span className="text-[10px] text-slate-400 font-bold mt-3 animate-pulse">Orchestrating agents...</span>
          </div>
        ) : (
          visible.map(trace => (
            <article 
              key={trace.agent}
              className="p-3 rounded-xl border border-slate-800 bg-slate-950/40 hover:border-slate-700 transition-colors flex flex-col gap-2 relative overflow-hidden group"
            >
              <header className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-slate-800/60 border border-slate-700 flex items-center justify-center">
                    <AgentIcon agent={trace.agent} />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-white leading-tight">
                      {agentLabel(trace.agent)}
                    </h4>
                    {trace.provider && (
                      <span className="text-[9px] text-slate-500 font-semibold mt-0.5 block">
                        Source: {trace.provider}
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge status={trace.status} />
              </header>

              <div className="flex items-center gap-4 text-[9px] text-slate-400 border-t border-slate-800/60 pt-2 font-semibold">
                <span>
                  Hits: <b className="text-white">{trace.resultCount}</b> items
                </span>
                <span>
                  Time: <b className="text-white">{Math.round(trace.durationMs)}ms</b>
                </span>
              </div>

              {trace.note && (
                <p className="text-[10px] text-slate-400 leading-normal bg-slate-900/60 p-2 rounded-lg border border-slate-800/40 mt-1">
                  {trace.note}
                </p>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}

function LoaderIcon() {
  return (
    <div className="relative w-8 h-8">
      <div className="absolute inset-0 border-2 border-violet-500/20 rounded-full" />
      <div className="absolute inset-0 border-2 border-t-violet-500 rounded-full animate-spin" />
    </div>
  );
}
