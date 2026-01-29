
import React from 'react';
import { PYTHON_BLUEPRINT_CODE } from '../constants';
import { TTSButton } from './TTSButton';
import { Language } from '../types';

interface BlueprintProps {
  language: Language;
}

export const Blueprint: React.FC<BlueprintProps> = ({ language }) => {
  const [copied, setCopied] = React.useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(PYTHON_BLUEPRINT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const desc = "Learn how to build and deploy your own plant disease detection model using Ultralytics YOLOv8, trained on the comprehensive PlantVillage dataset.";

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header className="space-y-4 relative">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-widest">
          Developer Docs
        </div>
        <div className="absolute top-0 right-0">
          <TTSButton text={`Python YOLOv8 Blueprint. ${desc}`} language={language} />
        </div>
        <h2 className="text-3xl font-bold text-slate-900">Python YOLOv8 Blueprint</h2>
        <p className="text-slate-600 leading-relaxed max-w-2xl">
          {desc}
        </p>
      </header>

      <section className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-amber-500" />
            <div className="w-3 h-3 rounded-full bg-emerald-500" />
          </div>
          <div className="text-white/40 text-xs font-mono">pathology_model.py</div>
          <button 
            onClick={copyToClipboard}
            className="text-white/60 hover:text-white transition-colors flex items-center gap-2 text-xs font-bold uppercase tracking-widest"
          >
            {copied ? 'Copied!' : 'Copy Code'}
          </button>
        </div>
        <div className="p-6 overflow-x-auto">
          <pre className="text-emerald-400 font-mono text-sm leading-relaxed">
            {PYTHON_BLUEPRINT_CODE}
          </pre>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            Model Training
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Use Ultralytics YOLOv8n (Nano) for the best balance between speed and accuracy. The Nano model is specifically designed for mobile devices and low-power hardware, making it ideal for farmer-facing applications.
          </p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
            </div>
            AWS Deployment
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Containerize your Gradio app using Docker. AWS App Runner is the fastest way to deploy. Connect your ECR repository, and App Runner will automatically handle load balancing and auto-scaling as usage grows.
          </p>
        </div>
      </section>
    </div>
  );
};
