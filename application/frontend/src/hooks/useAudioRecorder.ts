import { useRef, useCallback, useState } from 'react';
import { useChatStore } from '@/stores/chatStore';

/**
 * Returns a human-readable error string from a getUserMedia / MediaRecorder failure.
 * We distinguish the most common failure modes so the UI can give actionable guidance.
 */
function describeError(err: unknown): string {
    // Browsers block getUserMedia entirely on non-secure origins (HTTP + non-localhost)
    if (!window.isSecureContext) {
        return 'Voice recording requires a secure connection (HTTPS). Please contact your administrator.';
    }

    // getUserMedia is not available at all (very old browser, sandboxed iframe, etc.)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return 'Your browser does not support microphone access. Try Chrome, Edge, or Firefox.';
    }

    if (err instanceof DOMException) {
        switch (err.name) {
            // User explicitly denied the permission prompt
            case 'NotAllowedError':
            case 'PermissionDeniedError':
                return 'Microphone permission was denied. Click the 🔒 icon in your browser address bar and allow the microphone, then try again.';

            // No microphone device found on the system
            case 'NotFoundError':
            case 'DevicesNotFoundError':
                return 'No microphone was found. Please connect a microphone and try again.';

            // The microphone is already used exclusively by another app
            case 'NotReadableError':
            case 'TrackStartError':
                return 'Microphone is in use by another application. Please close it and try again.';

            // Browser security policy (e.g. Permissions-Policy header) blocks the API
            case 'SecurityError':
                return 'Microphone access is blocked by a security policy. Please use HTTPS or contact your administrator.';

            // Constraints not satisfiable (shouldn't happen with our basic audio: true)
            case 'OverconstrainedError':
            case 'ConstraintNotSatisfiedError':
                return 'Microphone constraints could not be satisfied. Please try a different device.';

            default:
                return `Microphone error: ${err.message || err.name}`;
        }
    }

    if (err instanceof Error) {
        return `Unexpected error: ${err.message}`;
    }

    return 'An unknown error occurred while accessing the microphone.';
}

export function useAudioRecorder() {
    const { isRecording, setIsRecording, setAudioBlob, sendVoiceMessage } = useChatStore();
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const streamRef = useRef<MediaStream | null>(null);

    // Surface errors to the UI instead of using alert()
    const [micError, setMicError] = useState<string | null>(null);

    const startRecording = useCallback(async () => {
        // Clear any previous error on a fresh attempt
        setMicError(null);

        // Guard: API must exist
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
            setMicError(describeError(null));
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            // Select best supported mime type
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : MediaRecorder.isTypeSupported('audio/webm')
                    ? 'audio/webm'
                    : MediaRecorder.isTypeSupported('audio/mp4')
                        ? 'audio/mp4'
                        : undefined;

            const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const resolvedMime = mediaRecorder.mimeType || mimeType || 'audio/webm';
                const blob = new Blob(chunksRef.current, { type: resolvedMime });
                setAudioBlob(blob);
                console.log('[useAudioRecorder] Stopped. Blob size:', blob.size, 'mime:', resolvedMime);

                if ((mediaRecorder as MediaRecorder & { _shouldSend?: boolean })._shouldSend) {
                    sendVoiceMessage(blob);
                }

                // Release microphone stream
                if (streamRef.current) {
                    streamRef.current.getTracks().forEach(track => track.stop());
                    streamRef.current = null;
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
            setAudioBlob(null);
            console.log('[useAudioRecorder] Recording started.');

        } catch (err) {
            console.error('[useAudioRecorder] Failed to start:', err);
            setMicError(describeError(err));
        }
    }, [setIsRecording, setAudioBlob, sendVoiceMessage]);

    const stopRecording = useCallback((shouldSend = false) => {
        const recorder = mediaRecorderRef.current;
        if (recorder && recorder.state !== 'inactive') {
            (recorder as MediaRecorder & { _shouldSend?: boolean })._shouldSend = shouldSend;
            recorder.stop();
            setIsRecording(false);
        }
    }, [setIsRecording]);

    const toggleRecording = useCallback(async () => {
        if (isRecording) {
            stopRecording(false);
        } else {
            await startRecording();
        }
    }, [isRecording, startRecording, stopRecording]);

    const clearMicError = useCallback(() => setMicError(null), []);

    return {
        isRecording,
        micError,
        clearMicError,
        startRecording,
        stopRecording,
        toggleRecording,
    };
}
