
import { GoogleGenAI, Type } from "@google/genai";
import { DiagnosisResult, Language } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const diagnosePlant = async (base64Image: string, lang: Language): Promise<DiagnosisResult> => {
  const model = 'gemini-3-flash-preview';
  
  const langNames = {
    [Language.EN]: 'English',
    [Language.FR]: 'French',
    [Language.RW]: 'Kinyarwanda'
  };

  const prompt = `Act as an expert plant pathologist. Analyze this image of a plant and provide a diagnosis in JSON format. 
  Respond strictly in the following language: ${langNames[lang]}.
  Include: 
  1. The name of the plant (in ${langNames[lang]}).
  2. The specific condition or disease identified (or "Healthy" if no issues).
  3. A confidence score between 0 and 1.
  4. A list of visible symptoms.
  5. A list of treatment or care recommendations.
  6. Urgency level ('low', 'medium', 'high').`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plantName: { type: Type.STRING },
          condition: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          urgency: { type: Type.STRING }
        },
        required: ["plantName", "condition", "confidence", "symptoms", "recommendations", "urgency"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No diagnosis received from AI");
  
  return JSON.parse(text) as DiagnosisResult;
};

export const translateResult = async (result: DiagnosisResult, targetLang: Language): Promise<DiagnosisResult> => {
  const model = 'gemini-3-flash-preview';
  const langNames = {
    [Language.EN]: 'English',
    [Language.FR]: 'French',
    [Language.RW]: 'Kinyarwanda'
  };

  const prompt = `Translate this plant diagnosis object into ${langNames[targetLang]}. 
  Keep the confidence score and urgency ('low', 'medium', 'high') exactly as they are.
  Original: ${JSON.stringify(result)}`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plantName: { type: Type.STRING },
          condition: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          urgency: { type: Type.STRING }
        },
        required: ["plantName", "condition", "confidence", "symptoms", "recommendations", "urgency"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Translation failed");
  return JSON.parse(text) as DiagnosisResult;
};

export const generateSpeech = async (text: string, lang: Language): Promise<string> => {
  const voiceMap = {
    [Language.EN]: 'Zephyr',
    [Language.FR]: 'Charon',
    [Language.RW]: 'Kore' 
  };

  // Sanitize text to remove excessive newlines or problematic characters
  const cleanText = text.replace(/\n+/g, ' ').trim();

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Say: ${cleanText}` }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voiceMap[lang] },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    console.error("TTS API returned no audio data", response);
    throw new Error("Audio generation failed");
  }
  return base64Audio;
};

// PCM Decoding Helpers
export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Helper to handle full audio playback cycle
export async function speakText(
  text: string, 
  lang: Language, 
  audioCtx: AudioContext | null,
  onEnd: () => void
): Promise<{ source: AudioBufferSourceNode; context: AudioContext }> {
  try {
    const base64Audio = await generateSpeech(text, lang);
    const ctx = audioCtx || new (window.AudioContext || (window as any).webkitAudioContext)();
    const audioData = decodeBase64(base64Audio);
    const buffer = await decodeAudioData(audioData, ctx);
    
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = onEnd;
    source.start(0);
    
    return { source, context: ctx };
  } catch (error) {
    onEnd(); // Ensure UI state resets even on failure
    throw error;
  }
}
