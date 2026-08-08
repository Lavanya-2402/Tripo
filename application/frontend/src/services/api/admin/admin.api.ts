import axiosInstance from '../../axios.config';

export const adminAPI = {
    // Observability Summary
    getTelemetrySummary: async () => {
        return axiosInstance.get('/admin/observability/summary');
    },

    // Latency Traces
    getTelemetryEvents: async () => {
        return axiosInstance.get('/admin/observability/events');
    },

    // Evaluations QA Lists
    getEvaluations: async () => {
        return axiosInstance.get('/admin/evaluations');
    },

    // Prompts Log
    getPrompts: async () => {
        return axiosInstance.get('/admin/prompts');
    },

    // Hot CAG context cache
    getCagContexts: async () => {
        return axiosInstance.get('/admin/cag/contexts');
    },

    // Travel Simulator stats
    getTravelAnalytics: async () => {
        return axiosInstance.get('/travel/admin/analytics');
    },

    // Health ready checks
    getSystemHealth: async () => {
        return axiosInstance.get('/health/ready');
    },

    // Index Upload File
    uploadDocumentFile: async (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('metadata', '{}');
        return axiosInstance.post('/documents/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },

    // Index Web Page URL
    ingestDocumentUrl: async (url: string) => {
        return axiosInstance.post('/documents/url', { url, metadata: {} });
    },

    // Warm Hot CAG Context
    warmCagContext: async (payload: { name: string; title: string; content: string; questions: string[]; metadata?: any; activate?: boolean }) => {
        return axiosInstance.post('/admin/cag/contexts', {
            ...payload,
            metadata: payload.metadata || {},
            activate: payload.activate !== false
        });
    },

    // Invalidate CAG Cache
    invalidateAnswerCache: async () => {
        return axiosInstance.post('/admin/cag/cache/invalidate');
    },

    // Save & Activate System Prompt Template
    activateSystemPrompt: async (name: string, content: string) => {
        return axiosInstance.post('/admin/prompts', {
            name,
            content,
            activate: true
        });
    },

    // Red Team Safety Jailbreak Audit suite
    runRedTeamSafetyAudit: async () => {
        return axiosInstance.post('/admin/safety/red-team');
    },

    // Generate Synthetic QA Case Dataset
    generateSyntheticEvaluations: async (sourceText: string, casesCount: number = 3) => {
        return axiosInstance.post('/admin/evaluations/synthetic', {
            source_text: sourceText,
            cases: casesCount
        });
    },

    // Cross-user bookings (POLICY 18.2)
    getBookings: async (cancellationStatus?: string) => {
        return axiosInstance.get('/admin/bookings', {
            params: cancellationStatus ? { cancellation_status: cancellationStatus } : {}
        });
    },

    // Refund audit queue (POLICY 5, 21.4)
    getRefunds: async () => {
        return axiosInstance.get('/admin/refunds');
    },

    // Human-oversight refund override (POLICY 22)
    overrideRefund: async (bookingId: string, finalRefundUsd: number, reason: string) => {
        return axiosInstance.post(`/admin/refunds/${bookingId}/override`, {
            final_refund_usd: finalRefundUsd,
            reason
        });
    },

    // Confirm final settlement (POLICY 5.9)
    markRefunded: async (bookingId: string) => {
        return axiosInstance.post(`/admin/refunds/${bookingId}/mark-refunded`);
    },

    // Cross-user disruption alerts + re-planning latency
    getDisruptions: async (resolved?: boolean) => {
        return axiosInstance.get('/admin/disruptions', {
            params: resolved === undefined ? {} : { resolved }
        });
    },

    // Users & roles
    getUsers: async (search?: string) => {
        return axiosInstance.get('/admin/users', { params: search ? { search } : {} });
    },

    updateUser: async (userId: string, payload: { is_active?: boolean; role?: string }) => {
        return axiosInstance.patch(`/admin/users/${userId}`, payload);
    }
};
