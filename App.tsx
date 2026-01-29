
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Scanner } from './components/Scanner';
import { ResultCard } from './components/ResultCard';
import { History } from './components/History';
import { Blueprint } from './components/Blueprint';
import { TTSButton } from './components/TTSButton';
import { AppTab, DiagnosisResult, HistoryItem, Language } from './types';
import { translations } from './i18n';
import { translateResult, diagnosePlant } from './services/geminiService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.SCAN);
  const [language, setLanguage] = useState<Language>(Language.EN);
  const [currentResult, setCurrentResult] = useState<{ result: DiagnosisResult; image: string } | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  const t = translations[language];

  const pendingCount = history.filter(item => item.status === 'pending').length;

  // Monitor connectivity
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load history & lang
  useEffect(() => {
    const savedHistory = localStorage.getItem('agro_history');
    const savedLang = localStorage.getItem('agro_lang');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
    if (savedLang) {
      setLanguage(savedLang as Language);
    }
  }, []);

  // Translation sync
  useEffect(() => {
    const performTranslation = async () => {
      if (currentResult && !isTranslating) {
        setIsTranslating(true);
        try {
          const translated = await translateResult(currentResult.result, language);
          setCurrentResult({ ...currentResult, result: translated });
        } catch (e) {
          console.error("Auto-translation failed", e);
        } finally {
          setIsTranslating(false);
        }
      }
    };
    performTranslation();
  }, [language]);

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem('agro_lang', lang);
  };

  const handleDiagnosed = (result: DiagnosisResult, image: string) => {
    setCurrentResult({ result, image });
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      image,
      diagnosis: result,
      status: 'completed'
    };
    const updatedHistory = [newItem, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('agro_history', JSON.stringify(updatedHistory));
  };

  const handleSavedOffline = (image: string) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      image,
      status: 'pending'
    };
    const updatedHistory = [newItem, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('agro_history', JSON.stringify(updatedHistory));
    setActiveTab(AppTab.HISTORY);
  };

  const handleSyncItem = async (item: HistoryItem) => {
    if (!isOnline) return;
    setIsSyncing(true);
    try {
      const base64 = item.image.split(',')[1];
      const result = await diagnosePlant(base64, language);
      
      const updatedHistory = history.map(h => 
        h.id === item.id ? { ...h, diagnosis: result, status: 'completed' as const } : h
      );
      
      setHistory(updatedHistory);
      localStorage.setItem('agro_history', JSON.stringify(updatedHistory));
      setCurrentResult({ result, image: item.image });
    } catch (e) {
      console.error("Sync failed", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncAll = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    
    let currentHistory = [...history];
    const pendingItems = currentHistory.filter(h => h.status === 'pending');
    
    for (const item of pendingItems) {
      try {
        const base64 = item.image.split(',')[1];
        const result = await diagnosePlant(base64, language);
        
        currentHistory = currentHistory.map(h => 
          h.id === item.id ? { ...h, diagnosis: result, status: 'completed' as const } : h
        );
        
        setHistory([...currentHistory]);
        localStorage.setItem('agro_history', JSON.stringify(currentHistory));
      } catch (e) {
        console.error(`Failed to sync item ${item.id}`, e);
      }
    }
    
    setIsSyncing(false);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('agro_history');
  };

  const renderContent = () => {
    if (currentResult) {
      return (
        <ResultCard 
          result={currentResult.result} 
          image={currentResult.image}
          onClose={() => setCurrentResult(null)} 
          language={language}
          isUpdating={isTranslating}
        />
      );
    }

    switch (activeTab) {
      case AppTab.SCAN:
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <header className="text-center space-y-4 max-w-2xl mx-auto py-6 relative">
              <div className="absolute top-0 right-0">
                <TTSButton text={`${t.mainTitle}. ${t.mainDesc}`} language={language} />
              </div>
              <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                {t.mainTitle.split(' ').slice(0, -1).join(' ')} <br /> 
                <span className={isOnline ? 'text-emerald-600' : 'text-slate-400'}>{t.mainTitle.split(' ').pop()}</span>
              </h2>
              <p className="text-slate-500 font-medium">{t.mainDesc}</p>
            </header>
            <Scanner 
              onDiagnosed={handleDiagnosed} 
              onSavedOffline={handleSavedOffline}
              language={language} 
              isOnline={isOnline}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-12">
              <Feature icon="⚡" title="Fast Analysis" desc="Diagnosis in under 5 seconds" />
              <Feature icon="🛡️" title="High Precision" desc="98% confidence on core crops" />
              <Feature icon="📱" title="Field Ready" desc="Designed for low-light & outdoor" />
            </div>
          </div>
        );
      case AppTab.BLUEPRINT:
        return <Blueprint language={language} />;
      case AppTab.HISTORY:
        return (
          <History 
            items={history} 
            language={language}
            isOnline={isOnline}
            onSelectItem={(item) => setCurrentResult({ result: item.diagnosis!, image: item.image })}
            onSyncItem={handleSyncItem}
            onSyncAll={handleSyncAll}
            isSyncingAll={isSyncing}
            onClear={clearHistory}
          />
        );
    }
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      language={language} 
      setLanguage={handleSetLanguage}
      isOnline={isOnline}
      pendingCount={pendingCount}
    >
      {renderContent()}
    </Layout>
  );
};

const Feature: React.FC<{ icon: string; title: string; desc: string }> = ({ icon, title, desc }) => (
  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-center">
    <div className="text-2xl mb-2">{icon}</div>
    <h4 className="font-bold text-slate-900 text-sm mb-1">{title}</h4>
    <p className="text-xs text-slate-500">{desc}</p>
  </div>
);

export default App;
