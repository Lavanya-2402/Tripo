// ChatInputDock.tsx
import React, { useRef, useState } from 'react';
import { Mic, Send, Paperclip, Square, AlertCircle, X, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { chatAPI } from '@/services/api/user/chat.api';

interface ChatInputDockProps {
    parent?: string;
    inputText: string;
    setInputText: (text: string) => void;
    onSendMessage: (text: string, imageUrl?: string) => void;
    recording?: boolean;
    onVoiceToggle?: () => void;
    onStopAndSendVoice?: () => void;
    micError?: string | null;
    onClearMicError?: () => void;
}

export default function ChatInputDock({
    parent,
    inputText,
    setInputText,
    onSendMessage,
    recording = false,
    onVoiceToggle,
    onStopAndSendVoice,
    micError,
    onClearMicError
}: ChatInputDockProps) {
    const isInputEmpty = !inputText.trim();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [imageUrl, setImageUrl] = useState<string>('');
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const handlePaperclipClick = () => {
        if (uploading) return;
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setUploadError(null);
        try {
            const result = await chatAPI.uploadFile(file, file.name);
            setImageUrl(result.url);
        } catch (err: any) {
            console.error('File upload failed:', err);
            setUploadError(err.message || 'Failed to upload photo to storage.');
        } finally {
            setUploading(false);
            // Clear input value so same file can be reselected
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const triggerSend = () => {
        if (uploading) return;
        onSendMessage(inputText, imageUrl || undefined);
        setImageUrl('');
    };

    return (
        <div className={`${parent === 'workspace' ? 'p-4 ' : 'absolute inset-x-0 bottom-4 p-4'} bg-white z-50 border-t border-gray-200`}>
            {/* Inject self-contained keyframe styles for the voice waveform */}
            <style>{`
                @keyframes wave-scale {
                    0%, 100% { transform: scaleY(0.2); }
                    50% { transform: scaleY(1.0); }
                }
                .animate-wave-bar {
                    animation: wave-scale 1.2s ease-in-out infinite;
                    transform-origin: center;
                }
            `}</style>

            <div className="w-full mx-auto space-y-3">
                {/* File picker hidden input */}
                <input 
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                />

                {/* Inline upload error banner */}
                {uploadError && (
                    <div className="flex items-start gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-md">
                        <AlertCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
                        <span className="text-xs text-red-700 leading-snug flex-1">{uploadError}</span>
                        <button
                            type="button"
                            onClick={() => setUploadError(null)}
                            className="text-red-400 hover:text-red-600 transition-colors shrink-0"
                        >
                            <X size={13} />
                        </button>
                    </div>
                )}

                {/* Inline mic error banner */}
                {micError && (
                    <div className="flex items-start gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-md">
                        <AlertCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
                        <span className="text-xs text-red-700 leading-snug flex-1">{micError}</span>
                        <button
                            type="button"
                            onClick={onClearMicError}
                            className="text-red-400 hover:text-red-600 transition-colors shrink-0"
                        >
                            <X size={13} />
                        </button>
                    </div>
                )}

                {/* Image upload preview thumbnail */}
                {imageUrl && (
                    <div className="flex items-center gap-2.5 p-2 border border-slate-100 rounded-lg bg-slate-50/50 w-fit relative group">
                        <img 
                            src={imageUrl} 
                            alt="Attachment Preview" 
                            className="w-14 h-14 rounded-md object-cover border border-slate-200 shadow-sm"
                        />
                        <div className="text-[10px] text-slate-500 font-semibold max-w-[120px] truncate pr-4">
                            Photo Attachment
                        </div>
                        <button
                            type="button"
                            onClick={() => setImageUrl('')}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm"
                        >
                            <X size={11} />
                        </button>
                    </div>
                )}

                {/* Uploading status indicator */}
                {uploading && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 select-none animate-pulse">
                        <Loader2 size={13} className="animate-spin text-brand-500" />
                        <span>Uploading photo to storage...</span>
                    </div>
                )}

                <div className="flex gap-3 items-center">
                    {/* Left Button: Attachments (when idle) OR Stop/Cancel (when recording) */}
                    {recording ? (
                        <button
                            type="button"
                            onClick={onVoiceToggle}
                            className="h-11 w-11 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-md flex items-center justify-center transition-all shrink-0 cursor-pointer select-none"
                            title="Stop recording"
                        >
                            <Square size={16} fill="currentColor" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handlePaperclipClick}
                            className={`h-11 w-11 bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 rounded-md flex items-center justify-center transition-all shrink-0 cursor-pointer select-none ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            title="Attach Photo"
                            disabled={uploading}
                        >
                            <Paperclip size={18} />
                        </button>
                    )}

                    {/* Middle: Input box (when idle) OR Waveform visualization (when recording) */}
                    {recording ? (
                        <div className="h-11 flex-1 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-center gap-3 px-4 overflow-hidden select-none">
                            <span className="text-xs text-red-500 font-bold animate-pulse tracking-wide uppercase">Recording Voice...</span>
                            <div className="flex items-center gap-1 h-5">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((bar) => {
                                    const delays = [0.1, 0.4, 0.2, 0.6, 0.3, 0.5, 0.1, 0.4, 0.2, 0.6, 0.3, 0.5, 0.2, 0.4, 0.1];
                                    const delay = delays[bar % delays.length];
                                    return (
                                        <div
                                            key={bar}
                                            className="w-1 bg-red-500 rounded-full animate-wave-bar"
                                            style={{
                                                height: '100%',
                                                animationDelay: `${delay}s`,
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 min-w-0">
                            <Input
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                placeholder={uploading ? "Uploading attachment..." : "Start typing..."}
                                onKeyDown={(e) => e.key === 'Enter' && triggerSend()}
                                className="w-full bg-white text-slate-900 border-slate-250 rounded-md transition-colors"
                                disabled={uploading}
                            />
                        </div>
                    )}

                    {/* Right Button: Send Recording (when recording) OR Mic (when idle & empty) OR Send Message (when idle & typing) */}
                    {recording ? (
                        <button
                            type="button"
                            onClick={onStopAndSendVoice}
                            className="h-11 w-11 bg-brand-500 hover:bg-brand-600 text-white rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer border-none"
                            title="Send recording"
                        >
                            <Send size={15} className="rotate-45 -translate-x-0.5 -translate-y-0.5" />
                        </button>
                    ) : (isInputEmpty && !imageUrl) ? (
                        <button
                            type="button"
                            onClick={onVoiceToggle}
                            className="h-11 w-11 bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 rounded-md flex items-center justify-center transition-all shrink-0 cursor-pointer select-none"
                            title="Use voice input"
                        >
                            <Mic size={18} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={triggerSend}
                            className={`h-11 w-11 bg-brand-500 hover:bg-brand-600 text-white rounded-md flex items-center justify-center transition-colors shrink-0 cursor-pointer border-none ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            title="Send message"
                            disabled={uploading}
                        >
                            <Send size={15} className="rotate-45 -translate-x-0.5 -translate-y-0.5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
