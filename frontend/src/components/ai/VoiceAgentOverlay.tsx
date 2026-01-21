import React, { useEffect, useRef, useState } from 'react';

import { X, Mic, MicOff, PhoneOff, Activity, Volume2, Bot, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SpeechRecognitionEvent, SpeechRecognitionErrorEvent } from '@/types/voice';

interface VoiceAgentOverlayProps {
    onClose: () => void;
}

const VoiceAgentOverlay: React.FC<VoiceAgentOverlayProps> = ({ onClose }) => {
    const [isActive, setIsActive] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [status, setStatus] = useState('Initializing...');
    const [transcription, setTranscription] = useState('');
    const [response, setResponse] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);


    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognitionRef = useRef<any>(null);
    const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);

    useEffect(() => {
        // Initialize Speech Recognition
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = false; // Capture one sentence at a time for interaction
            recognition.interimResults = true;
            recognition.lang = 'en-US'; // Default to English, can be dynamic later

            recognition.onstart = () => {
                setStatus('Listening...');
                setIsActive(true);
            };

            recognition.onresult = (event: SpeechRecognitionEvent) => {
                let interimTranscript = '';
                for (let i = event.resultIndex || 0; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        setTranscription(transcript);
                        handleSendQuery(transcript);
                    } else {
                        interimTranscript += transcript;
                        setTranscription(interimTranscript);
                    }
                }
            };

            recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
                console.error("Speech Error:", event.error);
                if (event.error === 'no-speech') {
                    setStatus('No speech detected. Try again.');
                } else {
                    setStatus(`Error: ${event.error}`);
                    toast.error(`Voice Error: ${event.error}`);
                }
            };

            recognition.onend = () => {
                if (isActive && !isProcessing) {
                    // recognition.start(); // Auto-restart if needed, but risky for loops
                    setIsActive(false);
                }
            };

            recognitionRef.current = recognition;
        } else {
            setStatus("Browser doesn't support Speech Recognition.");
            toast.error("Your browser doesn't support Speech Recognition.");
        }

        return () => {
            if (recognitionRef.current) recognitionRef.current.stop();
            synthRef.current.cancel();
        };
    }, []);

    const startListening = () => {
        if (recognitionRef.current && !isProcessing) {
            try {
                recognitionRef.current.start();
                setTranscription("");
                setResponse("");
            } catch (e) {
                // Usually detected if already started
            }
        }
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            setIsActive(false);
            setStatus('Stopped');
        }
    };

    const speakResponse = (text: string, lang: string = 'en') => {
        if (!text) return;

        // Strip specialized chars/markdown from text for cleaner speech
        const cleanText = text.replace(/[*#]/g, '');

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = lang === 'telugu' ? 'te-IN' : (lang === 'hindi' ? 'hi-IN' : 'en-US');
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        // Voice selection attempt
        const voices = window.speechSynthesis.getVoices();
        const voice = voices.find(v => v.lang.includes(utterance.lang)) || voices[0];
        if (voice) utterance.voice = voice;

        utterance.onstart = () => setStatus('Speaking...');
        utterance.onend = () => {
            setStatus('Ready');
            setIsProcessing(false);
            // Optionally auto-listen again:
            // startListening();
        };

        synthRef.current.speak(utterance);
    };

    const handleSendQuery = async (text: string) => {
        setIsProcessing(true);
        setStatus('Processing...');
        recognitionRef.current.stop(); // Stop listening while processing

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'https://weak-baboons-sniff.loca.lt';
            const res = await fetch(`${API_URL}/api/ai/copilot/query`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: text,
                    district: 'Guntur', // Default context
                    state: 'Andhra Pradesh',
                    season: 'Kharif',
                    crop: 'General'
                })
            });

            const data = await res.json();
            if (data.success && data.data) {
                const aiAnswer = data.data.answer;
                const aiLang = data.data.language || 'english';
                setResponse(aiAnswer);
                speakResponse(aiAnswer, aiLang);
            } else {
                setStatus('Failed to get response.');
                setIsProcessing(false);
            }

        } catch (error) {
            console.error(error);
            setStatus('Network Error');
            setIsProcessing(false);
        }
    };

    useEffect(() => {
        // Auto-start on mount
        const timer = setTimeout(() => {
            startListening();
        }, 1000);
        return () => clearTimeout(timer);
    }, []);

    const toggleSession = () => {
        if (isActive) stopListening();
        else startListening();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
            <div className="w-full max-w-2xl bg-[#0f0f12] border border-white/10 rounded-3xl overflow-hidden flex flex-col shadow-2xl">
                {/* Header */}
                <div className="p-6 flex items-center justify-between border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center ${isActive ? 'animate-pulse' : ''}`}>
                            <Activity className="w-5 h-5 text-blue-500" />
                        </div>
                        <div>
                            <h2 className="font-bold text-white tracking-tight">Vocal Intelligence (Groq)</h2>
                            <p className="text-xs text-blue-500 font-mono uppercase tracking-widest">{status}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-500">
                        <X size={24} />
                    </button>
                </div>

                {/* Main Visual */}
                <div className="flex-1 p-12 flex flex-col items-center justify-center text-center space-y-12">
                    <div className="relative cursor-pointer" onClick={toggleSession}>
                        {isProcessing ? (
                            <div className="w-32 h-32 rounded-full border-4 border-yellow-500/20 flex items-center justify-center animate-spin">
                                <Loader2 className="w-10 h-10 text-yellow-500" />
                            </div>
                        ) : (
                            <>
                                <div className={`absolute inset-0 bg-blue-500/20 blur-3xl rounded-full scale-150 transition-all duration-500 ${isActive ? 'opacity-100 animate-pulse' : 'opacity-0'}`}></div>
                                <div className={`w-32 h-32 rounded-full border-4 border-white/5 flex items-center justify-center relative z-10 transition-all duration-300 ${isActive ? 'border-blue-500/50' : ''}`}>
                                    <div className={`w-24 h-24 rounded-full bg-blue-600 flex items-center justify-center shadow-[0_0_50px_rgba(37,99,235,0.5)] transition-transform duration-300 ${isActive ? 'scale-110' : 'scale-100'}`}>
                                        <Mic className={`w-10 h-10 text-white`} />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="space-y-4 max-w-md">
                        <h3 className="text-2xl font-semibold text-white">
                            {isActive ? "Listening..." : isProcessing ? "Thinking..." : "Tap to Speak"}
                        </h3>
                        <p className="text-gray-400">
                            Nexus is ready to assist you.
                        </p>
                    </div>

                    {/* Transcripts */}
                    {(transcription || response) && (
                        <div className="w-full bg-white/5 p-6 rounded-2xl border border-white/10 text-left min-h-[100px] max-h-[200px] overflow-y-auto space-y-3">
                            {transcription && (
                                <div className="flex gap-3 text-sm justify-end">
                                    <p className="text-gray-300 italic bg-white/10 px-3 py-2 rounded-lg inline-block">"{transcription}"</p>
                                </div>
                            )}
                            {response && (
                                <div className="flex gap-3 text-sm">
                                    <Bot size={18} className="text-blue-500 shrink-0 mt-1" />
                                    <p className="text-white">{response}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Controls */}
                <div className="p-8 border-t border-white/5 flex items-center justify-center gap-8">
                    <button
                        onClick={() => setIsMuted(!isMuted)}
                        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-red-500/20 text-red-500 border border-red-500/30' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}
                    >
                        {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                    </button>
                    <button
                        onClick={onClose}
                        className="px-10 py-4 rounded-full bg-red-600 text-white font-bold hover:bg-red-700 transition-all flex items-center gap-2 shadow-[0_0_30px_rgba(220,38,38,0.4)]"
                    >
                        <PhoneOff size={20} />
                        End Session
                    </button>
                    <button
                        onClick={() => { synthRef.current.cancel(); setStatus('Stopped Speaking'); }}
                        className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:bg-white/10 transition-all">
                        <Volume2 size={24} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VoiceAgentOverlay;
