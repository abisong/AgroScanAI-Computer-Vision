
import React from 'react';
import { HistoryItem, Language } from '../types';
import { TTSButton } from './TTSButton';
import { translations } from '../i18n';

interface HistoryProps {
  items: HistoryItem[];
  language: Language;
  isOnline: boolean;
  onSelectItem: (item: HistoryItem) => void;
  onSyncItem: (item: HistoryItem) => void;
  onSyncAll: () => void;
  isSyncingAll: boolean;
  onClear: () => void;
}

export const History: React.FC<HistoryProps> = ({ 
  items, 
  language, 
  isOnline, 
  onSelectItem, 
  onSyncItem, 
  onSyncAll,
  isSyncingAll,
  onClear 
}) => {
  const t = translations[language];
  const pendingCount = items.filter(i => i.status === 'pending').length;

  if (items.length === 0) {
    return (
      <div className="text-center py-20 px-6">
        <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">No Records Yet</h3>
        <p className="text-slate-500 max-w-xs mx-auto mb-8">Diagnose your first plant to see the history of your crop health here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Scan History</h2>
        <div className="flex gap-4">
          {pendingCount > 0 && isOnline && (
            <button 
              onClick={onSyncAll} 
              disabled={isSyncingAll}
              className="text-sm font-bold text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-wider flex items-center gap-2"
            >
              {isSyncingAll ? (
                <div className="w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              )}
              {t.syncAll} ({pendingCount})
            </button>
          )}
          <button onClick={onClear} className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors uppercase tracking-wider">
            Clear All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map(item => (
          <div 
            key={item.id} 
            className={`group bg-white rounded-2xl overflow-hidden border transition-all shadow-sm hover:shadow-md flex h-36 relative ${item.status === 'pending' ? 'border-amber-200 bg-amber-50/10' : 'border-slate-200 hover:border-emerald-500'}`}
          >
            <div className="w-32 h-full overflow-hidden flex-shrink-0 cursor-pointer" onClick={() => item.status === 'completed' && onSelectItem(item)}>
              <img src={item.image} alt="Crop" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              {item.status === 'pending' && (
                <div className="absolute inset-0 bg-amber-900/20 backdrop-blur-[1px] flex items-center justify-center">
                   <svg className="w-8 h-8 text-white animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              )}
            </div>
            <div className="flex-1 p-4 flex flex-col justify-between overflow-hidden pr-10">
              <div className="cursor-pointer" onClick={() => item.status === 'completed' && onSelectItem(item)}>
                <h4 className={`font-bold truncate ${item.status === 'pending' ? 'text-amber-800' : 'text-slate-900'}`}>
                  {item.diagnosis?.plantName || 'Capture'}
                </h4>
                <p className="text-xs text-slate-500 truncate mt-1">{item.diagnosis?.condition || t.pendingAnalysis}</p>
              </div>
              
              <div className="space-y-2">
                {item.status === 'pending' && (
                  <button 
                    disabled={!isOnline}
                    onClick={(e) => { e.stopPropagation(); onSyncItem(item); }}
                    className={`w-full py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${isOnline ? 'bg-amber-500 text-white hover:bg-amber-600' : 'bg-slate-200 text-slate-400'}`}
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    {t.syncNow}
                  </button>
                )}
                
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                    {new Date(item.timestamp).toLocaleDateString()}
                  </span>
                  <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    item.status === 'pending' ? 'bg-amber-100 text-amber-600' : 
                    item.diagnosis?.urgency === 'low' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
                  }`}>
                    {item.status === 'pending' ? 'Pending' : item.diagnosis?.urgency}
                  </div>
                </div>
              </div>
            </div>
            
            {item.status === 'completed' && (
              <div className="absolute top-2 right-2">
                <TTSButton 
                  text={`${item.diagnosis?.plantName}: ${item.diagnosis?.condition}`} 
                  language={language} 
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
