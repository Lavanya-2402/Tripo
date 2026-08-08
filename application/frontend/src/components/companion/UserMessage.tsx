import React from 'react';
import { FileText, Download } from 'lucide-react';

interface UserMessageProps {
    text: string;
    time: string;
    imageUrl?: string;
    pdfUrl?: string;
}

export default function UserMessage({ text, time, imageUrl, pdfUrl }: UserMessageProps) {
    return (
        <div className="flex flex-col items-end max-w-full w-fit self-end">
            <div className="rounded-2xl rounded-tr-sm bg-brand-500 text-white font-medium p-4 shadow-sm text-sm leading-relaxed text-left w-fit max-w-xs sm:max-w-md space-y-3">
                {imageUrl && (
                    <div className="rounded-xl overflow-hidden border border-white/10 max-h-48">
                        <img 
                            src={imageUrl} 
                            alt="Uploaded attachment" 
                            className="object-cover w-full h-full hover:scale-105 transition-transform duration-250"
                        />
                    </div>
                )}
                
                {pdfUrl && (
                    <a 
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 bg-white/10 hover:bg-white/20 active:scale-[0.98] border border-white/15 rounded-xl py-2.5 px-4 text-xs font-bold text-white transition-all cursor-pointer"
                    >
                        <FileText size={15} className="text-white shrink-0" />
                        <span className="truncate flex-1">{pdfUrl.split('/').pop() || 'document.pdf'}</span>
                        <Download size={13} className="text-white/60 shrink-0" />
                    </a>
                )}

                {text && text !== '[Voice Message]' && (
                    <p className="whitespace-pre-wrap break-words">{text}</p>
                )}
            </div>
            <span className="text-[10px] text-slate-400 mt-1 px-1 font-medium">{time}</span>
        </div>
    );
}
