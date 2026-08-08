import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Mic } from 'lucide-react';

interface HumanAudioMessageProps {
    audioUrl: string;
    time: string;
}

export default function HumanAudioMessage({ audioUrl, time }: HumanAudioMessageProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        const onMeta  = () => setDuration(audio.duration || 0);
        const onTime  = () => setCurrentTime(audio.currentTime || 0);
        const onEnded = () => { setIsPlaying(false); setCurrentTime(0); };

        audio.addEventListener('loadedmetadata', onMeta);
        audio.addEventListener('timeupdate', onTime);
        audio.addEventListener('ended', onEnded);
        audio.load();

        return () => {
            audio.pause();
            audio.removeEventListener('loadedmetadata', onMeta);
            audio.removeEventListener('timeupdate', onTime);
            audio.removeEventListener('ended', onEnded);
        };
    }, [audioUrl]);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play().catch(err => console.error('Play failed:', err));
            setIsPlaying(true);
        }
    };

    const seek = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!audioRef.current || duration === 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const t = ((e.clientX - rect.left) / rect.width) * duration;
        audioRef.current.currentTime = t;
        setCurrentTime(t);
    };

    const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

    // Static decorative waveform bar heights
    const bars = [3, 6, 10, 7, 13, 9, 5, 12, 8, 4, 11, 7, 6, 10, 4];

    return (
        <div className="flex flex-col items-end w-fit max-w-full self-end">
            {/* Outer bubble */}
            <div
                className="relative rounded-2xl rounded-tr-sm overflow-hidden shadow-md"
                style={{
                    background: 'linear-gradient(135deg, #1a3c5e 0%, #113F67 60%, #0e3255 100%)',
                    minWidth: '260px',
                    maxWidth: '300px',
                }}
            >
                {/* Subtle noise texture overlay */}
                <div
                    className="absolute inset-0 pointer-events-none opacity-[0.04]"
                    style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
                        backgroundSize: '120px',
                    }}
                />

                <div className="relative p-4 flex items-center gap-3.5">
                    {/* Mic badge */}
                    <div className="relative shrink-0">
                        {/* Pulsing ring when playing */}
                        {isPlaying && (
                            <span className="absolute inset-0 rounded-full bg-white/20 animate-ping" />
                        )}
                        <button
                            type="button"
                            onClick={togglePlay}
                            className="relative h-11 w-11 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 border border-white/20 flex items-center justify-center transition-all cursor-pointer shrink-0"
                            title={isPlaying ? 'Pause' : 'Play'}
                        >
                            {isPlaying
                                ? <Pause size={15} fill="white" className="text-white" />
                                : <Play  size={15} fill="white" className="text-white ml-0.5" />
                            }
                        </button>
                    </div>

                    {/* Waveform + scrubber */}
                    <div className="flex-1 space-y-2.5 min-w-0">
                        {/* Static decorative waveform bars with playback fill */}
                        <div
                            className="relative flex items-center gap-[3px] h-8 cursor-pointer select-none"
                            onClick={seek}
                            title="Seek"
                        >
                            {bars.map((h, i) => {
                                const barPct = (i / (bars.length - 1)) * 100;
                                const played  = barPct <= pct;
                                return (
                                    <div
                                        key={i}
                                        className="rounded-full transition-colors duration-150 flex-1"
                                        style={{
                                            height: `${h}px`,
                                            background: played
                                                ? 'rgba(255,255,255,0.95)'
                                                : 'rgba(255,255,255,0.28)',
                                        }}
                                    />
                                );
                            })}
                        </div>

                        {/* Time row */}
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] text-white/60 font-mono tabular-nums">
                                {fmt(currentTime)}
                            </span>
                            <div className="flex items-center gap-1">
                                <Mic size={9} className="text-white/40" />
                                <span className="text-[9px] text-white/40 font-semibold tracking-wider uppercase">
                                    Voice
                                </span>
                            </div>
                            <span className="text-[10px] text-white/60 font-mono tabular-nums">
                                {duration > 0 ? fmt(duration) : '0:00'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Bottom shimmer line */}
                <div
                    className="absolute bottom-0 inset-x-0 h-[2px] opacity-30 pointer-events-none"
                    style={{
                        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)',
                    }}
                />
            </div>

            {/* Timestamp */}
            <span className="text-[10px] text-slate-400 mt-1 pr-1 font-medium">{time}</span>
        </div>
    );
}
