import React from 'react';

interface SectionHeaderProps {
    title: string;
    action?: React.ReactNode;
    className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, action, className = '' }) => {
    return (
        <div className={`flex items-center gap-4 w-full ${className}`}>
            <h3 className="font-semibold text-slate-900 text-sm tracking-tight shrink-0">
                {title}
            </h3>
            <div className="flex-grow border-t border-slate-200" />
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
};
