import axiosInstance from '../../axios.config';

export const authAPI = {
    login: async (credentials: any) => {
        return axiosInstance.post('/auth/login', {
            email: credentials.email,
            password: credentials.password,
            remember_me: !!credentials.rememberMe
        });
    },

    signup: async (data: any) => {
        return axiosInstance.post('/auth/register', {
            email: data.email,
            password: data.password,
            name: data.name || ''
        });
    },

    forgotPassword: async (email: string) => {
        return { success: true, message: 'Reset link sent' };
    },

    resetPassword: async (token: string, password: string) => {
        return { success: true, message: 'Password reset successful' };
    },

    restore: async (credentials: any) => {
        const response: any = await axiosInstance.post('/auth/restore-account', {
            email: credentials.email,
            password: credentials.password
        });

        return { data: response };
    },

    getCurrentUser: async () => {
        return axiosInstance.get('/users/me');
    }
};
