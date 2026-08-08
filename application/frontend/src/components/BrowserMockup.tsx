import React from 'react'

interface BrowserMockupProps {
    activeScenario: string;
    view?: string;
}

const BrowserMockup: React.FC<BrowserMockupProps> = ({ activeScenario, view }) => {
    return (
        <div className="w-full h-full bg-slate-50 border border-slate-200 rounded-md overflow-hidden flex flex-col">
            <div className="h-10 bg-slate-100 border-b border-slate-200 px-4 flex items-center gap-2">
                <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-md bg-red-400" />
                    <div className="w-3 h-3 rounded-md bg-amber-400" />
                    <div className="w-3 h-3 rounded-md bg-emerald-400" />
                </div>
                <div className="flex-1 max-w-md mx-auto bg-white rounded px-3 py-1 text-xs font-mono text-slate-600 border border-slate-200 flex items-center justify-between shadow-xs">
                    <span>https://assessment.platform.io/test-session</span>
                    <span className="text-[10px] text-brand-600 font-semibold">SECURE</span>
                </div>
            </div>
            <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-white">
                <div className="text-2xl font-bold text-slate-900 mb-2">Technical Assessment Platform</div>
                <div className="text-sm font-mono text-brand-600 mb-4 font-semibold">Scenario: {activeScenario} | View: {view || 'your'}</div>
                <p className="text-xs text-slate-500 max-w-lg">
                    Simulated browser assessment viewport. In proctor mode, the Tripo HUD is completely invisible to screen capturing engines.
                </p>
            </div>
        </div>
    )
}

export default BrowserMockup
