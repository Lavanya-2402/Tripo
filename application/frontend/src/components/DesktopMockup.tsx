import React from 'react'

interface DesktopMockupProps {
    notepadOpacity: number;
}

const DesktopMockup: React.FC<DesktopMockupProps> = () => {
    return (
        <div className="w-full h-full bg-slate-100 border border-slate-200 rounded-md p-6 flex flex-col justify-between">
            <div className="flex justify-between items-center text-xs font-mono text-slate-500 font-semibold">
                <span>Tripo Desktop OS v1.2</span>
                <span>System Health: 100%</span>
            </div>
            <div className="text-center">
                <div className="text-xs text-slate-400 font-mono">DESKTOP_ENVIRONMENT_ACTIVE</div>
            </div>
        </div>
    )
}

export default DesktopMockup
