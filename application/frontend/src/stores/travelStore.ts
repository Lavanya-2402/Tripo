import { create } from 'zustand';
import { travelAPI, type ItinerarySearchRequest } from '@/services/api/user/travel.api';

export interface DisruptionAlert {
    id: string;
    itinerary_id: string;
    affected_item_id?: string | null;
    disruption_type: string;
    severity: string;
    description: string;
    detected_at: string;
    resolved: boolean;
    replan_suggested: boolean;
}

interface TravelState {
    itineraries: any[];
    activeItinerary: any | null;
    loading: boolean;
    generating: boolean;

    // Disruption Phase 5
    disruptions: DisruptionAlert[];
    checkingDisruptions: boolean;
    replanning: boolean;

    fetchItineraries: () => Promise<void>;
    loadItinerary: (id: string) => Promise<any>;
    generateItineraryAI: (search: ItinerarySearchRequest) => Promise<any>;
    deleteItinerary: (id: string) => Promise<void>;
    setActiveItinerary: (itinerary: any | null) => void;

    checkDisruptions: (itineraryId: string) => Promise<DisruptionAlert[]>;
    replanItinerary: (itineraryId: string, alertId: string) => Promise<void>;
    clearDisruptions: () => void;
}

export const useTravelStore = create<TravelState>((set, get) => ({
    itineraries: [],
    activeItinerary: null,
    loading: false,
    generating: false,
    disruptions: [],
    checkingDisruptions: false,
    replanning: false,

    fetchItineraries: async () => {
        set({ loading: true });
        try {
            const itineraries = (await travelAPI.listItineraries()) as any;
            set({ itineraries, loading: false });
        } catch (e) {
            console.error('Failed to list itineraries:', e);
            set({ loading: false });
        }
    },

    loadItinerary: async (id: string) => {
        set({ loading: true });
        try {
            const itinerary = (await travelAPI.getItinerary(id)) as any;
            set({ activeItinerary: itinerary, loading: false });
            return itinerary;
        } catch (e) {
            console.error('Failed to load itinerary:', e);
            set({ loading: false });
            return null;
        }
    },

    generateItineraryAI: async (search: ItinerarySearchRequest) => {
        set({ generating: true });
        try {
            const itinerary = (await travelAPI.createItineraryAI(search)) as any;
            set({ activeItinerary: itinerary, generating: false });
            await get().fetchItineraries();
            return itinerary;
        } catch (e) {
            console.error('Failed to generate AI itinerary:', e);
            set({ generating: false });
            return null;
        }
    },

    deleteItinerary: async (id: string) => {
        try {
            await travelAPI.deleteItinerary(id);
            const { itineraries, activeItinerary } = get();
            set({
                itineraries: itineraries.filter(i => i.id !== id),
                activeItinerary: activeItinerary?.id === id ? null : activeItinerary
            });
        } catch (e) {
            console.error('Failed to delete itinerary:', e);
        }
    },

    setActiveItinerary: (itinerary: any | null) => {
        set({ activeItinerary: itinerary });
    },

    checkDisruptions: async (itineraryId: string) => {
        set({ checkingDisruptions: true });
        try {
            const alerts = (await travelAPI.checkDisruptions(itineraryId)) as any;
            set({ disruptions: alerts, checkingDisruptions: false });
            return alerts;
        } catch (e) {
            console.error('Failed to check disruptions:', e);
            set({ checkingDisruptions: false });
            return [];
        }
    },

    replanItinerary: async (itineraryId: string, alertId: string) => {
        set({ replanning: true });
        try {
            const updated = (await travelAPI.replanItinerary(itineraryId, alertId)) as any;
            set({ activeItinerary: updated, replanning: false, disruptions: [] });
            await get().fetchItineraries();
        } catch (e) {
            console.error('Failed to replan itinerary:', e);
            set({ replanning: false });
        }
    },

    clearDisruptions: () => {
        set({ disruptions: [] });
    }
}));
