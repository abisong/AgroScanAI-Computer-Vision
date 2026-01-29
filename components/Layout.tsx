
import React from 'react';
import { AppTab, Language } from '../types';
import { translations } from '../i18n';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  isOnline: boolean;
  pendingCount: number;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab, 
  language, 
  setLanguage, 
  isOnline,
  pendingCount
}) => {
  const t = translations[language];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 transition-colors duration-500">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 px-4 py-3 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${isOnline ? 'bg-emerald-600' : 'bg-slate-400'}`}>
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">AgroScan <span className={`${isOnline ? 'text-emerald-600' : 'text-slate-500'}`}>AI</span></h1>
          </div>
          
          <div className="flex items-center gap-3">
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-slate-50 border-none text-xs font-bold text-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 py-1.5 pl-2 pr-8"
            >
              <option value={Language.EN}>EN</option>
              <option value={Language.FR}>FR</option>
              <option value={Language.RW}>RW</option>
            </select>
          </div>
        </div>
      </header>

      {/* Connectivity Banner */}
      {!isOnline && (
        <div className="bg-slate-900 text-white px-4 py-2 text-center text-xs font-bold uppercase tracking-widest animate-in slide-in-from-top-full duration-300">
          <div className="max-w-4xl mx-auto flex items-center justify-center gap-2">
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3" /></svg>
            {t.offlineBanner}
          </div>
        </div>
      )}

      {isOnline && pendingCount > 0 && (
        <div className="bg-emerald-600 text-white px-4 py-2 text-center text-xs font-bold uppercase tracking-widest animate-in slide-in-from-top-full duration-300">
          <button 
            onClick={() => setActiveTab(AppTab.HISTORY)}
            className="max-w-4xl mx-auto flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
          >
            <svg className="w-4 h-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            {t.onlineBanner} ({pendingCount})
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 pb-24 sm:pb-32">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 pb-8 sm:pb-4 z-50">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <TabButton 
            active={activeTab === AppTab.SCAN} 
            onClick={() => setActiveTab(AppTab.SCAN)}
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
            label={t.scan}
          />
          <TabButton 
            active={activeTab === AppTab.BLUEPRINT} 
            onClick={() => setActiveTab(AppTab.BLUEPRINT)}
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>}
            label={t.code}
          />
          <TabButton 
            active={activeTab === AppTab.HISTORY} 
            onClick={() => setActiveTab(AppTab.HISTORY)}
            icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
            label={t.records}
            badge={pendingCount > 0 ? pendingCount : undefined}
          />
        </div>
      </nav>
    </div>
  );
};

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: number;
}

const TabButton: React.FC<TabButtonProps> = ({ active, onClick, icon, label, badge }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center gap-1 transition-all relative ${active ? 'text-emerald-600 scale-110' : 'text-slate-400 hover:text-slate-600'}`}
  >
    <div className="relative">
      {icon}
      {badge !== undefined && (
        <div className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[9px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-white animate-pulse">
          {badge}
        </div>
      )}
    </div>
    <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
    {active && <div className="absolute -bottom-3 w-1 h-1 bg-emerald-600 rounded-full" />}
  </button>
);
