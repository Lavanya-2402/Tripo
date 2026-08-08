// PlannerExperience.tsx
import React from 'react';
import { AlertTriangle, Check, CloudSun, Plane, Route, Sparkles, AlertCircle } from 'lucide-react';

export interface ItineraryStop {
  id: string;
  day: number;
  time: string;
  category: string;
  title: string;
  location?: string;
  notes?: string;
}

export type ItineraryChange = { key: string; title: string; detail: string; kind: 'added' | 'removed' | 'unchanged' };

const comparable = (stop: ItineraryStop) => `${stop.day}:${stop.time}:${stop.category.toLowerCase()}:${stop.title}`;

export function compareTrips(beforeStops: ItineraryStop[], afterStops: ItineraryStop[]): ItineraryChange[] {
  const previous = new Map(beforeStops.map(stop => [comparable(stop), stop]));
  const changes: ItineraryChange[] = [];
  
  for (const stop of afterStops) {
    const key = comparable(stop);
    if (previous.has(key)) {
      changes.push({
        key,
        title: stop.title,
        detail: `Day ${stop.day} at ${stop.time} was preserved`,
        kind: 'unchanged'
      });
      previous.delete(key);
    } else {
      changes.push({
        key,
        title: stop.title,
        detail: `Added on Day ${stop.day} at ${stop.time}`,
        kind: 'added'
      });
    }
  }
  
  for (const [key, stop] of previous) {
    changes.push({
      key,
      title: stop.title,
      detail: `Removed from Day ${stop.day} at ${stop.time}`,
      kind: 'removed'
    });
  }
  return changes;
}

export function itineraryConflicts(stops: ItineraryStop[]): string[] {
  const slots = new Map<string, ItineraryStop[]>();
  for (const stop of stops) {
    const key = `${stop.day}:${stop.time}`;
    slots.set(key, [...(slots.get(key) ?? []), stop]);
  }
  return [...slots.values()]
    .filter(group => group.length > 1)
    .map(group => `Day ${group[0].day} at ${group[0].time}: ${group.map(s => s.title).join(' overlaps with ')}.`);
}

export function ItinerarySafety({ stops }: { stops: ItineraryStop[] }) {
  const conflicts = itineraryConflicts(stops);
  if (!conflicts.length) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50/60 border border-emerald-200 rounded-xl text-[10px] font-bold text-emerald-600">
        <Check size={13} />
        <span>No timing overlaps detected in schedule</span>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2.5 p-3.5 bg-amber-50/60 border border-amber-200 rounded-xl text-amber-700" role="alert">
      <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
      <div>
        <b className="text-xs font-bold text-amber-800">{conflicts.length} schedule conflict{conflicts.length === 1 ? '' : 's'}</b>
        <div className="space-y-1 mt-1">
          {conflicts.map(conflict => (
            <p key={conflict} className="text-[10px] leading-relaxed text-slate-500 font-semibold">{conflict}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

const agents = [
  { id: 'planner', label: 'Planner', copy: 'Understanding constraints', Icon: Sparkles },
  { id: 'weather', label: 'Weather', copy: 'Checking destination conditions', Icon: CloudSun },
  { id: 'availability', label: 'Inventory', copy: 'Comparing availability', Icon: Plane },
  { id: 'itinerary', label: 'Itinerary', copy: 'Sequencing the journey', Icon: Route }
] as const;

export function AgentActivity({ stage, busy, citations = 0 }: { stage: string; busy: boolean; citations?: number }) {
  if (!busy) return null;
  const normalized = stage.toLowerCase();
  const found = agents.findIndex(agent => normalized.includes(agent.id) || normalized.includes('specialist') || normalized.includes('orchestrat'));
  const activeIndex = found < 0 ? 0 : found;
  
  return (
    <section className="p-4 border border-violet-500/20 rounded-2xl bg-gradient-to-br from-violet-950/80 to-slate-950/95 shadow-lg select-none" role="status" aria-live="polite">
      <header className="flex items-center gap-3 mb-4">
        <div className="w-2.5 h-2.5 rounded-full bg-violet-400 shadow-[0_0_12px_#a78bfa] animate-pulse" />
        <div>
          <b className="text-xs text-white block">Specialists Collaborating</b>
          <small className="text-[9px] text-slate-400 font-semibold block mt-0.5">
            Agent flow · {citations} grounded source{citations === 1 ? '' : 's'}
          </small>
        </div>
      </header>
      
      <div className="grid grid-cols-2 gap-2">
        {agents.map((agent, index) => {
          const state = index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'queued';
          return (
            <div 
              key={agent.id}
              className={`flex items-center gap-2 p-2.5 border rounded-xl transition-all duration-300
                ${state === 'active' 
                  ? 'border-violet-500/40 bg-violet-500/5 opacity-100 shadow-[inset_0_1px_rgba(255,255,255,0.05)]' 
                  : state === 'done'
                    ? 'border-emerald-500/10 bg-emerald-500/5 opacity-70 text-emerald-400'
                    : 'border-slate-800 bg-slate-900/10 opacity-30'
                }`}
            >
              <span className={`w-6 h-6 rounded-lg flex items-center justify-center
                ${state === 'active' ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20' : 'bg-slate-800 text-slate-400 border border-slate-700/60'}`}>
                <agent.Icon size={12} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-white leading-tight">{agent.label}</p>
                <p className="text-[8px] text-slate-400 truncate font-semibold mt-0.5 leading-none">
                  {state === 'done' ? 'Complete' : state === 'active' ? agent.copy : 'Queued'}
                </p>
              </div>
              {state === 'done' && <Check size={11} className="text-emerald-400 ml-auto flex-shrink-0" />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ItineraryChangeReview({ changes, conflicts, onDismiss }: { changes: ItineraryChange[]; conflicts: string[]; onDismiss: () => void }) {
  if (!changes.length && !conflicts.length) return null;
  const material = changes.filter(change => change.kind !== 'unchanged');
  
  return (
    <section className="border border-slate-200 rounded-2xl p-4 bg-white shadow-sm flex flex-col gap-3 font-sans">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600">
            <Sparkles size={14} />
          </div>
          <div>
            <span className="text-[9px] font-bold text-violet-500 uppercase tracking-widest leading-none block">Re-Plan Audit</span>
            <h2 className="text-xs font-extrabold text-slate-850 mt-0.5">
              {material.length} itinerary change{material.length === 1 ? '' : 's'} applied
            </h2>
          </div>
        </div>
        <button 
          onClick={onDismiss}
          className="px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
        >
          Dismiss
        </button>
      </header>

      {conflicts.length > 0 && (
        <div className="flex items-start gap-2 p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-[10px] font-semibold" role="alert">
          <AlertTriangle size={13} className="mt-0.5 shrink-0 text-red-500" />
          <div>
            <b className="font-bold text-red-800 block mb-0.5">Timing review needed</b>
            {conflicts.map(conflict => <p key={conflict}>{conflict}</p>)}
          </div>
        </div>
      )}

      <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
        {changes.slice(0, 8).map(change => (
          <article 
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all
              ${change.kind === 'added' 
                ? 'border-emerald-200 bg-emerald-50/20 text-emerald-800' 
                : change.kind === 'removed' 
                  ? 'border-red-200 bg-red-50/20 text-red-800 font-medium'
                  : 'border-slate-100 bg-slate-50/30 text-slate-600'
              }`} 
            key={`${change.kind}-${change.key}`}
          >
            <div className={`w-2 h-2 rounded-full flex-shrink-0
              ${change.kind === 'added' ? 'bg-emerald-500' : change.kind === 'removed' ? 'bg-red-500' : 'bg-slate-400'}`} 
            />
            <div className="min-w-0">
              <h4 className="text-[10px] font-bold truncate leading-tight">{change.title}</h4>
              <p className="text-[8px] text-slate-500 mt-0.5 font-semibold leading-none">{change.detail}</p>
            </div>
            <span className="text-[8px] font-bold uppercase tracking-wider ml-auto text-slate-400">
              {change.kind}
            </span>
          </article>
        ))}
      </div>
      <footer className="text-[9px] text-slate-400 font-semibold leading-relaxed border-t border-slate-100 pt-2.5">
        This summary reflects the itinerary adjustments. Supplier details follow each items source label.
      </footer>
    </section>
  );
}
