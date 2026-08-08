import { create } from 'zustand';
import { authAPI } from '@/services/api/user/auth.api';

export interface User {
    id?: string;
    email: string;
    full_name?: string;
    name?: string;
    role?: string;
    deleted_at?: string | null;
    is_active?: boolean;
}

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isSidebarCollapsed: boolean;
    isInitializing: boolean;
    login: (user: User) => void;
    logout: () => void;
    updateUser: (user: User) => void;
    toggleSidebar: () => void;
    restoreSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set: any) => ({
    user: null,
    isAuthenticated: false,
    isSidebarCollapsed: false,
    isInitializing: true,

    login: (user: User) => set({ user, isAuthenticated: true }),

    logout: () => {
        set({ user: null, isAuthenticated: false });
    },

    updateUser: (user: User) => set((state: any) => ({ user: { ...state.user, ...user } })),
    
    toggleSidebar: () => set((state: any) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

    restoreSession: async () => {

        try {
            const user = await authAPI.getCurrentUser();
            set({ user, isAuthenticated: true, isInitializing: false });
        } catch (e) {
            console.error('Failed to restore session:', e);
            set({ user: null, isAuthenticated: false, isInitializing: false });
        }
    }
}));
