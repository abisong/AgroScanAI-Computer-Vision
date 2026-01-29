
import React, { useState } from 'react';
import { DiagnosisResult, Language } from '../types';
import { translations } from '../i18n';
import { TTSButton } from './TTSButton';

interface ResultCardProps {
  result: DiagnosisResult;
  image: string;
  onClose: () => void;
  language: Language;
  isUpdating?: boolean;
}

export const ResultCard: React.FC<ResultCardProps> = ({ result, image, onClose, language, isUpdating }) => {
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');
  const t = translations[language];

  const isHealthy = result.condition.toLowerCase().includes('healthy') || 
                    result.condition.toLowerCase().includes('saine') || 
                    result.condition.toLowerCase().includes('neza');
  
  const urgencyColors = {
    low: 'bg-emerald-100 text-emerald-700',
    medium: 'bg-orange-100 text-orange-700',
    high: 'bg-red-100 text-red-700'
  };

  const handleSaveImage = () => {
    const link = document.createElement('a');
    link.href = image;
    const fileName = `agroscan-${result.plantName.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.jpg`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveReport = () => {
    const timestamp = new Date().toLocaleString();
    const reportText = `
--------------------------------------------------
${t.reportTitle}
--------------------------------------------------
${t.reportDate}: ${timestamp}
--------------------------------------------------
${t.reportPlant}: ${result.plantName}
${t.reportCondition}: ${result.condition}
${t.confidence}: ${(result.confidence * 100).toFixed(0)}%
${t.urgency}: ${result.urgency.toUpperCase()}

${t.symptoms.toUpperCase()}
--------------------------------------------------
${result.symptoms.map(s => `• ${s}`).join('\n')}

${t.recommendations.toUpperCase()}
--------------------------------------------------
${result.recommendations.map(r => `• ${r}`).join('\n')}

--------------------------------------------------
${t.reportFooter}
--------------------------------------------------
    `.trim();

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const sanitizedName = result.plantName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.download = `agroscan_report_${sanitizedName}_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Provide visual feedback
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 3000);
  };

  const speechContent = `${result.plantName}. ${result.condition}. ${t.confidence}: ${(result.confidence * 100).toFixed(0)}%. ${t.recommendations}: ${result.recommendations.join('. ')}`;

  return (
    <div className="relative bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Visual Status Indicator for Translation */}
      {isUpdating && (
        <div className="absolute inset-0 z-[100] bg-white/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 transition-opacity duration-300">
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-emerald-500/30 rounded-full animate-ping" />
            <div className="relative w-20 h-20 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin flex items-center justify-center">
               <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
               </svg>
            </div>
          </div>
          <h4 className="font-bold text-slate-900 text-xl mb-2">{t.translating}</h4>
          <p className="text-slate-500 text-sm max-w-[240px] leading-relaxed">
            {t.switchingLanguage}
          </p>
        </div>
      )}

      <div className={`p-6 flex items-center justify-between ${isHealthy ? 'bg-emerald-500' : 'bg-slate-900'} text-white`}>
        <div>
          <h2 className="text-2xl font-bold">{result.plantName}</h2>
          <p className="opacity-90 font-medium">{result.condition}</p>
        </div>
        <div className="flex gap-2 items-center">
          <TTSButton 
            text={speechContent} 
            language={language} 
            className="text-white hover:bg-white/10"
          />
          <button onClick={onClose} aria-label="Close" className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Image Preview with Save Buttons */}
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-100 bg-slate-50 shadow-inner group">
          <img src={image} alt={result.plantName} className="w-full h-full object-cover" />
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button 
              onClick={handleSaveImage}
              title={t.saveImage}
              className="bg-white/90 backdrop-blur-md text-slate-900 px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 shadow-lg hover:bg-white transition-all active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              {t.saveImage}
            </button>
            <button 
              onClick={handleSaveReport}
              title={t.saveReport}
              className={`backdrop-blur-md px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 shadow-lg transition-all active:scale-95 ${saveStatus === 'saved' ? 'bg-emerald-600 text-white' : 'bg-slate-900/90 text-white hover:bg-slate-900'}`}
            >
              {saveStatus === 'saved' ? (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  Saved!
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  {t.saveReport}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <div className="bg-slate-50 p-4 rounded-2xl flex-1 min-w-[140px] border border-slate-100">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">{t.confidence}</span>
            <span className="text-2xl font-black text-slate-800">{(result.confidence * 100).toFixed(0)}%</span>
          </div>
          <div className={`${urgencyColors[result.urgency as keyof typeof urgencyColors]} p-4 rounded-2xl flex-1 min-w-[140px]`}>
            <span className="text-[10px] font-black opacity-60 uppercase tracking-widest mb-1 block">{t.urgency}</span>
            <span className="text-2xl font-black capitalize">{result.urgency}</span>
          </div>
        </div>

        {!isHealthy && (
          <>
            <section className="animate-in fade-in slide-in-from-left-4 duration-700 delay-100">
              <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                {t.symptoms}
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.symptoms.map((s, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100/50">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {s}
                  </li>
                ))}
              </ul>
            </section>

            <section className="animate-in fade-in slide-in-from-left-4 duration-700 delay-200">
              <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {t.recommendations}
              </h3>
              <div className="space-y-2">
                {result.recommendations.map((r, i) => (
                  <div key={i} className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-2xl text-sm text-emerald-900 leading-relaxed shadow-sm">
                    {r}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {isHealthy && (
          <div className="text-center py-12 animate-in zoom-in duration-500">
            <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-emerald-100 shadow-xl">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-slate-600 font-medium max-w-[240px] mx-auto leading-relaxed">{t.healthyMsg}</p>
          </div>
        )}

        <button 
          onClick={onClose}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-5 rounded-2xl transition-all shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-98"
        >
          {t.scanAnother}
        </button>
      </div>
    </div>
  );
};
