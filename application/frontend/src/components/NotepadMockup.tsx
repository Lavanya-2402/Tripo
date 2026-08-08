import React from 'react'

interface NotepadMockupProps {
    interviewHudCompleted?: boolean;
    scrollProgress?: number;
}

const NotepadMockup: React.FC<NotepadMockupProps> = () => {
    return (
        <div className="w-full h-full bg-white border border-slate-200 rounded-md p-6 font-mono text-xs text-slate-700 flex flex-col shadow-sm">
            <div className="border-b border-slate-100 pb-2 mb-4 text-slate-400 font-bold">
                [LIVE_TRANSCRIPT_LOGS.txt]
            </div>
            <div className="flex-1 space-y-2 text-slate-600">
                <div>[00:01.2] Interviewer: "Can you explain how WASAPI loopback captures audio without virtual devices?"</div>
                <div className="text-brand-600 font-semibold">[00:02.1] Tripo AI: "WASAPI operates directly on the IMMDevice endpoint in shared mode..."</div>
            </div>
        </div>
    )
}

export default NotepadMockup
