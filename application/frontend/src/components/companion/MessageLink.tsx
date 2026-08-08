import React from 'react';
import { ExternalLink } from 'lucide-react';

interface MessageLinkProps {
    href: string;
    label: string;
    description?: string;
}

export default function MessageLink({ href, label, description }: MessageLinkProps) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-start gap-2.5 bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 rounded-md px-3 py-2 transition-all duration-150 no-underline w-full"
        >
            {/* Icon box */}
            <div className="mt-0.5 h-6 w-6 rounded-md bg-white border border-slate-200 group-hover:border-brand-200 group-hover:bg-brand-50 flex items-center justify-center shrink-0 transition-colors duration-150">
                <ExternalLink size={12} className="text-slate-400 group-hover:text-brand-500 transition-colors duration-150" />
            </div>

            {/* Text */}
            <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-700 group-hover:text-brand-700 truncate leading-tight transition-colors duration-150">
                    {label}
                </p>
                {description && (
                    <p className="text-[10px] text-slate-400 group-hover:text-brand-400 truncate leading-relaxed mt-0.5 transition-colors duration-150">
                        {description}
                    </p>
                )}
                <p className="text-[10px] text-slate-350 group-hover:text-brand-400 truncate mt-0.5 font-medium transition-colors duration-150">
                    {href}
                </p>
            </div>
        </a>
    );
}
