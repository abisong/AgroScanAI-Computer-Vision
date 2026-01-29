
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality, Type, LiveServerMessage } from '@google/genai';
import { diagnosePlant } from '../services/geminiService';
import { DiagnosisResult, Language } from '../types';
import { translations } from '../i18n';

interface ScannerProps {
  onDiagnosed: (result: DiagnosisResult, image: string) => void;
  onSavedOffline: (image: string) => void;
  language: Language;
  isOnline: boolean;
}

const encode = (bytes: Uint8Array) => {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

export const Scanner: React.FC<ScannerProps> = ({ onDiagnosed, onSavedOffline, language, isOnline }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const t = translations[language];

  useEffect(() => {
    if (isCameraActive && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(err => {
        console.error("Error playing video:", err);
        setError("Could not start video playback.");
      });
    }
  }, [isCameraActive, stream]);

  const startCamera = async () => {
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1080 },
          height: { ideal: 1080 }
        } 
      });
      setStream(mediaStream);
      setIsCameraActive(true);
    } catch (err) {
      console.error("Camera access error:", err);
      setError("Failed to access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !stream) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setPreview(dataUrl);
      stopCamera();
      
      if (isOnline) {
        handleDiagnosis(dataUrl);
      } else {
        onSavedOffline(dataUrl);
        setPreview(null);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (isOnline) {
          setPreview(dataUrl);
          handleDiagnosis(dataUrl);
        } else {
          onSavedOffline(dataUrl);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDiagnosis = async (imageData: string) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const base64 = imageData.split(',')[1];
      const result = await diagnosePlant(base64, language);
      onDiagnosed(result, imageData);
    } catch (err) {
      setError("Analysis failed. Please try again with a clearer image.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setPreview(null);
    setError(null);
    stopCamera();
    stopVoiceAssistant();
  };

  const startVoiceAssistant = async () => {
    if (!isOnline) {
      setError("Voice assistant requires an internet connection.");
      return;
    }
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const audioContext = new AudioContext({ sampleRate: 16000 });
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            const source = audioContext.createMediaStreamSource(micStream);
            const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContext.destination);
            (window as any)._agroMicProcessor = scriptProcessor;
            (window as any)._agroMicStream = micStream;
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'open_camera') {
                  startCamera();
                  sessionPromise.then(s => s.sendToolResponse({ 
                    functionResponses: { id: fc.id, name: fc.name, response: { result: "Camera opened" } } 
                  }));
                  stopVoiceAssistant();
                } else if (fc.name === 'trigger_upload') {
                  fileInputRef.current?.click();
                  sessionPromise.then(s => s.sendToolResponse({ 
                    functionResponses: { id: fc.id, name: fc.name, response: { result: "File picker triggered" } } 
                  }));
                  stopVoiceAssistant();
                }
              }
            }
          },
          onerror: (e) => {
            console.error("Live Assistant Error:", e);
            stopVoiceAssistant();
          },
          onclose: () => setIsVoiceActive(false),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `You are a voice assistant for a plant disease scanner app. 
          Listen for commands in English, French, or Kinyarwanda.
          Commands:
          - "Open camera", "Prendre photo", "Fungura kamera" -> call open_camera()
          - "Upload", "Shyiraho ifoto", "Charger une image" -> call trigger_upload()
          Be very brief and professional.`,
          tools: [{
            functionDeclarations: [
              { name: 'open_camera', parameters: { type: Type.OBJECT, properties: {} } },
              { name: 'trigger_upload', parameters: { type: Type.OBJECT, properties: {} } }
            ]
          }]
        }
      });
      setIsVoiceActive(true);
    } catch (err) {
      console.error("Failed to start voice assistant:", err);
      setError("Could not start voice assistant.");
    }
  };

  const stopVoiceAssistant = () => {
    if ((window as any)._agroMicProcessor) {
      (window as any)._agroMicProcessor.disconnect();
      (window as any)._agroMicStream?.getTracks().forEach((t: any) => t.stop());
    }
    setIsVoiceActive(false);
  };

  return (
    <div className="space-y-6">
      {!isOnline && (
        <div className="bg-amber-50 text-amber-700 p-4 rounded-2xl flex items-start gap-3 border border-amber-100 max-w-md mx-auto animate-in slide-in-from-top-2 duration-300">
          <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3" /></svg>
          <div>
            <p className="font-bold text-sm">{t.offlineMode}</p>
            <p className="text-xs opacity-90">{t.offlineDesc}</p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-2xl flex items-start gap-3 border border-red-100 max-w-md mx-auto">
          <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          <div>
            <p className="font-semibold text-sm">Error</p>
            <p className="text-sm opacity-90">{error}</p>
            <button onClick={reset} className="mt-2 text-xs font-bold uppercase tracking-wider underline">Try Again</button>
          </div>
        </div>
      )}

      {!preview && !isCameraActive && (
        <div className="bg-white rounded-3xl p-10 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center space-y-6 relative overflow-hidden">
          {isVoiceActive && (
            <div className="absolute inset-0 bg-emerald-600/5 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
              <div className="relative">
                <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-20" />
                <div className="relative w-16 h-16 bg-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 00-3 3v8a3 3 0 006 0V5a3 3 0 00-3-3z" /></svg>
                </div>
              </div>
              <p className="mt-4 font-bold text-emerald-800">{t.listening}</p>
              <button onClick={stopVoiceAssistant} className="mt-6 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-slate-600">Cancel</button>
            </div>
          )}

          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900">{t.startScanning}</h3>
            <p className="text-slate-500 max-w-xs mx-auto text-sm leading-relaxed">{t.scanDesc}</p>
          </div>
          
          <div className="flex flex-col gap-3 w-full max-w-sm">
            <div className="flex gap-3">
              <button 
                onClick={startCamera}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
                {t.openCamera}
              </button>
              <label className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-3 px-6 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                {t.uploadPhoto}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
            
            <button 
              disabled={!isOnline}
              onClick={() => isVoiceActive ? stopVoiceAssistant() : startVoiceAssistant()}
              className={`w-full font-bold py-3 rounded-xl flex items-center justify-center gap-3 transition-all ${isOnline ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
            >
              <div className={`w-2 h-2 rounded-full ${isVoiceActive ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
              {t.voiceCommand}
            </button>
          </div>
        </div>
      )}

      {isCameraActive && (
        <div className="relative overflow-hidden rounded-3xl bg-black aspect-square max-w-md mx-auto shadow-2xl">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <div className="absolute top-4 left-4">
             <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${isOnline ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'}`}>
                {isOnline ? 'Live Analysis' : 'Offline Capture'}
             </div>
          </div>
          <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4">
            <button onClick={stopCamera} className="p-4 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-all">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <button onClick={capturePhoto} className="p-6 bg-white rounded-full shadow-xl hover:scale-105 active:scale-95 transition-all">
              <div className={`w-4 h-4 rounded-full border-2 ${isOnline ? 'border-emerald-600' : 'border-amber-600'}`} />
            </button>
          </div>
        </div>
      )}

      {preview && isOnline && (
        <div className="space-y-6 max-w-md mx-auto">
          <div className="relative overflow-hidden rounded-3xl shadow-xl aspect-square bg-slate-100 border-4 border-white">
            <img src={preview} alt="Plant Preview" className="w-full h-full object-cover" />
            {isAnalyzing && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-4" />
                <h4 className="font-bold text-slate-900 text-lg">{t.analyzing}</h4>
                <p className="text-slate-600 text-sm mt-2">{t.analyzingDesc}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
