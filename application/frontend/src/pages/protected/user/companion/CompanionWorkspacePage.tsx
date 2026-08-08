import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, PanelLeftClose } from 'lucide-react';
import { motion } from 'framer-motion';
import UserMessage from '@/components/companion/UserMessage';
import AgentMessage from '@/components/companion/AgentMessage';
import ChatInputDock from '@/components/companion/ChatInputDock';
import HumanAudioMessage from '@/components/companion/HumanAudioMessage';
import ConversationHistoryModal from '@/components/companion/ConversationHistoryModal';
import WidgetPanel from './widgets/WidgetPanel';
import { AgentOrchestrationPanel } from './widgets/AgentOrchestrationPanel';
import { useChatStore } from '@/stores/chatStore';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';

export default function CompanionWorkspacePage() {
    const { chatId } = useParams<{ chatId?: string }>();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const {
        sessions,
        messages,
        loading,
        sending,
        activeStage,
        citationsCount,
        fetchSessions,
        loadSession,
        sendMessage,
        createNewChat,
    } = useChatStore();

    const [inputText, setInputText] = useState('');

    useEffect(() => {
        const query = searchParams.get('q');
        if (query) {
            setInputText(query);
            searchParams.delete('q');
            setSearchParams(searchParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);
    const [historyDropdownOpen, setHistoryDropdownOpen] = useState(false);
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const { isRecording, micError, clearMicError, toggleRecording, stopRecording } = useAudioRecorder();

    // Sync session list on mount
    useEffect(() => { fetchSessions(); }, [fetchSessions]);

    // Load session when chatId changes
    useEffect(() => {
        if (chatId) {
            loadSession(chatId);
        } else {
            createNewChat();
        }
    }, [chatId, loadSession, createNewChat]);

    const activeTitle = sessions.find(s => s.id === chatId)?.title || 'Trip Workspace';

    const handleSendMessage = async (query: string, imageUrl?: string) => {
        if (sending) return;
        setInputText('');
        const targetSessionId = await sendMessage(query, imageUrl);
        // Stay in workspace — no navigation on subsequent messages
        if (targetSessionId && !chatId) {
            navigate(`/companion/workspace/${targetSessionId}`, { replace: true });
        }
    };

    const handleCollapse = () => {
        // Explicit user action: go back to chat view for this session
        navigate(chatId ? `/companion/chat/${chatId}` : '/companion', { replace: true });
    };

    const traces = useMemo(() => {
        const assistantMsgs = messages.filter(m => m.role === 'assistant');
        if (assistantMsgs.length === 0) return [];
        const lastMsg = assistantMsgs[assistantMsgs.length - 1];
        if (lastMsg.content.trim().startsWith('{')) {
            try {
                const parsed = JSON.parse(lastMsg.content.trim());
                return parsed.agentTrace || [];
            } catch (e) {
                return [];
            }
        }
        return [];
    }, [messages]);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.995, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="h-screen w-screen flex flex-row overflow-hidden font-sans bg-slate-50"
        >
            {/* ── LEFT: Chat Panel ───────────────────────────────────────── */}
            <div className="flex flex-col h-full overflow-hidden relative bg-white border-r border-slate-200" style={{ width: '40%', minWidth: 320 }}>

                {/* Chat Panel Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 flex-shrink-0 bg-white">
                    {/* Session title + history dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setHistoryDropdownOpen(!historyDropdownOpen)}
                            className="flex items-center gap-1.5 hover:bg-slate-50 py-1.5 px-2 rounded-lg transition-colors"
                        >
                            <span className="text-xs font-extrabold text-slate-700">{activeTitle}</span>
                            <ChevronRight size={12} className="text-slate-400 rotate-90 flex-shrink-0" />
                        </button>

                        {historyDropdownOpen && (
                            <>
                                <div className="fixed inset-0 z-40" onClick={() => setHistoryDropdownOpen(false)} />
                                <div className="absolute top-full left-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden">
                                    <div className="p-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">History</span>
                                        <button
                                            onClick={() => { createNewChat(); navigate('/companion'); setHistoryDropdownOpen(false); }}
                                            className="text-[10px] font-bold text-blue-600 hover:text-blue-700"
                                        >
                                            New Chat +
                                        </button>
                                    </div>
                                    <div className="py-1 max-h-64 overflow-y-auto custom-scrollbar divide-y divide-slate-50">
                                        {sessions.slice(0, 5).map(s => (
                                            <button
                                                key={s.id}
                                                onClick={() => { navigate(`/companion/workspace/${s.id}`); setHistoryDropdownOpen(false); }}
                                                className={`w-full text-left py-2.5 px-4 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center justify-between ${chatId === s.id ? 'text-blue-600' : 'text-slate-600'}`}
                                            >
                                                <span>{s.title || `Session (${s.id.slice(0, 6)})`}</span>
                                                <ChevronRight size={12} className="opacity-40" />
                                            </button>
                                        ))}
                                        {sessions.length > 5 && (
                                            <button
                                                onClick={() => { setHistoryModalOpen(true); setHistoryDropdownOpen(false); }}
                                                className="w-full text-left py-2.5 px-4 text-xs font-bold text-blue-600 hover:bg-slate-50 transition-colors"
                                            >
                                                View all ({sessions.length}) →
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Collapse button */}
                    <button
                        onClick={handleCollapse}
                        title="Collapse to chat view"
                        className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-600 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                    >
                        <PanelLeftClose size={13} />
                        <span>Collapse</span>
                    </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-5 pb-32 space-y-5 custom-scrollbar">
                    {messages.map((msg) => {
                        let text = msg.content;
                        let links = msg.citations?.map((cit: any) => ({
                            href: '#',
                            label: cit.title,
                            description: cit.snippet,
                        }));
                        let pdfFile: string | undefined = msg.pdfUrl || undefined;

                        if (msg.role === 'assistant' && msg.content.trim().startsWith('{')) {
                            try {
                                const parsed = JSON.parse(msg.content.trim());
                                text = parsed.text || text;
                                pdfFile = parsed.pdfFile || pdfFile;
                                if (parsed.links) links = parsed.links;
                                // tableData intentionally NOT extracted here — goes to WidgetPanel only
                            } catch { /* fallback to raw text */ }
                        }

                        return (
                            <div
                                key={msg.id}
                                className={`flex flex-col ${msg.role === 'user' ? 'items-end self-end ml-auto max-w-[80%] w-fit' : 'items-start self-start mr-auto max-w-[80%] w-fit'}`}
                            >
                                {msg.role === 'user' ? (
                                    msg.audioUrl ? (
                                        <HumanAudioMessage audioUrl={msg.audioUrl} time="" />
                                    ) : (
                                        <UserMessage
                                            text={text}
                                            time=""
                                            imageUrl={msg.imageUrl}
                                            pdfUrl={msg.pdfUrl}
                                        />
                                    )
                                ) : (
                                    <AgentMessage
                                        id={msg.id}
                                        text={text}
                                        pdfFile={pdfFile}
                                        links={links}
                                    />
                                )}
                            </div>
                        );
                    })}

                    {/* Sending indicator */}
                    {sending && (
                        <div className="flex flex-col items-start self-start mr-auto max-w-[80%] w-fit">
                            {activeStage && (
                                <div className="mb-2 px-3 py-2 bg-blue-50/60 border border-blue-100 rounded-xl text-[11px] font-bold text-slate-600 flex items-center gap-2 animate-pulse">
                                    <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-ping flex-shrink-0" />
                                    <span>{activeStage}</span>
                                    {citationsCount > 0 && (
                                        <span className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">
                                            {citationsCount} sources
                                        </span>
                                    )}
                                </div>
                            )}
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

                {/* Input Dock */}
                <ChatInputDock
                    parent="workspace"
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

            {/* ── MIDDLE: Agent Orchestration Panel ───────────────────────── */}
            <div className="h-full overflow-hidden border-r border-slate-200" style={{ width: '30%', minWidth: 260 }}>
                <AgentOrchestrationPanel traces={traces} busy={sending} />
            </div>

            {/* ── RIGHT: Widget Dashboard / Planner Experience ────────────── */}
            <div className="h-full overflow-hidden" style={{ width: '30%', minWidth: 260 }}>
                <WidgetPanel />
            </div>

            {/* History Modal */}
            {historyModalOpen && (
                <ConversationHistoryModal
                    histories={sessions.map(s => ({ id: s.id, title: s.title || `Session (${s.id.slice(0, 6)})` }))}
                    onClose={() => setHistoryModalOpen(false)}
                    onSelect={(title) => {
                        const found = sessions.find(s => s.title === title || s.id === title);
                        navigate(found ? `/companion/workspace/${found.id}` : '/companion');
                    }}
                />
            )}
        </motion.div>
    );
}
