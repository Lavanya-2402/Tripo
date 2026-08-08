import { create } from 'zustand'

interface AgentState {
    status: 'active' | 'idle' | 'offline';
    startPolling: () => void;
    stopPolling: () => void;
}

export const useAgentStore = create<AgentState>(() => ({
    status: 'active',
    startPolling: () => {},
    stopPolling: () => {},
}));
