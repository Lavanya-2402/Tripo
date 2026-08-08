import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2 } from 'lucide-react';

interface HumanVoiceMessageProps {
    audioUrl: string;
    time: string;
}

export default function HumanVoiceMessage({ audioUrl, time }: HumanVoiceMessageProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        const handleLoadedMetadata = () => {
            setDuration(audio.duration || 0);
        };

        const handleTimeUpdate = () => {
            setCurrentTime(audio.currentTime || 0);
        };

        const handleEnded = () => {
            setIsPlaying(false);
            setCurrentTime(0);
        };

        audio.addEventListener('loadedmetadata', handleLoadedMetadata);
        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('ended', handleEnded);

        // Preload metadata
        audio.load();

        return () => {
            audio.pause();
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('ended', handleEnded);
        };
    }, [audioUrl]);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play().catch(err => console.error("Play failed:", err));
            setIsPlaying(true);
        }
    };

    const formatTime = (secs: number) => {
        const minutes = Math.floor(secs / 60);
        const seconds = Math.floor(secs % 60);
        return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };

    const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

    return (
        <div className="flex flex-col items-end max-w-full w-fit self-end">
            <div className="rounded-md rounded-tr-none bg-brand-500 text-white font-medium px-5 py-3 shadow-xs text-sm leading-relaxed text-left w-[260px] max-w-full flex items-center gap-3">
                {/* Play/Pause Button */}
                <button 
                    type="button"
                    onClick={togglePlay}
                    className="h-9 w-9 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 border-none"
                    title={isPlaying ? "Pause" : "Play"}
                >
                    {isPlaying ? <Pause size={14} fill="white" /> : <Play size={14} className="ml-0.5" fill="white" />}
                </button>

                {/* Progress bar and timeline */}
                <div className="flex-1 space-y-1">
                    <div 
                        className="h-1.5 bg-white/25 rounded-full overflow-hidden relative cursor-pointer" 
                        onClick={(e) => {
                            if (!audioRef.current || duration === 0) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const clickX = e.clientX - rect.left;
                            const newTime = (clickX / rect.width) * duration;
                            audioRef.current.currentTime = newTime;
                            setCurrentTime(newTime);
                        }}
                    >
                        <div 
                            className="h-full bg-white rounded-full"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-[10px] text-white/80 font-mono">
                        <span>{formatTime(currentTime)}</span>
                        <span>{duration > 0 ? formatTime(duration) : '0:00'}</span>
                    </div>
                </div>

                {/* Audio Icon indicator */}
                <Volume2 size={15} className={`text-white/70 shrink-0 ${isPlaying ? 'animate-bounce' : ''}`} />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 px-1">{time}</span>
        </div>
    );
}
