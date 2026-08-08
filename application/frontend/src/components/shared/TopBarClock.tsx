import React, { useState, useEffect } from 'react'

export const TopBarClock: React.FC = () => {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const interval = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="text-xs font-mono text-slate-500">
            {time.toLocaleTimeString()}
        </div>
    );
};

export default TopBarClock;
