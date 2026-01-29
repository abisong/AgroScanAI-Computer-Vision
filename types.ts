
export interface DiagnosisResult {
  plantName: string;
  condition: string;
  confidence: number;
  symptoms: string[];
  recommendations: string[];
  urgency: 'low' | 'medium' | 'high';
}

export enum AppTab {
  SCAN = 'scan',
  BLUEPRINT = 'blueprint',
  HISTORY = 'history'
}

export enum Language {
  EN = 'en',
  FR = 'fr',
  RW = 'rw'
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  image: string;
  diagnosis?: DiagnosisResult;
  status: 'completed' | 'pending' | 'failed';
}
