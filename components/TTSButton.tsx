
import React, { useState, useRef, useEffect } from 'react';
import { Language } from '../types';
import { speakText } from '../services/geminiService';
import { translations } from '../i18n';

interface TTSButtonProps {
  text: string;
  language: Language;
  className?: string;
  variant?: 'ghost' | 'solid' | 'minimal';
}

export const TTSButton: React.FC<TTSButtonProps> = ({ text, language, className = "", variant = "ghost" }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const t = translations[language];

  useEffect(() => {
    return () => {
      sourceRef.current?.stop();
    };
  }, []);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    setIsLoading(true);
    try {
      const { source, context } = await speakText(text, language, audioContextRef.current, () => setIsPlaying(false));
      sourceRef.current = source;
      audioContextRef.current = context;
      setIsPlaying(true);
    } catch (err) {
      console.error("TTS Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const variants = {
    ghost: "p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all",
    solid: "p-3 bg-emerald-600 text-white rounded-xl shadow-lg hover:bg-emerald-700 transition-all",
    minimal: "inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-widest"
  };

  return (
    <button 
      onClick={handleToggle}
      disabled={isLoading}
      className={`${variants[variant]} ${className} ${isLoading ? 'opacity-50 cursor-wait' : ''}`}
      title={isPlaying ? t.stop : t.listen}
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : isPlaying ? (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ) : (
        <>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
          {variant === 'minimal' && <span>{t.listen}</span>}
        </>
      )}
    </button>
  );
};
