import axiosInstance from '../../axios.config';

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    citations?: any[];
    generation_path?: string;
    created_at?: string;
    audioUrl?: string;
    imageUrl?: string;
    pdfUrl?: string;
}

export interface ChatSession {
    id: string;
    title?: string;
    created_at?: string;
    updated_at?: string;
}

export const chatAPI = {
    sendMessage: async (
        message: string, 
        sessionId?: string, 
        welcomeMessage?: string,
        audioUrl?: string, 
        imageUrl?: string,
        pdfUrl?: string
    ): Promise<any> => {
        return axiosInstance.post('/chat', {
            message,
            session_id: sessionId || null,
            welcome_message: welcomeMessage || null,
            audio_url: audioUrl || null,
            image_url: imageUrl || null,
            pdf_url: pdfUrl || null
        });
    },

    uploadFile: async (file: Blob | File, filename: string): Promise<{ url: string; file_key: string }> => {
        const formData = new FormData();
        formData.append('file', file, filename);
        return axiosInstance.post('/storage/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
    },

    listSessions: async (): Promise<ChatSession[]> => {
        return axiosInstance.get('/chat/sessions');
    },

    getSessionMessages: async (sessionId: string): Promise<ChatMessage[]> => {
        return axiosInstance.get(`/chat/sessions/${sessionId}/messages`);
    },

    deleteSession: async (sessionId: string): Promise<{ success: boolean }> => {
        return axiosInstance.delete(`/chat/sessions/${sessionId}`);
    }
};
