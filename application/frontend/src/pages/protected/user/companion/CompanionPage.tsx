import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import UserMessage from '@/components/companion/UserMessage';
import AgentMessage from '@/components/companion/AgentMessage';
import ChatInputDock from '@/components/companion/ChatInputDock';
import ItineraryPanel from '@/components/companion/ItineraryPanel';
import HumanAudioMessage from '@/components/companion/HumanAudioMessage';
import { useChatStore } from '@/stores/chatStore';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';

export default function CompanionPage() {
    const { chatId } = useParams<{ chatId?: string }>();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { messages, loading, sending, hasWidgetResponse, loadSession, createNewChat, sendMessage } = useChatStore();
    const [inputText, setInputText] = useState('');

    useEffect(() => {
        const query = searchParams.get('q');
        if (query) {
            setInputText(query);
            searchParams.delete('q');
            setSearchParams(searchParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);
    const { isRecording, micError, clearMicError, toggleRecording, stopRecording } = useAudioRecorder();

    // Horizontal split resizing states
    const containerRef = useRef<HTMLDivElement>(null);
    const [splitPercent, setSplitPercent] = useState(50);
    const [isDragging, setIsDragging] = useState(false);

    // Sync state when chatId route parameter changes
    useEffect(() => {
        if (chatId) {
            loadSession(chatId);
        } else {
            createNewChat();
        }
    }, [chatId, loadSession, createNewChat]);

    // Redirect to workspace if the loaded conversation or last message needs it
    useEffect(() => {
        if (hasWidgetResponse && chatId) {
            navigate(`/companion/workspace/${chatId}`, { replace: true });
        }
    }, [hasWidgetResponse, chatId, navigate]);

    // Drag Resizer Event Handlers
    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e: MouseEvent) => {
            if (!containerRef.current) return;
            const containerRect = containerRef.current.getBoundingClientRect();
            const relativeX = e.clientX - containerRect.left;
            const newPercent = (relativeX / containerRect.width) * 100;
            const clamped = Math.max(40, Math.min(60, newPercent));
            setSplitPercent(clamped);
        };

        const handleMouseUp = () => setIsDragging(false);

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleSendMessage = async (query: string, imageUrl?: string) => {
        if (sending) return;

        setInputText('');

        const targetSessionId = await sendMessage(query, imageUrl);

        // After message lands, check if response has a widget
        const { hasWidgetResponse: hasWidget } = useChatStore.getState();

        if (hasWidget && targetSessionId) {
            // Auto-upgrade to workspace (replace so back button doesn't loop)
            navigate(`/companion/workspace/${targetSessionId}`, { replace: true });
        } else if (targetSessionId && !chatId) {
            navigate(`/companion/chat/${targetSessionId}`);
        }
    };

    const handleClearChat = () => {
        createNewChat();
        navigate('/companion');
    };

    return (
        <motion.div 
            ref={containerRef}
            initial={{ opacity: 0, scale: 0.992, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`h-[calc(100vh-4rem)] flex flex-row overflow-hidden font-sans relative bg-slate-50 w-full ${isDragging ? 'select-none' : ''}`}
        >
            {/* Left Side: Chat Workspace */}
            <div 
                className="flex flex-col h-full overflow-hidden relative w-full"
            >
                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-6 pb-32 space-y-6 custom-scrollbar w-full mx-auto">
                    {messages.map((msg) => {
                        let text = msg.content;
                        let tableData = undefined;
                        let links = msg.citations?.map((cit: any) => ({
                            href: '#',
                            label: cit.title,
                            description: cit.snippet
                        }));
                        let pdfFile = msg.pdfUrl || undefined;
                        let widgets = undefined;

                        if (msg.role === 'assistant' && msg.content.trim().startsWith('{')) {
                            try {
                                const parsed = JSON.parse(msg.content.trim());
                                text = parsed.text || text;
                                tableData = parsed.tableData;
                                pdfFile = parsed.pdfFile || pdfFile;
                                widgets = parsed.widgets;
                                if (parsed.links) {
                                    links = parsed.links;
                                }
                            } catch (e) {
                                // Fallback to raw content if parse fails
                            }
                        }

                        return (
                            <div 
                                key={msg.id}
                                className={`flex flex-col ${msg.role === 'user' ? 'items-end self-end ml-auto max-w-[75%] w-fit' : 'items-start self-start mr-auto max-w-[75%] w-fit'}`}
                            >
                                {msg.role === 'user' ? (
                                    msg.audioUrl ? (
                                        <HumanAudioMessage 
                                            audioUrl={msg.audioUrl} 
                                            time={msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} 
                                        />
                                    ) : (
                                        <UserMessage 
                                            text={text} 
                                            time={msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} 
                                            imageUrl={msg.imageUrl}
                                            pdfUrl={msg.pdfUrl}
                                        />
                                    )
                                ) : (
                                    <AgentMessage 
                                        id={msg.id}
                                        text={text}
                                        tableData={tableData}
                                        pdfFile={pdfFile}
                                        links={links}
                                        widgets={widgets}
                                    />
                                )}
                            </div>
                        );
                    })}
                    {sending && (
                        <div className="flex flex-col items-start self-start mr-auto max-w-[75%] w-fit">
                            <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-none p-4 shadow-xs">
                                <div className="flex items-center gap-1.5 py-1.5 px-2">
                                    <span className="h-2 w-2 rounded-full bg-slate-400 jumping-dot-1" />
                                    <span className="h-2 w-2 rounded-full bg-slate-400 jumping-dot-2" />
                                    <span className="h-2 w-2 rounded-full bg-slate-400 jumping-dot-3" />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Bottom Dock Input Component */}
                <ChatInputDock 
                    inputText={inputText}
                    setInputText={setInputText}
                    onSendMessage={handleSendMessage}
                    recording={isRecording}
                    onVoiceToggle={toggleRecording}
                    onStopAndSendVoice={() => stopRecording(true)}
                    micError={micError}
                    onClearMicError={clearMicError}
                />
            </div>
        </motion.div>
    );
}
