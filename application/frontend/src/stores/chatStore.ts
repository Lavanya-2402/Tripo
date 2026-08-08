import { create } from 'zustand';
import { chatAPI, type ChatMessage, type ChatSession } from '@/services/api/user/chat.api';
import { useTravelStore } from './travelStore';

interface ChatState {
    sessions: ChatSession[];
    messages: ChatMessage[];
    activeSessionId: string | null;
    loading: boolean;
    sending: boolean;
    activeStage: string;
    citationsCount: number;
    isRecording: boolean;
    audioBlob: Blob | null;

    hasWidgetResponse: boolean;

    fetchSessions: () => Promise<void>;
    loadSession: (sessionId: string) => Promise<void>;
    sendMessage: (content: string, imageUrl?: string, pdfUrl?: string) => Promise<string | null>;
    deleteSession: (sessionId: string) => Promise<void>;
    createNewChat: () => void;
    setIsRecording: (recording: boolean) => void;
    setAudioBlob: (blob: Blob | null) => void;
    sendVoiceMessage: (audioBlob: Blob) => Promise<void>;
}

const WELCOME_MESSAGES = [
    "Hi! I am your travel friend. How can I help you plan your trip today?",
    "Hello! Where are you planning to go next? Tell me, and we can find some fun ideas!",
    "Hey there! Ready to plan a new trip? Just tell me where you want to go!",
    "Hi! I can help you check the weather, find hotels, or plan your days. What is on your mind?",
    "Hello! Let's plan your next vacation together. What city or country are we looking at?",
    "Hey! Glad you are here. Where are we traveling to next?",
    "Hi! I am here to help you plan your trip. Where would you like to go?",
    "Hello! I can help you find flights, hotels, and fun things to do. Where should we start?",
    "Hey there! Let's plan a fun trip. Tell me your destination and let's get started!",
    "Hi! Where are we heading next? I can help you get everything ready for your journey.",
    "Hello! Ready to explore the world? Tell me your dream destination and I'll build the perfect plan.",
    "Hi there! I can fetch real-time flights, hotels, and local weather. What city are we checking first?",
    "Welcome! Let's map out your next adventure. Where are you traveling to?",
    "Hey! Looking for travel ideas, packing lists, or budget guides? Just ask me anything!",
    "Hello! I can help organize your flights, accommodations, local cabs, and sights. Where to next?"
];

const getWelcomeMessage = (): ChatMessage => {
    const randomIndex = Math.floor(Math.random() * WELCOME_MESSAGES.length);
    return {
        id: 'welcome-message',
        role: 'assistant',
        content: WELCOME_MESSAGES[randomIndex],
        created_at: new Date().toISOString()
    };
};

export const useChatStore = create<ChatState>((set, get) => ({
    sessions: [],
    messages: [getWelcomeMessage()],
    activeSessionId: null,
    loading: false,
    sending: false,
    activeStage: '',
    citationsCount: 0,
    isRecording: false,
    audioBlob: null,
    hasWidgetResponse: false,

    fetchSessions: async () => {
        set({ loading: true });
        try {
            const sessions = await chatAPI.listSessions();
            set({ sessions, loading: false });
        } catch (e) {
            console.error('Failed to fetch chat sessions:', e);
            set({ loading: false });
        }
    },

    loadSession: async (sessionId: string) => {
        set({ loading: true, activeSessionId: sessionId });
        try {
            const apiMessages = await chatAPI.getSessionMessages(sessionId);
            // Map keys from snake_case backend to camelCase frontend
            const messages: ChatMessage[] = apiMessages.map((m: any) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                citations: m.citations,
                generation_path: m.generation_path,
                created_at: m.created_at,
                audioUrl: m.audio_url || undefined,
                imageUrl: m.image_url || undefined,
                pdfUrl: m.pdf_url || undefined
            }));
            const lastAssistantMsg = [...messages].reverse().find(m => m.role === 'assistant');
            const hasWidget = (() => {
                if (!lastAssistantMsg) return false;
                try {
                    if (!lastAssistantMsg.content.trim().startsWith('{')) return false;
                    const p = JSON.parse(lastAssistantMsg.content.trim());
                    return Boolean(p.workspace_needed ?? p.tableData?.rows?.length);
                } catch { return false; }
            })();

            set({ 
                messages: messages.length === 0 ? [getWelcomeMessage()] : messages, 
                loading: false,
                hasWidgetResponse: hasWidget
            });
        } catch (e) {
            console.error('Failed to load session messages:', e);
            set({ loading: false });
        }
    },

    sendMessage: async (content: string, imageUrl?: string, pdfUrl?: string) => {
        const { activeSessionId, messages } = get();

        // Create temporary user message
        const tempUserMessage: ChatMessage = {
            id: `temp-user-${Date.now()}`,
            role: 'user',
            content,
            imageUrl,
            pdfUrl,
            created_at: new Date().toISOString()
        };

        set({
            messages: [...messages, tempUserMessage],
            sending: true,
            activeStage: 'Sending query to assistant...'
        });

        try {
            // Simulate stages for multi-agent feedback
            setTimeout(() => set({ activeStage: 'Orchestrating specialist agents...' }), 200);
            setTimeout(() => set({ activeStage: 'Retrieving vector store chunks...', citationsCount: 2 }), 500);

            // Extract the welcome message content (the first message in the list)
            const currentWelcomeMsg = !activeSessionId && messages.length > 0 ? messages[0].content : undefined;

            const response = await chatAPI.sendMessage(
                content, 
                activeSessionId || undefined, 
                currentWelcomeMsg, 
                imageUrl,
                pdfUrl
            );

            // Append assistant reply
            const assistantMsg: ChatMessage = {
                id: response.id || `assistant-${Date.now()}`,
                role: 'assistant',
                content: response.answer,
                citations: response.citations,
                generation_path: response.generation_path,
                created_at: new Date().toISOString()
            };

            const updatedMessages = get().messages.filter(m => m.id !== tempUserMessage.id).concat(tempUserMessage, assistantMsg);

            // Check if latest response has tableData (widget)
            const hasWidget = (() => {
                try {
                    if (!assistantMsg.content.trim().startsWith('{')) return false;
                    const p = JSON.parse(assistantMsg.content.trim());
                    return Boolean(p.workspace_needed ?? p.tableData?.rows?.length);
                } catch { return false; }
            })();

            set({
                messages: updatedMessages,
                activeSessionId: response.session_id,
                sending: false,
                activeStage: '',
                citationsCount: 0,
                hasWidgetResponse: hasWidget,
            });

            // Refresh sessions list
            await get().fetchSessions();

            // Refresh travel itineraries list
            try {
                const travelStore = useTravelStore.getState();
                await travelStore.fetchItineraries();
                if (travelStore.itineraries.length > 0) {
                    travelStore.setActiveItinerary(travelStore.itineraries[0]);
                }
            } catch (travelErr) {
                console.error('Failed to sync travel itineraries on chat response:', travelErr);
            }

            return response.session_id;
        } catch (e) {
            console.error('Failed to send message:', e);
            set({ sending: false, activeStage: '', citationsCount: 0 });
            return null;
        }
    },

    deleteSession: async (sessionId: string) => {
        try {
            await chatAPI.deleteSession(sessionId);
            const { sessions, activeSessionId } = get();
            const updated = sessions.filter(s => s.id !== sessionId);
            set({ sessions: updated });
            
            if (activeSessionId === sessionId) {
                get().createNewChat();
            }
        } catch (e) {
            console.error('Failed to delete session:', e);
        }
    },

    createNewChat: () => {
        set({
            messages: [getWelcomeMessage()],
            activeSessionId: null,
            sending: false,
            activeStage: '',
            citationsCount: 0,
            hasWidgetResponse: false,
        });
    },

    setIsRecording: (recording: boolean) => set({ isRecording: recording }),
    setAudioBlob: (blob: Blob | null) => set({ audioBlob: blob }),

    sendVoiceMessage: async (audioBlob: Blob) => {
        set({ sending: true, activeStage: 'Uploading voice message to storage...' });
        try {
            // Upload to Cloudflare R2
            const uploadRes = await chatAPI.uploadFile(audioBlob, 'voice_message.webm');
            const audioUrl = uploadRes.url;

            const { activeSessionId, messages } = get();

            const voiceMessage: ChatMessage = {
                id: `voice-${Date.now()}`,
                role: 'user',
                content: '[Voice Message]',
                audioUrl,
                created_at: new Date().toISOString()
            };

            set(state => ({
                messages: [...state.messages, voiceMessage],
                sending: true,
                activeStage: 'Processing voice input...'
            }));

            // Send voice to assistant chat
            const response = await chatAPI.sendMessage(
                '[Voice Message]', 
                activeSessionId || undefined, 
                undefined,
                undefined,
                undefined,
                audioUrl
            );

            // Append assistant reply
            const assistantMsg: ChatMessage = {
                id: response.id || `assistant-${Date.now()}`,
                role: 'assistant',
                content: response.answer,
                citations: response.citations,
                generation_path: response.generation_path,
                created_at: new Date().toISOString()
            };

            const updatedMessages = get().messages.filter(m => m.id !== voiceMessage.id).concat(voiceMessage, assistantMsg);

            set({
                messages: updatedMessages,
                activeSessionId: response.session_id,
                sending: false,
                activeStage: '',
                citationsCount: 0
            });

            // Refresh sessions list
            await get().fetchSessions();

            // Refresh travel itineraries list
            try {
                const travelStore = useTravelStore.getState();
                await travelStore.fetchItineraries();
                if (travelStore.itineraries.length > 0) {
                    travelStore.setActiveItinerary(travelStore.itineraries[0]);
                }
            } catch (travelErr) {
                console.error('Failed to sync travel itineraries:', travelErr);
            }
        } catch (e) {
            console.error('Failed to send voice message:', e);
            set({ sending: false, activeStage: '', citationsCount: 0 });
        }
    }
}));
