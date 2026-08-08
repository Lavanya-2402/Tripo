import { create } from 'zustand';
import { notificationsAPI } from '@/services/api/user/notificationsAPI';

interface NotificationState {
    unreadCount: number;
    fetchUnreadCount: () => Promise<void>;
    connect: () => void;
    disconnect: () => void;
}

export const useNotificationStore = create<NotificationState>((set: any) => ({
    unreadCount: 0,
    fetchUnreadCount: async () => {
        try {
            const res = (await notificationsAPI.getUnreadCount()) as any;
            set({ unreadCount: res.count || 0 });
        } catch (e) {
            console.error('Failed to fetch unread count:', e);
        }
    },
    connect: () => {},
    disconnect: () => {},
}));
