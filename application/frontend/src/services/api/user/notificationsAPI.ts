import axiosInstance from '../../axios.config';

export const notificationsAPI = {
    listNotifications: async () => {
        return axiosInstance.get('/users/notifications');
    },

    getUnreadCount: async () => {
        return axiosInstance.get('/users/notifications/unread-count');
    },

    markAsRead: async (id: string) => {
        return axiosInstance.post(`/users/notifications/${id}/read`);
    }
};
